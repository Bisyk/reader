import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LoadedPdfDocument } from '../hooks/use-reader-document';
import { PdfCanvasPage } from './pdf-canvas-page';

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
    render(<PdfCanvasPage pageNumber={1} pdf={makePdfWithRenderFailure()} scale={1} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not render page 1. Try another page or reopen the reader.',
    );
  });
});
