import { beforeEach, describe, expect, it } from 'vitest';
import { findBookmarkForPage, listBookmarks, upsertBookmark } from './bookmark-repository';
import { resetDatabase } from '../tests/db-test-utils';
import { makeBookmark } from '../tests/file-factories';

describe('bookmark repository', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('creates one bookmark per file, page, and kind combination', async () => {
    const pageBookmark = makeBookmark({
      id: 'file-1-page-3-bookmark',
      fileId: 'file-1',
      pageNumber: 3,
      kind: 'bookmark',
      label: 'Interesting section',
    });
    const titlePage = makeBookmark({
      id: 'file-1-page-3-title-page',
      fileId: 'file-1',
      pageNumber: 3,
      kind: 'title-page',
      label: 'Title page',
    });
    const replacementPageBookmark = {
      ...pageBookmark,
      id: 'file-1-page-3-bookmark-replacement',
      label: 'Updated interesting section',
    };

    await upsertBookmark(pageBookmark);
    await upsertBookmark(titlePage);
    await upsertBookmark(replacementPageBookmark);

    await expect(listBookmarks('file-1')).resolves.toEqual([replacementPageBookmark, titlePage]);
  });

  it('finds a bookmark for a specific file page', async () => {
    const firstFileBookmark = makeBookmark({ id: 'bookmark-1', fileId: 'file-1', pageNumber: 8 });
    const secondFileBookmark = makeBookmark({ id: 'bookmark-2', fileId: 'file-2', pageNumber: 8 });

    await upsertBookmark(firstFileBookmark);
    await upsertBookmark(secondFileBookmark);

    await expect(findBookmarkForPage('file-1', 8)).resolves.toEqual(firstFileBookmark);
    await expect(findBookmarkForPage('file-1', 9)).resolves.toBeUndefined();
  });

  it('prefers the user-created bookmark when a page also has a title-page marker', async () => {
    const titlePage = makeBookmark({
      id: 'title-page-marker',
      fileId: 'file-1',
      pageNumber: 1,
      kind: 'title-page',
      label: 'Title page',
    });
    const userBookmark = makeBookmark({
      id: 'user-bookmark',
      fileId: 'file-1',
      pageNumber: 1,
      kind: 'bookmark',
      label: 'User bookmark',
    });

    await upsertBookmark(titlePage);
    await upsertBookmark(userBookmark);

    await expect(findBookmarkForPage('file-1', 1)).resolves.toEqual(userBookmark);
  });
});
