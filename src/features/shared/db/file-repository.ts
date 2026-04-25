import { db } from './db';
import type { Bookmark, FileRecord, ReadingProgress } from './schema';

export class DuplicateFileHashError extends Error {
  constructor(public readonly existingFileId: string) {
    super(`A file with this sha256 hash already exists: ${existingFileId}`);
    this.name = 'DuplicateFileHashError';
  }
}

export async function saveImportedFile(
  record: FileRecord,
  blob: Blob,
  progress: ReadingProgress,
  bookmarks: Bookmark[] = [],
): Promise<void> {
  if (progress.fileId !== record.id) {
    throw new Error('Imported file progress must match the file id');
  }

  await db.transaction('rw', db.files, db.pdfBlobs, db.progress, db.bookmarks, async () => {
    const existingFile = await db.files.where('sha256').equals(record.sha256).first();

    if (existingFile && existingFile.id !== record.id) {
      throw new DuplicateFileHashError(existingFile.id);
    }

    await db.files.put(record);
    await db.pdfBlobs.put({ storageKey: record.storageKey, blob });
    await db.progress.put(progress);
    if (bookmarks.length > 0) {
      await db.bookmarks.bulkPut(bookmarks);
    }
  });
}

export async function getFileById(fileId: string): Promise<FileRecord | undefined> {
  return db.files.get(fileId);
}

export async function getPdfBlob(storageKey: string): Promise<Blob | undefined> {
  return (await db.pdfBlobs.get(storageKey))?.blob;
}

export async function findFileByHash(sha256: string): Promise<FileRecord | undefined> {
  return db.files.where('sha256').equals(sha256).first();
}

export async function listFiles(): Promise<FileRecord[]> {
  return db.files.orderBy('importedAt').reverse().toArray();
}

export async function renameFile(fileId: string, name: string): Promise<void> {
  await db.files.update(fileId, { name });
}

export async function markFileOpened(fileId: string, openedAt: string): Promise<void> {
  await db.files.update(fileId, { lastOpenedAt: openedAt });
}

export async function deleteFileCascade(fileId: string): Promise<void> {
  await db.transaction('rw', db.files, db.pdfBlobs, db.progress, db.bookmarks, async () => {
    const file = await db.files.get(fileId);
    const bookmarkIds = await db.bookmarks.where('fileId').equals(fileId).primaryKeys();

    await db.files.delete(fileId);
    await db.progress.delete(fileId);
    await db.bookmarks.bulkDelete(bookmarkIds);

    if (file) {
      await db.pdfBlobs.delete(file.storageKey);
    }
  });
}
