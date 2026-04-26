'use client';

import { useCallback, useState } from 'react';
import type { ReaderScale, ViewMode } from '@/features/shared/db/schema';
import { useReaderDocument } from '../hooks/use-reader-document';
import { useReaderProgress } from '../hooks/use-reader-progress';
import { PdfCanvasPage } from './pdf-canvas-page';
import { ReaderToolbar, type BookmarkActionState } from './reader-toolbar';

type PdfReaderClientProps = {
  fileId: string;
  initialPage?: number | null;
};

function clampPage(page: number, pageCount: number): number {
  return Math.min(Math.max(page, 1), Math.max(pageCount, 1));
}

export function PdfReaderClient({ fileId, initialPage = null }: PdfReaderClientProps) {
  const documentState = useReaderDocument(fileId);
  const [pageOverride, setPageOverride] = useState<{ fileId: string; value: number } | null>(null);
  const [scaleOverride, setScaleOverride] = useState<{ fileId: string; value: ReaderScale } | null>(
    null,
  );
  const [bookmarkMessage, setBookmarkMessage] = useState<string | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);

  const isReady = documentState.status === 'ready';
  const pageCount = isReady ? documentState.file.pageCount : 1;
  const restoredPage =
    documentState.status === 'ready'
      ? clampPage(documentState.progress.currentPage, documentState.file.pageCount)
      : 1;
  const currentPage =
    pageOverride?.fileId === fileId
      ? clampPage(pageOverride.value, pageCount)
      : initialPage !== null
        ? clampPage(initialPage, pageCount)
        : restoredPage;
  const scale =
    scaleOverride?.fileId === fileId
      ? scaleOverride.value
      : documentState.status === 'ready'
        ? documentState.progress.scale
        : 'fit-width';
  const viewMode: ViewMode =
    documentState.status === 'ready' ? documentState.progress.viewMode : 'single-page';

  useReaderProgress({
    currentPage,
    enabled: isReady,
    fileId,
    onSaveError: setProgressError,
    scale,
    scrollOffset: 0,
    viewMode,
  });

  const goToPage = useCallback(
    (page: number) => {
      setBookmarkMessage(null);
      setProgressError(null);
      setPageOverride({ fileId, value: clampPage(page, pageCount) });
    },
    [fileId, pageCount],
  );

  const goToPreviousPage = useCallback(() => {
    goToPage(currentPage - 1);
  }, [currentPage, goToPage]);

  const goToNextPage = useCallback(() => {
    goToPage(currentPage + 1);
  }, [currentPage, goToPage]);

  const handleBookmark = useCallback((state: BookmarkActionState) => {
    setBookmarkMessage(`Bookmark action received for page ${state.currentPage}.`);
  }, []);

  const handleScaleChange = useCallback(
    (nextScale: ReaderScale) => {
      setProgressError(null);
      setScaleOverride({ fileId, value: nextScale });
    },
    [fileId],
  );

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
    <section aria-label="PDF reader" className="grid gap-6">
      <ReaderToolbar
        currentPage={currentPage}
        fileId={documentState.file.id}
        fileTitle={documentState.file.name}
        onBookmark={handleBookmark}
        onNextPage={goToNextPage}
        onPageChange={goToPage}
        onPreviousPage={goToPreviousPage}
        onScaleChange={handleScaleChange}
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

      {progressError ? (
        <p
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-950"
          role="alert"
        >
          {progressError}
        </p>
      ) : null}

      <div
        aria-label="PDF page viewport"
        className="overflow-auto rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-reader))] p-4"
        role="region"
      >
        <PdfCanvasPage pageNumber={currentPage} pdf={documentState.pdf} scale={scale} />
      </div>
    </section>
  );
}
