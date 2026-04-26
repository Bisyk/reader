'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { findBookmarkForPage } from '@/features/shared/db/bookmark-repository';
import { Button } from '@/features/shared/components/button';
import { toggleBookmarkForPage } from '../bookmark-service';

type BookmarkButtonProps = {
  fileId: string;
  pageNumber: number;
  onBookmarkClick?(): void;
};

type ActiveBookmark = {
  id: string;
  key: string;
} | null;

function bookmarkKey(fileId: string, pageNumber: number): string {
  return `${fileId}:${pageNumber}`;
}

export function BookmarkButton({ fileId, onBookmarkClick, pageNumber }: BookmarkButtonProps) {
  const currentKey = bookmarkKey(fileId, pageNumber);
  const [activeBookmark, setActiveBookmark] = useState<ActiveBookmark>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lookupTokensByKey = useRef(new Map<string, symbol>());
  const currentBookmarkKey = useRef(currentKey);
  const existingBookmarkId =
    activeBookmark?.key === currentKey ? activeBookmark.id : null;

  useEffect(() => {
    currentBookmarkKey.current = currentKey;
  }, [currentKey]);

  const refreshBookmark = useCallback(async () => {
    const requestKey = bookmarkKey(fileId, pageNumber);
    const requestToken = Symbol(requestKey);
    lookupTokensByKey.current.set(requestKey, requestToken);

    try {
      const bookmark = await findBookmarkForPage(fileId, pageNumber);

      if (
        lookupTokensByKey.current.get(requestKey) === requestToken &&
        currentBookmarkKey.current === requestKey
      ) {
        setActiveBookmark(bookmark ? { id: bookmark.id, key: requestKey } : null);
        setError(null);
      }
    } catch {
      if (
        lookupTokensByKey.current.get(requestKey) === requestToken &&
        currentBookmarkKey.current === requestKey
      ) {
        setActiveBookmark(null);
        setError('Could not check bookmark state.');
      }
    }
  }, [fileId, pageNumber]);

  useEffect(() => {
    let isActive = true;
    const requestKey = bookmarkKey(fileId, pageNumber);
    const requestToken = Symbol(requestKey);
    lookupTokensByKey.current.set(requestKey, requestToken);

    void findBookmarkForPage(fileId, pageNumber)
      .then((bookmark) => {
        if (
          isActive &&
          lookupTokensByKey.current.get(requestKey) === requestToken &&
          currentBookmarkKey.current === requestKey
        ) {
          setActiveBookmark(bookmark ? { id: bookmark.id, key: requestKey } : null);
          setError(null);
        }
      })
      .catch(() => {
        if (
          isActive &&
          lookupTokensByKey.current.get(requestKey) === requestToken &&
          currentBookmarkKey.current === requestKey
        ) {
          setActiveBookmark(null);
          setError('Could not check bookmark state.');
        }
      });

    return () => {
      isActive = false;
    };
  }, [fileId, pageNumber]);

  const handleClick = useCallback(async () => {
    setIsBusy(true);
    setError(null);
    onBookmarkClick?.();

    try {
      await toggleBookmarkForPage({
        fileId,
        pageNumber,
        existingBookmarkId,
      });
      await refreshBookmark();
    } catch {
      setError('Could not update bookmark.');
    } finally {
      setIsBusy(false);
    }
  }, [existingBookmarkId, fileId, onBookmarkClick, pageNumber, refreshBookmark]);

  return (
    <div className="flex flex-col gap-1">
      <Button
        aria-label={`Bookmark page ${pageNumber}`}
        aria-pressed={existingBookmarkId !== null}
        aria-busy={isBusy}
        className={clsx(
          existingBookmarkId !== null &&
            'border-[hsl(var(--accent))] bg-[hsl(var(--accent))]/10 text-[hsl(var(--accent))]',
        )}
        disabled={isBusy}
        onClick={handleClick}
        variant="secondary"
      >
        {existingBookmarkId ? 'Bookmarked' : 'Bookmark'}
      </Button>
      {error ? (
        <span className="text-xs font-medium text-red-700" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
