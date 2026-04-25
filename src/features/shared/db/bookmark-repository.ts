import { db } from './db';
import type { Bookmark } from './schema';

export async function listBookmarks(fileId?: string): Promise<Bookmark[]> {
  const bookmarks = fileId
    ? await db.bookmarks.where('fileId').equals(fileId).toArray()
    : await db.bookmarks.toArray();

  return bookmarks.sort((a, b) => {
    if (a.fileId !== b.fileId) {
      return a.fileId.localeCompare(b.fileId);
    }

    if (a.pageNumber !== b.pageNumber) {
      return a.pageNumber - b.pageNumber;
    }

    return a.kind.localeCompare(b.kind);
  });
}

export async function findBookmarkForPage(
  fileId: string,
  pageNumber: number,
): Promise<Bookmark | undefined> {
  return (
    (await db.bookmarks
      .where('[fileId+pageNumber+kind]')
      .equals([fileId, pageNumber, 'bookmark'])
      .first()) ??
    db.bookmarks.where('[fileId+pageNumber+kind]').equals([fileId, pageNumber, 'title-page']).first()
  );
}

export async function upsertBookmark(bookmark: Bookmark): Promise<void> {
  await db.transaction('rw', db.bookmarks, async () => {
    const existing = await db.bookmarks
      .where('[fileId+pageNumber+kind]')
      .equals([bookmark.fileId, bookmark.pageNumber, bookmark.kind])
      .first();

    if (existing && existing.id !== bookmark.id) {
      await db.bookmarks.delete(existing.id);
    }

    await db.bookmarks.put(bookmark);
  });
}

export async function deleteBookmark(bookmarkId: string): Promise<void> {
  await db.bookmarks.delete(bookmarkId);
}
