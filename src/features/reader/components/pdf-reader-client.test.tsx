import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveImportedFile } from '@/features/shared/db/file-repository';
import { resetDatabase } from '@/features/shared/tests/db-test-utils';
import { makeFileRecord, makePdfBlob, makeProgress } from '@/features/shared/tests/file-factories';
import { PdfReaderClient } from './pdf-reader-client';

vi.mock('./pdf-canvas-page', () => ({
  PdfCanvasPage: ({ pageNumber }: { pageNumber: number }) => <p>Rendered page {pageNumber}</p>,
}));

vi.mock('@/features/shared/pdf/pdfjs', () => ({
  getPdfJs: vi.fn(async () => ({
    getDocument: vi.fn(() => ({
      destroy: vi.fn(),
      promise: Promise.resolve({
        destroy: vi.fn(),
        getPage: vi.fn(),
        numPages: 12,
      }),
    })),
    GlobalWorkerOptions: {},
  })),
}));

describe('PdfReaderClient', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('uses a valid initial page query over saved progress on first load', async () => {
    await saveImportedFile(
      makeFileRecord({ id: 'reader-file', pageCount: 12, storageKey: 'reader-storage' }),
      makePdfBlob('%PDF reader'),
      makeProgress({ fileId: 'reader-file', currentPage: 4 }),
    );

    render(<PdfReaderClient fileId="reader-file" initialPage={8} />);

    expect(await screen.findByText('Rendered page 8')).toBeInTheDocument();
  });

  it('clamps the initial page query to the document page count', async () => {
    await saveImportedFile(
      makeFileRecord({ id: 'reader-file', pageCount: 12, storageKey: 'reader-storage' }),
      makePdfBlob('%PDF reader'),
      makeProgress({ fileId: 'reader-file', currentPage: 4 }),
    );

    render(<PdfReaderClient fileId="reader-file" initialPage={99} />);

    expect(await screen.findByText('Rendered page 12')).toBeInTheDocument();
  });
});
