import type { Bookmark, FileRecord, ReadingProgress } from '@/features/shared/db/schema';

export interface LibraryFileSummary {
  id: string;
  name: string;
  originalFileName: string;
  storageKey: string;
  coverPageNumber: number;
  sizeBytes: number;
  pageCount: number;
  importedAt: string;
  lastOpenedAt: string | null;
  currentPage: number;
  progressPercent: number;
  bookmarkCount: number;
}

function timestampOrMin(value: string | null): number {
  return value ? Date.parse(value) : Number.NEGATIVE_INFINITY;
}

function clampPage(currentPage: number, pageCount: number): number {
  if (pageCount <= 0) {
    return 0;
  }

  return Math.min(Math.max(currentPage, 1), pageCount);
}

function compareLibraryFiles(a: LibraryFileSummary, b: LibraryFileSummary): number {
  const aLastOpened = timestampOrMin(a.lastOpenedAt);
  const bLastOpened = timestampOrMin(b.lastOpenedAt);

  if (aLastOpened !== bLastOpened) {
    return bLastOpened - aLastOpened;
  }

  return Date.parse(b.importedAt) - Date.parse(a.importedAt);
}

export function buildLibrarySummaries(
  files: FileRecord[],
  progressRecords: ReadingProgress[],
  bookmarks: Bookmark[],
): LibraryFileSummary[] {
  const progressByFileId = new Map(progressRecords.map((progress) => [progress.fileId, progress]));
  const bookmarkCountByFileId = new Map<string, number>();

  for (const bookmark of bookmarks) {
    bookmarkCountByFileId.set(bookmark.fileId, (bookmarkCountByFileId.get(bookmark.fileId) ?? 0) + 1);
  }

  return files
    .map((file) => {
      const progress = progressByFileId.get(file.id);
      const currentPage = clampPage(progress?.currentPage ?? 1, file.pageCount);
      const progressPercent =
        file.pageCount > 0 ? Math.round((currentPage / file.pageCount) * 100) : 0;

      return {
        id: file.id,
        name: file.name,
        originalFileName: file.originalFileName,
        storageKey: file.storageKey,
        coverPageNumber: file.coverPageNumber,
        sizeBytes: file.sizeBytes,
        pageCount: file.pageCount,
        importedAt: file.importedAt,
        lastOpenedAt: file.lastOpenedAt,
        currentPage,
        progressPercent,
        bookmarkCount: bookmarkCountByFileId.get(file.id) ?? 0,
      };
    })
    .sort(compareLibraryFiles);
}

export function filterLibraryFiles(
  files: LibraryFileSummary[],
  search: string,
): LibraryFileSummary[] {
  const query = search.trim().toLowerCase();

  if (!query) {
    return files;
  }

  return files.filter((file) => {
    return (
      file.name.toLowerCase().includes(query) ||
      file.originalFileName.toLowerCase().includes(query)
    );
  });
}

export function selectContinueFile(files: LibraryFileSummary[]): LibraryFileSummary | null {
  return files.find((file) => file.lastOpenedAt !== null) ?? null;
}

export function formatFileDate(value: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value));
}
