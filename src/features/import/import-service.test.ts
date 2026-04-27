import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listBookmarks } from '@/features/shared/db/bookmark-repository';
import { findFileByHash, getFileById, getPdfBlob, listFiles, saveImportedFile } from '@/features/shared/db/file-repository';
import { getProgress } from '@/features/shared/db/progress-repository';
import { saveSettings } from '@/features/shared/db/settings-repository';
import { resetDatabase } from '@/features/shared/tests/db-test-utils';
import { makeFileRecord, makePdfBlob, makeProgress } from '@/features/shared/tests/file-factories';
import { extractPdfMetadata } from '@/features/shared/pdf/pdf-metadata';
import { hashFile } from '@/features/shared/storage/hash-file';
import { importPdfFiles } from './import-service';

vi.mock('@/features/shared/pdf/pdf-metadata', () => ({
  extractPdfMetadata: vi.fn(),
}));

vi.mock('@/features/shared/storage/hash-file', () => ({
  hashFile: vi.fn(),
}));

const mockExtractPdfMetadata = vi.mocked(extractPdfMetadata);
const mockHashFile = vi.mocked(hashFile);

function makeFile(name: string, content = '%PDF test content', type = 'application/pdf'): File {
  return new File([content], name, { type });
}

describe('importPdfFiles', () => {
  beforeEach(async () => {
    await resetDatabase();
    vi.restoreAllMocks();
    mockHashFile.mockResolvedValue('new-pdf-hash');
    mockExtractPdfMetadata.mockResolvedValue({ ok: true, pageCount: 3, title: 'Metadata Title' });
  });

  it('rejects non-PDF files without hashing or storing them', async () => {
    const [result] = await importPdfFiles([makeFile('notes.txt', 'not a pdf', 'text/plain')]);

    expect(result).toEqual({
      fileName: 'notes.txt',
      status: 'failed',
      fileId: null,
      existingFileId: null,
      message: 'Only PDF files are supported.',
    });
    expect(mockHashFile).not.toHaveBeenCalled();
    await expect(listFiles()).resolves.toEqual([]);
  });

  it('returns duplicate status when a PDF hash already exists', async () => {
    const existingFile = makeFileRecord({ id: 'existing-file', sha256: 'duplicate-hash' });
    await saveImportedFile(existingFile, makePdfBlob(), makeProgress({ fileId: existingFile.id }));
    mockHashFile.mockResolvedValue('duplicate-hash');

    const [result] = await importPdfFiles([makeFile('duplicate.pdf')]);

    expect(result).toEqual({
      fileName: 'duplicate.pdf',
      status: 'duplicate',
      fileId: null,
      existingFileId: 'existing-file',
      message: 'This PDF is already in your library.',
    });
    expect(mockExtractPdfMetadata).not.toHaveBeenCalled();
  });

  it('returns a failed result for an unexpected per-file failure and continues importing later files', async () => {
    vi.spyOn(crypto, 'randomUUID')
      .mockReturnValueOnce('second-file-id')
      .mockReturnValueOnce('second-storage-key')
      .mockReturnValueOnce('second-bookmark-id');
    mockHashFile.mockRejectedValueOnce(new Error('hashing unavailable')).mockResolvedValueOnce('second-hash');

    const results = await importPdfFiles([makeFile('broken.pdf'), makeFile('second.pdf')]);

    expect(results).toEqual([
      {
        fileName: 'broken.pdf',
        status: 'failed',
        fileId: null,
        existingFileId: null,
        message: 'Import failed: hashing unavailable',
      },
      {
        fileName: 'second.pdf',
        status: 'stored',
        fileId: 'second-file-id',
        existingFileId: null,
        message: 'Imported Metadata Title.',
      },
    ]);
    await expect(getFileById('second-file-id')).resolves.toMatchObject({
      sha256: 'second-hash',
      originalFileName: 'second.pdf',
    });
  });

  it('maps an atomic duplicate save rejection to duplicate status with the existing file id', async () => {
    const existingFile = makeFileRecord({ id: 'race-existing-file', sha256: 'race-hash' });
    vi.spyOn(crypto, 'randomUUID')
      .mockReturnValueOnce('race-new-file')
      .mockReturnValueOnce('race-new-storage')
      .mockReturnValueOnce('race-new-bookmark');
    mockHashFile.mockResolvedValue('race-hash');
    mockExtractPdfMetadata.mockImplementationOnce(async () => {
      await saveImportedFile(existingFile, makePdfBlob(), makeProgress({ fileId: existingFile.id }));

      return { ok: true, pageCount: 3, title: 'Race Title' };
    });

    const [result] = await importPdfFiles([makeFile('race.pdf')]);

    expect(result).toEqual({
      fileName: 'race.pdf',
      status: 'duplicate',
      fileId: null,
      existingFileId: 'race-existing-file',
      message: 'This PDF is already in your library.',
    });
    await expect(getFileById('race-new-file')).resolves.toBeUndefined();
  });

  it('does not create file data when PDF metadata extraction fails', async () => {
    mockHashFile.mockResolvedValue('corrupt-hash');
    mockExtractPdfMetadata.mockResolvedValue({ ok: false, reason: 'corrupt-or-encrypted' });

    const [result] = await importPdfFiles([makeFile('corrupt.pdf')]);

    expect(result).toEqual({
      fileName: 'corrupt.pdf',
      status: 'failed',
      fileId: null,
      existingFileId: null,
      message: 'This PDF could not be read. It may be corrupt or encrypted.',
    });
    await expect(listFiles()).resolves.toEqual([]);
    await expect(getProgress('generated-file-id')).resolves.toBeUndefined();
    await expect(listBookmarks()).resolves.toEqual([]);
  });

  it('stores PDF metadata, blob, initial progress, and first-page title bookmark', async () => {
    vi.spyOn(crypto, 'randomUUID')
      .mockReturnValueOnce('generated-file-id')
      .mockReturnValueOnce('generated-storage-key')
      .mockReturnValueOnce('generated-bookmark-id');
    mockHashFile.mockResolvedValue('stored-hash');

    const file = makeFile('original.pdf', '%PDF stored bytes');
    const [result] = await importPdfFiles([file]);

    expect(result).toEqual({
      fileName: 'original.pdf',
      status: 'stored',
      fileId: 'generated-file-id',
      existingFileId: null,
      message: 'Imported Metadata Title.',
    });
    await expect(findFileByHash('stored-hash')).resolves.toMatchObject({
      id: 'generated-file-id',
      sha256: 'stored-hash',
      name: 'Metadata Title',
      originalFileName: 'original.pdf',
      mimeType: 'application/pdf',
      sizeBytes: file.size,
      pageCount: 3,
      lastOpenedAt: null,
      coverPageNumber: 1,
      storageKey: 'generated-storage-key',
    });
    await expect(getFileById('generated-file-id')).resolves.toMatchObject({
      importedAt: expect.any(String),
    });
    await expect(getPdfBlob('generated-storage-key')).resolves.toMatchObject({
      size: file.size,
      type: 'application/pdf',
    });
    await expect(getProgress('generated-file-id')).resolves.toMatchObject({
      fileId: 'generated-file-id',
      currentPage: 1,
      scrollOffset: null,
      scale: 'fit-width',
      viewMode: 'continuous',
      updatedAt: expect.any(String),
    });
    await expect(listBookmarks('generated-file-id')).resolves.toEqual([
      {
        id: 'generated-bookmark-id',
        fileId: 'generated-file-id',
        pageNumber: 1,
        label: 'Title page',
        kind: 'title-page',
        note: null,
        thumbnailStorageKey: null,
        createdAt: expect.any(String),
      },
    ]);
  });

  it('uses reader defaults from settings for imported file progress', async () => {
    await saveSettings({
      id: 'default',
      theme: 'system',
      defaultViewMode: 'single-page',
      defaultScale: 'fit-page',
      autoBookmarkFirstPage: true,
      reducedMotion: false,
      notesSidebarOpen: false,
    });
    vi.spyOn(crypto, 'randomUUID')
      .mockReturnValueOnce('settings-file-id')
      .mockReturnValueOnce('settings-storage-key')
      .mockReturnValueOnce('settings-bookmark-id');

    await importPdfFiles([makeFile('settings-defaults.pdf')]);

    await expect(getProgress('settings-file-id')).resolves.toMatchObject({
      fileId: 'settings-file-id',
      scale: 'fit-page',
      viewMode: 'single-page',
    });
  });

  it('uses a filename fallback and skips the title bookmark when disabled in settings', async () => {
    await saveSettings({
      id: 'default',
      theme: 'system',
      defaultViewMode: 'continuous',
      defaultScale: 'fit-width',
      autoBookmarkFirstPage: false,
      reducedMotion: false,
      notesSidebarOpen: false,
    });
    vi.spyOn(crypto, 'randomUUID')
      .mockReturnValueOnce('fallback-file-id')
      .mockReturnValueOnce('fallback-storage-key');
    mockExtractPdfMetadata.mockResolvedValue({ ok: true, pageCount: 2, title: null });

    await importPdfFiles([makeFile('fallback-name.pdf')]);

    await expect(getFileById('fallback-file-id')).resolves.toMatchObject({
      name: 'fallback-name',
      originalFileName: 'fallback-name.pdf',
    });
    await expect(listBookmarks('fallback-file-id')).resolves.toEqual([]);
  });
});
