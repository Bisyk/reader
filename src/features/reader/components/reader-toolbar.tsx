'use client';

import { useCallback } from 'react';
import type { ReaderScale, ViewMode } from '@/features/shared/db/schema';
import { Button, ButtonLink } from '@/features/shared/components/button';
import { BookmarkButton } from '@/features/bookmarks/components/bookmark-button';
import { useReaderKeyboard } from '../hooks/use-reader-keyboard';
import { PageNavigator } from './page-navigator';

export type BookmarkActionState = {
  currentPage: number;
  fileId: string;
  scale: ReaderScale;
  viewMode: ViewMode;
};

type ReaderToolbarProps = {
  currentPage: number;
  fileId: string;
  fileTitle: string;
  onBookmark(state: BookmarkActionState): void;
  onNextPage(): void;
  onPageChange(page: number): void;
  onPreviousPage(): void;
  onScaleChange(scale: ReaderScale): void;
  pageCount: number;
  scale: ReaderScale;
  viewMode: ViewMode;
};

function numericScale(scale: ReaderScale): number {
  return typeof scale === 'number' ? scale : 1;
}

export function ReaderToolbar({
  currentPage,
  fileId,
  fileTitle,
  onBookmark,
  onNextPage,
  onPageChange,
  onPreviousPage,
  onScaleChange,
  pageCount,
  scale,
  viewMode,
}: ReaderToolbarProps) {
  const handleBookmark = useCallback(() => {
    onBookmark({
      currentPage,
      fileId,
      scale,
      viewMode,
    });
  }, [currentPage, fileId, onBookmark, scale, viewMode]);

  useReaderKeyboard({ onNextPage, onPreviousPage });

  return (
    <header className="sticky top-4 z-10 rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))]/95 p-4 shadow-sm backdrop-blur">
      <div className="grid gap-4 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center">
        <ButtonLink href="/" variant="secondary">
          Back
        </ButtonLink>

        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold tracking-[-0.03em] text-[hsl(var(--text-primary))]">
            {fileTitle}
          </h1>
          <p className="text-sm text-[hsl(var(--text-secondary))]">
            Page {currentPage} / {pageCount}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          <BookmarkButton
            fileId={fileId}
            onBookmarkClick={handleBookmark}
            pageNumber={currentPage}
          />
          <Button
            aria-label="Previous page"
            disabled={currentPage <= 1}
            onClick={onPreviousPage}
            variant="secondary"
          >
            Prev
          </Button>
          <Button
            aria-label="Next page"
            disabled={currentPage >= pageCount}
            onClick={onNextPage}
            variant="secondary"
          >
            Next
          </Button>
          <Button
            aria-label="Zoom out"
            onClick={() => onScaleChange(Math.max(0.5, numericScale(scale) - 0.25))}
            variant="secondary"
          >
            -
          </Button>
          <span className="min-w-14 text-center text-sm font-semibold text-[hsl(var(--text-primary))]">
            {Math.round(numericScale(scale) * 100)}%
          </span>
          <Button
            aria-label="Zoom in"
            onClick={() => onScaleChange(Math.min(3, numericScale(scale) + 0.25))}
            variant="secondary"
          >
            +
          </Button>
          <PageNavigator
            currentPage={currentPage}
            onPageChange={onPageChange}
            pageCount={pageCount}
          />
        </div>
      </div>
    </header>
  );
}
