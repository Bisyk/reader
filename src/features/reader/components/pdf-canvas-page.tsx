'use client';

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import type { Note, NoteAnchor, ReaderScale } from '@/features/shared/db/schema';
import { getPdfJs } from '@/features/shared/pdf/pdfjs';
import type { LoadedPdfDocument } from '../hooks/use-reader-document';

type PdfCanvasPageProps = {
  pageNumber: number;
  pdf: LoadedPdfDocument;
  scale: ReaderScale;
  notes: Note[];
  onCreateNoteDraft(payload: {
    selectedText: string;
    anchor: NoteAnchor;
    pageNumber: number;
    panelPosition: { x: number; y: number };
  }): void;
};

type ViewportLike = {
  scale?: number;
  userUnit?: number;
};

function numericScale(scale: ReaderScale): number {
  return typeof scale === 'number' ? scale : 1;
}

export function resolveDraftPanelPosition({
  releaseX,
  releaseY,
}: {
  releaseX: number;
  releaseY: number;
}): { x: number; y: number } {
  return {
    x: Math.min(Math.max(releaseX, 0.08), 0.92),
    y: Math.min(Math.max(releaseY, 0.12), 0.94),
  };
}

export function resolveSelectionMenuPosition({
  releaseX,
  releaseY,
}: {
  releaseX: number;
  releaseY: number;
}): { x: number; y: number } {
  return {
    x: releaseX,
    y: Math.max(releaseY, 8),
  };
}

