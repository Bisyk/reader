import { beforeEach, describe, expect, it } from 'vitest';
import { listBookmarks, upsertBookmark } from './bookmark-repository';
import {
  deleteFileCascade,
  findFileByHash,
  getFileById,
  getPdfBlob,
  saveImportedFile,
} from './file-repository';
import { getProgress } from './progress-repository';
import { closeAndReopenDatabase, resetDatabase } from '../tests/db-test-utils';
import { makeBookmark, makeFileRecord, makePdfBlob, makeProgress } from '../tests/file-factories';

describe('file repository', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('saves PDF metadata and blob that can be read after reopening the database', async () => {
    const record = makeFileRecord();
    const blob = makePdfBlob('persisted pdf bytes');
    const progress = makeProgress({ fileId: record.id });

    await saveImportedFile(record, blob, progress);
    await closeAndReopenDatabase();

    await expect(getFileById(record.id)).resolves.toEqual(record);

    const storedBlob = await getPdfBlob(record.storageKey);
    expect(storedBlob).toBeInstanceOf(Blob);
    await expect(storedBlob?.text()).resolves.toBe('persisted pdf bytes');
  });

  it('finds an imported file by duplicate sha256 hash', async () => {
    const record = makeFileRecord({ sha256: 'duplicate-hash' });

    await saveImportedFile(record, makePdfBlob(), makeProgress({ fileId: record.id }));

    await expect(findFileByHash('duplicate-hash')).resolves.toEqual(record);
    await expect(findFileByHash('missing-hash')).resolves.toBeUndefined();
  });

  it('rejects saving a different file with an already stored sha256 hash', async () => {
    const existingRecord = makeFileRecord({ id: 'existing-file', sha256: 'shared-hash' });
    const duplicateRecord = makeFileRecord({
      id: 'duplicate-file',
      sha256: 'shared-hash',
      storageKey: 'duplicate-storage-key',
    });

    await saveImportedFile(
      existingRecord,
      makePdfBlob('existing bytes'),
      makeProgress({ fileId: existingRecord.id }),
    );

    await expect(
      saveImportedFile(
        duplicateRecord,
        makePdfBlob('duplicate bytes'),
        makeProgress({ fileId: duplicateRecord.id }),
      ),
    ).rejects.toThrow('A file with this sha256 hash already exists: existing-file');
    await expect(getFileById('duplicate-file')).resolves.toBeUndefined();
    await expect(getPdfBlob('duplicate-storage-key')).resolves.toBeUndefined();
    await expect(getProgress('duplicate-file')).resolves.toBeUndefined();
  });

  it('saves import bookmarks in the same operation as the file data', async () => {
    const record = makeFileRecord({ id: 'file-with-title-page' });
    const progress = makeProgress({ fileId: record.id });
    const titlePage = makeBookmark({
      id: 'title-page-bookmark',
      fileId: record.id,
      kind: 'title-page',
      label: 'Title page',
    });

    await saveImportedFile(record, makePdfBlob(), progress, [titlePage]);

    await expect(getFileById(record.id)).resolves.toEqual(record);
    await expect(getProgress(record.id)).resolves.toEqual(progress);
    await expect(listBookmarks(record.id)).resolves.toEqual([titlePage]);
  });

  it('rejects imports when progress belongs to a different file', async () => {
    const record = makeFileRecord({ id: 'file-without-progress' });
    const progress = makeProgress({ fileId: 'orphaned-progress' });

    await expect(saveImportedFile(record, makePdfBlob(), progress)).rejects.toThrow(
      'Imported file progress must match the file id',
    );

    await expect(getFileById(record.id)).resolves.toBeUndefined();
    await expect(getPdfBlob(record.storageKey)).resolves.toBeUndefined();
    await expect(getProgress(progress.fileId)).resolves.toBeUndefined();
  });

  it('deletes file data with its blob, progress, and bookmarks', async () => {
    const record = makeFileRecord();
    const progress = makeProgress({ fileId: record.id });
    const bookmark = makeBookmark({ fileId: record.id, pageNumber: 4 });

    await saveImportedFile(record, makePdfBlob(), progress);
    await upsertBookmark(bookmark);

    await deleteFileCascade(record.id);

    await expect(getFileById(record.id)).resolves.toBeUndefined();
    await expect(getPdfBlob(record.storageKey)).resolves.toBeUndefined();
    await expect(getProgress(record.id)).resolves.toBeUndefined();
    await expect(listBookmarks(record.id)).resolves.toEqual([]);
  });
});
