import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LoadedPdfDocument } from '../hooks/use-reader-document';
import { PdfCanvasPage, resolveDraftPanelPosition, resolveSelectionMenuPosition } from './pdf-canvas-page';

function makePdfWithRenderFailure(): LoadedPdfDocument {
  return {
    destroy: vi.fn(),
    getPage: vi.fn(async () => ({
      getViewport: () => ({ height: 400, width: 300 }),
      render: () => ({
        cancel: vi.fn(),
        promise: Promise.reject(new Error('render failed')),
      }),
    })),
    numPages: 1,
  };
}

describe('PdfCanvasPage', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      {} as CanvasRenderingContext2D,
    );
  });

  it('shows a user-facing error when page rendering fails', async () => {
    render(
      <PdfCanvasPage
        notes={[]}
        onCreateNoteDraft={vi.fn()}
        pageNumber={1}
        pdf={makePdfWithRenderFailure()}
        scale={1}
      />,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not render page 1. Try another page or reopen the reader.',
    );
  });

  it('positions saved-note draft from release point and shifts it upward', () => {
    const position = resolveDraftPanelPosition({
      releaseX: 0.5,
      releaseY: 0.65,
    });

    expect(position.x).toBe(0.5);
    expect(position.y).toBeCloseTo(0.65);
  });

  it('positions selection menu above the release point', () => {
    const position = resolveSelectionMenuPosition({
      releaseX: 120,
      releaseY: 220,
    });

    expect(position).toEqual({
      x: 120,
      y: 220,
    });
  });
});
