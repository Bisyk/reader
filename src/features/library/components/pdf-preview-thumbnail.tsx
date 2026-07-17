'use client';

import { useEffect, useRef, useState } from 'react';
import { getPdfBlob } from '@/features/shared/db/file-repository';
import { getPdfJs } from '@/features/shared/pdf/pdfjs';

type PdfPreviewThumbnailProps = {
  storageKey: string;
  fileName: string;
  pageNumber: number;
};

export function PdfPreviewThumbnail({ storageKey, fileName, pageNumber }: PdfPreviewThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let isActive = true;
    let renderTask: { cancel(): void; promise: Promise<unknown> } | null = null;

    async function renderPreview() {
      const canvas = canvasRef.current;

      if (!canvas) {
        return;
      }

      setStatus('loading');

      try {
        const blob = await getPdfBlob(storageKey);

        if (!blob) {
          throw new Error('PDF blob is missing');
        }

        const pdfjs = await getPdfJs();
        const loadingTask = pdfjs.getDocument({ data: await blob.arrayBuffer() });
        const document = await loadingTask.promise;

        if (!isActive) {
          await loadingTask.destroy();
          return;
        }

        const targetPage = Math.max(1, Math.min(pageNumber, document.numPages));
        const page = await document.getPage(targetPage);

        if (!isActive) {
          await loadingTask.destroy();
          return;
        }

        const viewport = page.getViewport({ scale: 0.5 });
        const context = canvas.getContext('2d');

        if (!context) {
          throw new Error('Canvas context unavailable');
        }

        const pixelRatio = window.devicePixelRatio || 1;
        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);

        renderTask = page.render({
          canvas: canvas,
          canvasContext: context,
          transform: pixelRatio !== 1 ? [pixelRatio, 0, 0, pixelRatio, 0, 0] : undefined,
          viewport,
        });

        await renderTask.promise;
        await loadingTask.destroy();

        if (isActive) {
          setStatus('ready');
        }
      } catch (error) {
        if (isActive && !(error instanceof Error && error.name === 'RenderingCancelledException')) {
          setStatus('error');
        }
      }
    }

    void renderPreview();

    return () => {
      isActive = false;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pageNumber, storageKey]);

  if (status === 'error') {
    return (
      <div className="aspect-3/4 w-full rounded-xl border border-dashed border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-reader))] p-4">
        <p className="text-sm text-[hsl(var(--text-secondary))]">Preview unavailable</p>
      </div>
    );
  }

  return (
    <div className="relative aspect-3/4 w-full overflow-hidden rounded-xl border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-reader))] p-2">
      {status === 'loading' ? (
        <div className="absolute inset-0 animate-pulse bg-[hsl(var(--surface-panel))]" role="status" />
      ) : null}
      <canvas
        aria-label={`Preview of ${fileName}`}
        className="h-auto max-h-full w-full rounded-md object-contain"
        ref={canvasRef}
      />
    </div>
  );
}
