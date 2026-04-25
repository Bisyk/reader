'use client';

import { useCallback, useEffect, useState } from 'react';
import { upsertBookmark } from '@/features/shared/db/bookmark-repository';
import type { ReaderScale, ViewMode } from '@/features/shared/db/schema';
import { useReaderDocument } from '../hooks/use-reader-document';
import { useReaderProgress } from '../hooks/use-reader-progress';
import { PdfCanvasPage } from './pdf-canvas-page';
import { ReaderToolbar, type BookmarkActionState } from './reader-toolbar';

type PdfReaderClientProps = {
  fileId: string;
};

function clampPage(page: number, pageCount: number): number {
  return Math.min(Math.max(page, 1), Math.max(pageCount, 1));
}

export function PdfReaderClient({ fileId }: PdfReaderClientProps) {
  const documentState = useReaderDocument(fileId);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState<ReaderScale>('fit-width');
  const [viewMode, setViewMode] = useState<ViewMode>('single-page');
  const [bookmarkMessage, setBookmarkMessage] = useState<string | null>(null);

  const isReady = documentState.status === 'ready';
  const pageCount = isReady ? documentState.file.pageCount : 1;

  useEffect(() => {
    if (documentState.status !== 'ready') {
      return;
    }

    setCurrentPage(clampPage(documentState.progress.currentPage, documentState.file.pageCount));
    setScale(documentState.progress.scale);
    setViewMode(documentState.progress.viewMode);
  }, [documentState]);

  useReaderProgress({
    currentPage,
    enabled: isReady,
    fileId,
    scale,
    scrollOffset: 0,
    viewMode,
  });

  const goToPage = useCallback(
    (page: number) => {
      setBookmarkMessage(null);
      setCurrentPage(clampPage(page, pageCount));
    },
    [pageCount],
  );

  const goToPreviousPage = useCallback(() => {
    goToPage(currentPage - 1);
  }, [currentPage, goToPage]);

  const goToNextPage = useCallback(() => {
    goToPage(currentPage + 1);
  }, [currentPage, goToPage]);

  const handleBookmark = useCallback(async (state: BookmarkActionState) => {
    const bookmarkId = `${state.fileId}-${state.currentPage}-bookmark`;

    await upsertBookmark({
      id: bookmarkId,
      fileId: state.fileId,
      pageNumber: state.currentPage,
      label: `Page ${state.currentPage}`,
      note: null,
      kind: 'bookmark',
      createdAt: new Date().toISOString(),
      thumbnailStorageKey: null,
    });
    setBookmarkMessage(`Bookmarked page ${state.currentPage}.`);
  }, []);

  if (documentState.status === 'loading') {
    return (
      <section className="rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 shadow-sm">
        <p className="text-sm text-[hsl(var(--text-secondary))]" role="status">
          Loading reader...
        </p>
      </section>
    );
  }

  if (documentState.status === 'missing') {
    return (
      <section className="rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 shadow-sm">
        <h1 className="text-3xl font-semibold tracking-[-0.04em] text-[hsl(var(--text-primary))]">
          File not found
        </h1>
        <p className="mt-3 text-[hsl(var(--text-secondary))]">
          This PDF is no longer in the local browser library.
        </p>
      </section>
    );
  }

  if (documentState.status === 'error') {
    return (
      <section
        className="rounded-[2rem] border border-red-200 bg-red-50 p-6 text-red-950 shadow-sm"
        role="alert"
      >
        <h1 className="text-3xl font-semibold tracking-[-0.04em]">Reader unavailable</h1>
        <p className="mt-3 text-sm leading-6">{documentState.message}</p>
      </section>
    );
  }

  return (
    <section className="grid gap-6">
      <ReaderToolbar
        currentPage={currentPage}
        fileId={documentState.file.id}
        fileTitle={documentState.file.name}
        onBookmark={handleBookmark}
        onNextPage={goToNextPage}
        onPageChange={goToPage}
        onPreviousPage={goToPreviousPage}
        onScaleChange={setScale}
        pageCount={pageCount}
        scale={scale}
        viewMode={viewMode}
      />

      {bookmarkMessage ? (
        <p
          className="rounded-2xl border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] px-4 py-3 text-sm text-[hsl(var(--text-secondary))]"
          role="status"
        >
          {bookmarkMessage}
        </p>
      ) : null}

      <div className="overflow-auto rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-reader))] p-4">
        <PdfCanvasPage pageNumber={currentPage} pdf={documentState.pdf} scale={scale} />
      </div>
    </section>
  );
}
