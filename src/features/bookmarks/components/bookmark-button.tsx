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

export function BookmarkButton({ fileId, onBookmarkClick, pageNumber }: BookmarkButtonProps) {
  const [existingBookmarkId, setExistingBookmarkId] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lookupRequestId = useRef(0);
  const currentBookmarkKey = useRef({ fileId, pageNumber });

  useEffect(() => {
    currentBookmarkKey.current = { fileId, pageNumber };
  }, [fileId, pageNumber]);

  const refreshBookmark = useCallback(async () => {
    const requestId = ++lookupRequestId.current;
    const requestedKey = { fileId, pageNumber };

    try {
      const bookmark = await findBookmarkForPage(fileId, pageNumber);

      if (
        requestId === lookupRequestId.current &&
        currentBookmarkKey.current.fileId === requestedKey.fileId &&
        currentBookmarkKey.current.pageNumber === requestedKey.pageNumber
      ) {
        setExistingBookmarkId(bookmark?.id ?? null);
        setError(null);
      }
    } catch {
      if (
        requestId === lookupRequestId.current &&
        currentBookmarkKey.current.fileId === requestedKey.fileId &&
        currentBookmarkKey.current.pageNumber === requestedKey.pageNumber
      ) {
        setExistingBookmarkId(null);
        setError('Could not check bookmark state.');
      }
    }
  }, [fileId, pageNumber]);

  useEffect(() => {
    let isActive = true;
    const requestId = ++lookupRequestId.current;

    void findBookmarkForPage(fileId, pageNumber)
      .then((bookmark) => {
        if (isActive && requestId === lookupRequestId.current) {
          setExistingBookmarkId(bookmark?.id ?? null);
          setError(null);
        }
      })
      .catch(() => {
        if (isActive && requestId === lookupRequestId.current) {
          setExistingBookmarkId(null);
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
