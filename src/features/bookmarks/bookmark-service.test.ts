import { beforeEach, describe, expect, it } from 'vitest';
import { listBookmarks, upsertBookmark } from '@/features/shared/db/bookmark-repository';
import { resetDatabase } from '@/features/shared/tests/db-test-utils';
import { makeBookmark } from '@/features/shared/tests/file-factories';
import { toggleBookmarkForPage } from './bookmark-service';

describe('toggleBookmarkForPage', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('creates page one as a title-page bookmark by default', async () => {
    await expect(
      toggleBookmarkForPage({
        fileId: 'reader-file',
        pageNumber: 1,
        existingBookmarkId: null,
      }),
    ).resolves.toEqual({ bookmarked: true });

    const bookmarks = await listBookmarks('reader-file');
    expect(bookmarks).toHaveLength(1);
    expect(bookmarks[0]).toMatchObject({
      fileId: 'reader-file',
      pageNumber: 1,
      label: 'Title page',
      note: null,
      kind: 'title-page',
      thumbnailStorageKey: null,
    });
  });

  it('creates later pages as regular bookmarks by default', async () => {
    await toggleBookmarkForPage({
      fileId: 'reader-file',
      pageNumber: 7,
      existingBookmarkId: null,
    });

    await expect(listBookmarks('reader-file')).resolves.toMatchObject([
      {
        fileId: 'reader-file',
        pageNumber: 7,
        label: 'Page 7',
        note: null,
        kind: 'bookmark',
      },
    ]);
  });

  it('removes the bookmark passed as the existing page bookmark', async () => {
    const bookmark = makeBookmark({
      id: 'existing-bookmark',
      fileId: 'reader-file',
      pageNumber: 4,
      kind: 'bookmark',
    });
    await upsertBookmark(bookmark);

    await expect(
      toggleBookmarkForPage({
        fileId: 'reader-file',
        pageNumber: 4,
        existingBookmarkId: bookmark.id,
      }),
    ).resolves.toEqual({ bookmarked: false });

    await expect(listBookmarks('reader-file')).resolves.toEqual([]);
  });

  it('does not create a duplicate when the repository already has a bookmark for the page', async () => {
    await upsertBookmark(
      makeBookmark({
        id: 'repository-found-bookmark',
        fileId: 'reader-file',
        pageNumber: 9,
        kind: 'bookmark',
      }),
    );

    await expect(
      toggleBookmarkForPage({
        fileId: 'reader-file',
        pageNumber: 9,
        existingBookmarkId: null,
      }),
    ).resolves.toEqual({ bookmarked: false });

    await expect(listBookmarks('reader-file')).resolves.toEqual([]);
  });
});
