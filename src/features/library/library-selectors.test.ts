import { describe, expect, it } from 'vitest';
import type { Bookmark, FileRecord, ReadingProgress } from '@/features/shared/db/schema';
import { makeBookmark, makeFileRecord, makeProgress } from '@/features/shared/tests/file-factories';
import {
  buildLibrarySummaries,
  filterLibraryFiles,
  selectContinueFile,
} from './library-selectors';

function summaries(
  files: FileRecord[],
  progress: ReadingProgress[] = [],
  bookmarks: Bookmark[] = [],
) {
  return buildLibrarySummaries(files, progress, bookmarks);
}

describe('library selectors', () => {
  it('sorts files by last opened descending, then imported descending', () => {
    const neverOpenedNewestImport = makeFileRecord({
      id: 'never-opened-new',
      importedAt: '2026-04-25T12:00:00.000Z',
      lastOpenedAt: null,
      name: 'Never Opened New',
    });
    const openedEarlier = makeFileRecord({
      id: 'opened-earlier',
      importedAt: '2026-04-24T12:00:00.000Z',
      lastOpenedAt: '2026-04-25T09:00:00.000Z',
      name: 'Opened Earlier',
    });
    const openedLatest = makeFileRecord({
      id: 'opened-latest',
      importedAt: '2026-04-23T12:00:00.000Z',
      lastOpenedAt: '2026-04-25T11:00:00.000Z',
      name: 'Opened Latest',
    });
    const neverOpenedOlderImport = makeFileRecord({
      id: 'never-opened-old',
      importedAt: '2026-04-22T12:00:00.000Z',
      lastOpenedAt: null,
      name: 'Never Opened Old',
    });

    expect(
      summaries([
        neverOpenedOlderImport,
        openedEarlier,
        neverOpenedNewestImport,
        openedLatest,
      ]).map((file) => file.id),
    ).toEqual(['opened-latest', 'opened-earlier', 'never-opened-new', 'never-opened-old']);
  });

  it('filters search by display name and original filename', () => {
    const files = summaries([
      makeFileRecord({
        id: 'display-name-match',
        name: 'Design Systems',
        originalFileName: 'notes.pdf',
      }),
      makeFileRecord({
        id: 'original-name-match',
        name: 'Untitled Scan',
        originalFileName: 'receipt-archive.pdf',
      }),
      makeFileRecord({
        id: 'non-match',
        name: 'Cooking',
        originalFileName: 'recipes.pdf',
      }),
    ]);

    expect(filterLibraryFiles(files, 'systems').map((file) => file.id)).toEqual([
      'display-name-match',
    ]);
    expect(filterLibraryFiles(files, 'RECEIPT').map((file) => file.id)).toEqual([
      'original-name-match',
    ]);
  });

  it('selects the most recently opened file for continue reading', () => {
    const files = summaries([
      makeFileRecord({
        id: 'older-open',
        lastOpenedAt: '2026-04-25T09:00:00.000Z',
      }),
      makeFileRecord({
        id: 'latest-open',
        lastOpenedAt: '2026-04-25T12:00:00.000Z',
      }),
      makeFileRecord({
        id: 'never-opened',
        lastOpenedAt: null,
      }),
    ]);

    expect(selectContinueFile(files)?.id).toBe('latest-open');
  });

  it('builds page-based progress percentages clamped to the file page count', () => {
    const [summary] = summaries(
      [makeFileRecord({ id: 'progress-file', pageCount: 10 })],
      [makeProgress({ fileId: 'progress-file', currentPage: 12 })],
      [
        makeBookmark({ id: 'bookmark-1', fileId: 'progress-file', pageNumber: 2 }),
        makeBookmark({ id: 'bookmark-2', fileId: 'progress-file', pageNumber: 5 }),
      ],
    );

    expect(summary).toMatchObject({
      currentPage: 10,
      progressPercent: 100,
      bookmarkCount: 2,
    });
  });

  it('includes storage metadata needed for PDF card previews', () => {
    const [summary] = summaries([
      makeFileRecord({
        id: 'preview-file',
        storageKey: 'storage-preview-file',
        coverPageNumber: 1,
      }),
    ]);

    expect(summary).toMatchObject({
      storageKey: 'storage-preview-file',
      coverPageNumber: 1,
    });
  });
});
