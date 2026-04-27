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
  onToggleNotesSidebar(): void;
  onPageChange(page: number): void;
  onPreviousPage(): void;
  onScaleChange(scale: ReaderScale): void;
  notesSidebarOpen: boolean;
  pageCount: number;
  scale: ReaderScale;
  viewMode: ViewMode;
};

function numericScale(scale: ReaderScale): number {
  return typeof scale === 'number' ? scale : 1;
}

function NoteIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M7 4.75h6.5L18.25 9.5V19A1.25 1.25 0 0 1 17 20.25H7A1.25 1.25 0 0 1 5.75 19V6A1.25 1.25 0 0 1 7 4.75Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
      <path
        d="M13.5 4.75V8.25C13.5 8.94036 14.0596 9.5 14.75 9.5H18.25"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
      <path d="M8.75 12H15.25" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
      <path d="M8.75 15.5H13.25" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
    </svg>
  );
}

export function ReaderToolbar({
  currentPage,
  fileId,
  fileTitle,
  onBookmark,
  onNextPage,
  onToggleNotesSidebar,
  onPageChange,
  onPreviousPage,
  onScaleChange,
  notesSidebarOpen,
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
            actionIcon={<NoteIcon />}
            actionLabel={notesSidebarOpen ? 'Hide notes sidebar' : 'Open notes sidebar'}
            actionTitle={notesSidebarOpen ? 'Hide notes' : 'Open notes'}
            currentPage={currentPage}
            onActionClick={onToggleNotesSidebar}
            onPageChange={onPageChange}
            pageCount={pageCount}
          />
        </div>
      </div>
    </header>
  );
}
