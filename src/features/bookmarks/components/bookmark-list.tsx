'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { listBookmarks } from '@/features/shared/db/bookmark-repository';
import { getFileById, listFiles } from '@/features/shared/db/file-repository';
import type { Bookmark } from '@/features/shared/db/schema';

const EMPTY_BOOKMARK_COPY =
  'Bookmarks help you jump back to title pages, chapters, and important pages. Open a PDF and press Bookmark on any page.';

type BookmarkListItem = Bookmark & {
  fileName: string | null;
};

type BookmarkListState =
  | { status: 'loading'; bookmarks: BookmarkListItem[]; message: null }
  | { status: 'ready'; bookmarks: BookmarkListItem[]; message: null }
  | { status: 'error'; bookmarks: BookmarkListItem[]; message: string };

type BookmarkListProps =
  | {
      scope: 'global';
      fileId?: never;
    }
  | {
      scope: 'file';
      fileId: string;
    };

function sortByCreatedAtDesc(bookmarks: BookmarkListItem[]): BookmarkListItem[] {
  return [...bookmarks].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function bookmarkLinkLabel(bookmark: BookmarkListItem): string {
  const fileContext = bookmark.fileName ? ` in ${bookmark.fileName}` : '';

  return `Open bookmark ${bookmark.label}${fileContext} on page ${bookmark.pageNumber}`;
}

async function loadGlobalBookmarks(): Promise<BookmarkListItem[]> {
  const [bookmarks, files] = await Promise.all([listBookmarks(), listFiles()]);
  const fileNameById = new Map(files.map((file) => [file.id, file.name]));

  return sortByCreatedAtDesc(
    bookmarks.map((bookmark) => ({
      ...bookmark,
      fileName: fileNameById.get(bookmark.fileId) ?? 'Unknown PDF',
    })),
  );
}

async function loadFileBookmarks(fileId: string): Promise<BookmarkListItem[]> {
  const [bookmarks, file] = await Promise.all([listBookmarks(fileId), getFileById(fileId)]);

  return sortByCreatedAtDesc(
    bookmarks.map((bookmark) => ({
      ...bookmark,
      fileName: file?.name ?? null,
    })),
  );
}

export function BookmarkList(props: BookmarkListProps) {
  const { scope } = props;
  const fileId = props.scope === 'file' ? props.fileId : null;
  const [state, setState] = useState<BookmarkListState>({
    status: 'loading',
    bookmarks: [],
    message: null,
  });

  useEffect(() => {
    let isActive = true;
    const loadBookmarks = scope === 'global' ? loadGlobalBookmarks() : loadFileBookmarks(fileId ?? '');

    void loadBookmarks
      .then((bookmarks) => {
        if (isActive) {
          setState({ status: 'ready', bookmarks, message: null });
        }
      })
      .catch(() => {
        if (isActive) {
          setState({
            status: 'error',
            bookmarks: [],
            message: 'We could not load bookmarks. Try again from the library.',
          });
        }
      });

    return () => {
      isActive = false;
    };
  }, [fileId, scope]);

  if (state.status === 'loading') {
    return (
      <p className="rounded-[1.5rem] border border-[hsl(var(--border-soft))] p-5 text-sm text-[hsl(var(--text-secondary))]">
        Loading bookmarks...
      </p>
    );
  }

  if (state.status === 'error') {
    return (
      <p
        className="rounded-[1.5rem] border border-red-200 bg-red-50 p-5 text-sm text-red-950"
        role="alert"
      >
        {state.message}
      </p>
    );
  }

  if (state.bookmarks.length === 0) {
    return (
      <p className="rounded-[1.5rem] border border-dashed border-[hsl(var(--border-soft))] p-5 text-sm leading-6 text-[hsl(var(--text-secondary))]">
        {EMPTY_BOOKMARK_COPY}
      </p>
    );
  }

  return (
    <ul className="divide-y divide-[hsl(var(--border-soft))] rounded-[1.5rem] border border-[hsl(var(--border-soft))]">
      {state.bookmarks.map((bookmark) => (
        <li
          aria-label={`${bookmark.label} page ${bookmark.pageNumber}`}
          className="flex flex-col gap-3 p-4 text-sm text-[hsl(var(--text-secondary))] sm:flex-row sm:items-center sm:justify-between"
          key={bookmark.id}
        >
          <div>
            <p className="font-medium text-[hsl(var(--text-primary))]">{bookmark.label}</p>
            <p>
              {bookmark.fileName ? `${bookmark.fileName}, ` : ''}page {bookmark.pageNumber}
            </p>
            {bookmark.note ? <p className="mt-1">{bookmark.note}</p> : null}
          </div>
          <Link
            aria-label={bookmarkLinkLabel(bookmark)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[hsl(var(--border-soft))] px-4 font-semibold text-[hsl(var(--text-primary))] transition-colors hover:bg-[hsl(var(--surface-reader))]"
            href={`/reader/${bookmark.fileId}?page=${bookmark.pageNumber}`}
          >
            Open bookmark
          </Link>
        </li>
      ))}
    </ul>
  );
}
