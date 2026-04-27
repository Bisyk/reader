import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveImportedFile } from '@/features/shared/db/file-repository';
import { db } from '@/features/shared/db/db';
import { saveSettings } from '@/features/shared/db/settings-repository';
import { resetDatabase } from '@/features/shared/tests/db-test-utils';
import { makeFileRecord, makePdfBlob, makeProgress } from '@/features/shared/tests/file-factories';
import { PdfReaderClient } from './pdf-reader-client';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: vi.fn(),
  }),
}));

vi.mock('./pdf-canvas-page', () => ({
  PdfCanvasPage: ({ pageNumber }: { pageNumber: number }) => <p>Rendered page {pageNumber}</p>,
}));

vi.mock('./reader-toolbar', () => ({
  ReaderToolbar: ({
    notesSidebarOpen,
    onToggleNotesSidebar,
    scale,
    viewMode,
  }: {
    notesSidebarOpen: boolean;
    onToggleNotesSidebar: () => void;
    scale: unknown;
    viewMode: string;
  }) => (
    <>
      <p>
        Toolbar scale {String(scale)} view {viewMode}
      </p>
      <button onClick={onToggleNotesSidebar} type="button">
        {notesSidebarOpen ? 'Hide notes' : 'Show notes'}
      </button>
    </>
  ),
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

  it('uses reader defaults from settings when saved progress is missing', async () => {
    await saveSettings({
      id: 'default',
      theme: 'system',
      defaultViewMode: 'continuous',
      defaultScale: 'fit-page',
      autoBookmarkFirstPage: true,
      reducedMotion: false,
      notesSidebarOpen: false,
    });
    await saveImportedFile(
      makeFileRecord({ id: 'reader-file', pageCount: 12, storageKey: 'reader-storage' }),
      makePdfBlob('%PDF reader'),
      makeProgress({ fileId: 'reader-file' }),
    );
    await db.progress.delete('reader-file');

    render(<PdfReaderClient fileId="reader-file" />);

    expect(await screen.findByText('Toolbar scale fit-page view continuous')).toBeInTheDocument();
  });

  it('closes notes sidebar when clicking outside of panel', async () => {
    await saveImportedFile(
      makeFileRecord({ id: 'reader-file', pageCount: 12, storageKey: 'reader-storage' }),
      makePdfBlob('%PDF reader'),
      makeProgress({ fileId: 'reader-file', currentPage: 4 }),
    );

    render(<PdfReaderClient fileId="reader-file" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Show notes' }));

    expect(await screen.findByRole('heading', { name: 'Notes' })).toBeInTheDocument();

    fireEvent.pointerDown(document.body);

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Notes' })).not.toBeInTheDocument();
    });
  });
});
