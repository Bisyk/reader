'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReaderScale } from '@/features/shared/db/schema';
import type { LoadedPdfDocument } from '../hooks/use-reader-document';

type PdfCanvasPageProps = {
  pageNumber: number;
  pdf: LoadedPdfDocument;
  scale: ReaderScale;
};

function numericScale(scale: ReaderScale): number {
  return typeof scale === 'number' ? scale : 1;
}

export function PdfCanvasPage({ pageNumber, pdf, scale }: PdfCanvasPageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isRendering, setIsRendering] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;
    let renderTask: { cancel(): void; promise: Promise<unknown> } | null = null;

    async function renderPage() {
      const canvas = canvasRef.current;

      if (!canvas) {
        return;
      }

      setIsRendering(true);
      setRenderError(null);

      try {
        const page = await pdf.getPage(pageNumber);

        if (!isActive) {
          return;
        }

        const viewport = page.getViewport({ scale: numericScale(scale) });
        const context = canvas.getContext('2d');

        if (!context) {
          throw new Error('Canvas rendering is unavailable.');
        }

        const pixelRatio = window.devicePixelRatio || 1;
        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;

        renderTask = page.render({
          canvasContext: context,
          transform: pixelRatio !== 1 ? [pixelRatio, 0, 0, pixelRatio, 0, 0] : undefined,
          viewport,
        });

        await renderTask.promise;

        if (isActive) {
          setIsRendering(false);
        }
      } catch (error) {
        if (isActive && !(error instanceof Error && error.name === 'RenderingCancelledException')) {
          setIsRendering(false);
          setRenderError(
            `We could not render page ${pageNumber}. Try another page or reopen the reader.`,
          );
        }
      }
    }

    void renderPage();

    return () => {
      isActive = false;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pageNumber, pdf, scale]);

  return (
    <div className="flex flex-col items-center gap-3">
      {isRendering ? (
        <p className="text-sm text-[hsl(var(--text-secondary))]" role="status">
          Rendering page {pageNumber}...
        </p>
      ) : null}
      {renderError ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-950" role="alert">
          {renderError}
        </p>
      ) : null}
      <canvas
        aria-label={`PDF page ${pageNumber}`}
        className="max-w-full rounded-xl bg-white shadow-lg"
        ref={canvasRef}
      />
    </div>
  );
}
