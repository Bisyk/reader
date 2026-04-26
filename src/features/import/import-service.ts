import {
  DuplicateFileHashError,
  findFileByHash,
  saveImportedFile,
} from '@/features/shared/db/file-repository';
import { getSettings } from '@/features/shared/db/settings-repository';
import type { Bookmark, FileRecord, ReadingProgress } from '@/features/shared/db/schema';
import { extractPdfMetadata } from '@/features/shared/pdf/pdf-metadata';
import { hashFile } from '@/features/shared/storage/hash-file';
import type { ImportResult } from './types';

const NON_PDF_MESSAGE = 'Only PDF files are supported.';
const DUPLICATE_MESSAGE = 'This PDF is already in your library.';
const UNREADABLE_PDF_MESSAGE = 'This PDF could not be read. It may be corrupt or encrypted.';

function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

function stripPdfExtension(fileName: string): string {
  return fileName.replace(/\.pdf$/i, '') || fileName;
}

function makeFailedResult(fileName: string, message: string): ImportResult {
  return {
    fileName,
    status: 'failed',
    fileId: null,
    existingFileId: null,
    message,
  };
}

function makeDuplicateResult(fileName: string, existingFileId: string): ImportResult {
  return {
    fileName,
    status: 'duplicate',
    fileId: null,
    existingFileId,
    message: DUPLICATE_MESSAGE,
  };
}

function getUnexpectedFailureMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return `Import failed: ${error.message}`;
  }

  return 'Import failed. Please try again.';
}

export async function importPdfFiles(files: File[]): Promise<ImportResult[]> {
  const results: ImportResult[] = [];

  for (const file of files) {
    if (!isPdfFile(file)) {
      results.push(makeFailedResult(file.name, NON_PDF_MESSAGE));
      continue;
    }

    try {
      const sha256 = await hashFile(file);
      const existingFile = await findFileByHash(sha256);

      if (existingFile) {
        results.push(makeDuplicateResult(file.name, existingFile.id));
        continue;
      }

      const metadata = await extractPdfMetadata(file);

      if (!metadata.ok) {
        results.push(makeFailedResult(file.name, UNREADABLE_PDF_MESSAGE));
        continue;
      }

      const fileId = crypto.randomUUID();
      const storageKey = crypto.randomUUID();
      const now = new Date().toISOString();
      const name = metadata.title ?? stripPdfExtension(file.name);
      const settings = await getSettings();
      const record: FileRecord = {
        id: fileId,
        sha256,
        name,
        originalFileName: file.name,
        mimeType: 'application/pdf',
        sizeBytes: file.size,
        pageCount: metadata.pageCount,
        importedAt: now,
        lastOpenedAt: null,
        coverPageNumber: 1,
        storageKey,
      };
      const progress: ReadingProgress = {
        fileId,
        currentPage: 1,
        scrollOffset: null,
        scale: settings.defaultScale,
        viewMode: settings.defaultViewMode,
        updatedAt: now,
      };
      const bookmarks: Bookmark[] = settings.autoBookmarkFirstPage
        ? [
            {
              id: crypto.randomUUID(),
              fileId,
              pageNumber: 1,
              label: 'Title page',
              note: null,
              kind: 'title-page',
              thumbnailStorageKey: null,
              createdAt: now,
            },
          ]
        : [];

      const blob = new Blob([await file.arrayBuffer()], { type: 'application/pdf' });

      await saveImportedFile(record, blob, progress, bookmarks);

      results.push({
        fileName: file.name,
        status: 'stored',
        fileId,
        existingFileId: null,
        message: `Imported ${name}.`,
      });
    } catch (error) {
      if (error instanceof DuplicateFileHashError) {
        results.push(makeDuplicateResult(file.name, error.existingFileId));
        continue;
      }

      results.push(makeFailedResult(file.name, getUnexpectedFailureMessage(error)));
    }
  }

  return results;
}
