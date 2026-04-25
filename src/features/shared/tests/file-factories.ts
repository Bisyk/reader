import type { Bookmark, FileRecord, ReadingProgress } from '../db/schema';

const TEST_TIMESTAMP = '2026-04-25T20:00:00.000Z';

export function makePdfBlob(content = '%PDF-1.7 test content'): Blob {
  return new Blob([content], { type: 'application/pdf' });
}

export function makeFileRecord(overrides: Partial<FileRecord> = {}): FileRecord {
  const id = overrides.id ?? 'file-1';
  const storageKey = overrides.storageKey ?? `pdf-blob-${id}`;

  return {
    id,
    sha256: 'sha256-file-1',
    name: 'Example PDF',
    originalFileName: 'example.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024,
    pageCount: 12,
    importedAt: TEST_TIMESTAMP,
    lastOpenedAt: null,
    coverPageNumber: 1,
    storageKey,
    ...overrides,
  };
}

export function makeProgress(overrides: Partial<ReadingProgress> = {}): ReadingProgress {
  return {
    fileId: 'file-1',
    currentPage: 1,
    scrollOffset: null,
    scale: 'fit-width',
    viewMode: 'continuous',
    updatedAt: TEST_TIMESTAMP,
    ...overrides,
  };
}

export function makeBookmark(overrides: Partial<Bookmark> = {}): Bookmark {
  const fileId = overrides.fileId ?? 'file-1';
  const pageNumber = overrides.pageNumber ?? 1;
  const kind = overrides.kind ?? 'bookmark';

  return {
    id: `${fileId}-${pageNumber}-${kind}`,
    fileId,
    pageNumber,
    label: `Page ${pageNumber}`,
    note: null,
    kind,
    createdAt: TEST_TIMESTAMP,
    thumbnailStorageKey: null,
    ...overrides,
  };
}