export function PdfCanvasPage({ pageNumber, pdf, scale, notes, onCreateNoteDraft }: PdfCanvasPageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);
  const [isRendering, setIsRendering] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [selectionMenu, setSelectionMenu] = useState<{ x: number; y: number; range: Range } | null>(null);

  useEffect(() => {
    let isActive = true;
    let renderTask: { cancel(): void; promise: Promise<unknown> } | null = null;
    let textLayerTask: { cancel(): void } | null = null;

    async function renderPage() {
      const canvas = canvasRef.current;
      const textLayerContainer = textLayerRef.current;

      if (!canvas || !textLayerContainer) {
        return;
      }

      setIsRendering(true);
      setRenderError(null);
      textLayerContainer.replaceChildren();

      try {
        const [page, pdfjs] = await Promise.all([pdf.getPage(pageNumber), getPdfJs()]);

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

        if (!isActive) {
          return;
        }

        const viewportInfo = viewport as ViewportLike;
        const scaleFactor = viewportInfo.scale ?? 1;
        const userUnit = viewportInfo.userUnit ?? 1;
        textLayerContainer.style.setProperty('--scale-factor', `${scaleFactor}`);
        textLayerContainer.style.setProperty('--user-unit', `${userUnit}`);
        textLayerContainer.style.setProperty('--total-scale-factor', `${scaleFactor * userUnit}`);

        const textContentSource =
          typeof page.streamTextContent === 'function'
            ? page.streamTextContent({
                includeMarkedContent: true,
                disableNormalization: true,
              })
            : typeof page.getTextContent === 'function'
              ? await page.getTextContent()
              : null;

        if (textContentSource) {
          if (!isActive) {
            return;
          }

          const textLayer = new pdfjs.TextLayer({
            container: textLayerContainer,
            textContentSource,
            viewport,
          });
          textLayerTask = textLayer;
          await textLayer.render();

          if (textLayerContainer.childElementCount > 0) {
            const endOfContent = document.createElement('div');
            endOfContent.className = 'endOfContent';
            textLayerContainer.append(endOfContent);
          }
        }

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
      if (textLayerTask) {
        textLayerTask.cancel();
      }
    };
  }, [pageNumber, pdf, scale]);

  useEffect(() => {
    if (!selectionMenu) {
      return;
    }

    function handleGlobalPointerDown(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) {
        setSelectionMenu(null);
        return;
      }

      if (target.closest('[data-selection-menu="true"]')) {
        return;
      }

      setSelectionMenu(null);
    }

    window.addEventListener('mousedown', handleGlobalPointerDown);
    return () => {
      window.removeEventListener('mousedown', handleGlobalPointerDown);
    };
  }, [selectionMenu]);

  function captureSelection(event: ReactMouseEvent<HTMLDivElement>) {
    const textLayer = textLayerRef.current;
    if (!textLayer) {
      return;
    }

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      setSelectionMenu(null);
      return;
    }

    const selectedText = selection.toString().trim();
    if (!selectedText) {
      setSelectionMenu(null);
      return;
    }

    const range = selection.getRangeAt(0);
    const container = range.commonAncestorContainer;
    const anchorElement =
      container instanceof Element ? container : (container.parentElement ?? container.parentNode);

    if (!(anchorElement instanceof Node) || !textLayer.contains(anchorElement)) {
      setSelectionMenu(null);
      return;
    }

    const layerRect = textLayer.getBoundingClientRect();

    const relativeReleasePoint = resolveSelectionMenuPosition({
      releaseX: event.clientX - layerRect.left,
      releaseY: event.clientY - layerRect.top,
    });

    setSelectionMenu({
      x: relativeReleasePoint.x,
      y: relativeReleasePoint.y,
      range: range.cloneRange(),
    });
  }

  function buildAnchorFromRange(range: Range, selectedText: string): NoteAnchor | null {
    const textLayer = textLayerRef.current;
    if (!textLayer || textLayer.clientWidth <= 0 || textLayer.clientHeight <= 0) {
      return null;
    }

    const layerRect = textLayer.getBoundingClientRect();
    const rects = Array.from(range.getClientRects())
      .filter((rect) => rect.width > 0 && rect.height > 0)
      .map((rect) => ({
        x: (rect.left - layerRect.left) / layerRect.width,
        y: (rect.top - layerRect.top) / layerRect.height,
        width: rect.width / layerRect.width,
        height: rect.height / layerRect.height,
      }))
      .filter((rect) => rect.width > 0 && rect.height > 0);

    if (rects.length === 0) {
      return null;
    }

    const fullText = textLayer.textContent ?? '';
    const quoteIndex = fullText.indexOf(selectedText);
    const prefix = quoteIndex > 0 ? fullText.slice(Math.max(0, quoteIndex - 40), quoteIndex) : '';
    const suffix =
      quoteIndex >= 0
        ? fullText.slice(quoteIndex + selectedText.length, quoteIndex + selectedText.length + 40)
        : '';

    return {
      quote: selectedText,
      prefix,
      suffix,
      rects,
    };
  }

  function handleSaveSelection() {
    if (!selectionMenu) {
      return;
    }

    const selectedText = selectionMenu.range.toString().trim();
    if (!selectedText) {
      setSelectionMenu(null);
      return;
    }

    const anchor = buildAnchorFromRange(selectionMenu.range, selectedText);
    if (!anchor) {
      setSelectionMenu(null);
      return;
    }

    const textLayer = textLayerRef.current;
    if (!textLayer || textLayer.clientWidth <= 0 || textLayer.clientHeight <= 0) {
      setSelectionMenu(null);
      return;
    }

    const panelPosition = resolveDraftPanelPosition({
      releaseX: selectionMenu.x / textLayer.clientWidth,
      releaseY: selectionMenu.y / textLayer.clientHeight,
    });

    onCreateNoteDraft({ selectedText, anchor, pageNumber, panelPosition });
    setSelectionMenu(null);
    window.getSelection()?.removeAllRanges();
  }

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
      <div className="relative">
        <canvas
          aria-label={`PDF page ${pageNumber}`}
          className="max-w-full rounded-xl bg-white shadow-lg"
          ref={canvasRef}
        />
        <div
          aria-hidden="true"
          className="pdf-text-layer pointer-events-auto absolute inset-0 overflow-hidden rounded-xl"
          onMouseUp={captureSelection}
          ref={textLayerRef}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-xl">
          {notes.map((note) =>
            note.anchor.rects.map((rect, index) => (
              <span
                className="absolute rounded-sm"
                key={`${note.id}-${index}`}
                style={{
                  left: `${rect.x * 100}%`,
                  top: `${rect.y * 100}%`,
                  width: `${rect.width * 100}%`,
                  height: `${rect.height * 100}%`,
                  backgroundColor: `${note.color}55`,
                  border: `1px solid ${note.color}99`,
                }}
              />
            )),
          )}
        </div>
        {selectionMenu ? (
          <div
            className="absolute z-20 rounded-xl border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-1.5 shadow-lg"
            data-selection-menu="true"
            style={{
              left: `${selectionMenu.x}px`,
              top: `${selectionMenu.y}px`,
              transform: 'translate(-50%, calc(-100% - 4px))',
            }}
          >
            <button
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-[hsl(var(--text-primary))] transition-colors hover:bg-[hsl(var(--surface-reader))]"
              onClick={handleSaveSelection}
              type="button"
            >
              Save note
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
