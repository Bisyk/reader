import {
  deleteBookmark,
  findBookmarkForPage,
  upsertBookmark,
} from '@/features/shared/db/bookmark-repository';
import type { Bookmark, BookmarkKind } from '@/features/shared/db/schema';

type ToggleBookmarkInput = {
  fileId: string;
  pageNumber: number;
  existingBookmarkId: string | null;
  label?: string;
  note?: string;
};

export async function toggleBookmarkForPage(
  input: ToggleBookmarkInput,
): Promise<{ bookmarked: boolean }> {
  const existingBookmark = input.existingBookmarkId
    ? { id: input.existingBookmarkId }
    : await findBookmarkForPage(input.fileId, input.pageNumber);

  if (existingBookmark) {
    await deleteBookmark(existingBookmark.id);
    return { bookmarked: false };
  }

  const kind: BookmarkKind = input.pageNumber === 1 ? 'title-page' : 'bookmark';
  const bookmark: Bookmark = {
    id: crypto.randomUUID(),
    fileId: input.fileId,
    pageNumber: input.pageNumber,
    label: input.label ?? (input.pageNumber === 1 ? 'Title page' : `Page ${input.pageNumber}`),
    note: input.note ?? null,
    kind,
    createdAt: new Date().toISOString(),
    thumbnailStorageKey: null,
  };

  await upsertBookmark(bookmark);
  return { bookmarked: true };
}
