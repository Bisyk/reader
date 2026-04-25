import Dexie, { type EntityTable } from 'dexie';
import type { AppSettings, Bookmark, FileRecord, ReadingProgress, StoredPdfBlob } from './schema';

export type ReaderDatabase = Dexie & {
  files: EntityTable<FileRecord, 'id'>;
  pdfBlobs: EntityTable<StoredPdfBlob, 'storageKey'>;
  progress: EntityTable<ReadingProgress, 'fileId'>;
  bookmarks: EntityTable<Bookmark, 'id'>;
  settings: EntityTable<AppSettings, 'id'>;
};

export const db = new Dexie('LocalPdfReader') as ReaderDatabase;

db.version(1).stores({
  files: 'id, sha256, lastOpenedAt, importedAt, name',
  pdfBlobs: 'storageKey',
  progress: 'fileId, updatedAt',
  bookmarks: 'id, fileId, [fileId+pageNumber], [fileId+pageNumber+kind], createdAt, kind',
  settings: 'id',
});
