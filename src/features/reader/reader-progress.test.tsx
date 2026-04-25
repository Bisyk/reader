import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveImportedFile } from '@/features/shared/db/file-repository';
import { getProgress } from '@/features/shared/db/progress-repository';
import type { ReaderScale, ViewMode } from '@/features/shared/db/schema';
import { resetDatabase } from '@/features/shared/tests/db-test-utils';
import { makeFileRecord, makePdfBlob, makeProgress } from '@/features/shared/tests/file-factories';
import { useReaderDocument } from './hooks/use-reader-document';
import { useReaderProgress } from './hooks/use-reader-progress';

vi.mock('@/features/shared/pdf/pdfjs', () => ({
  getPdfJs: vi.fn(async () => ({
    getDocument: vi.fn(() => ({
      promise: Promise.resolve({
        destroy: vi.fn(),
        getPage: vi.fn(),
        numPages: 9,
      }),
    })),
    GlobalWorkerOptions: {},
  })),
}));

function ProgressProbe({ fileId }: { fileId: string }) {
  const documentState = useReaderDocument(fileId);

  if (documentState.status !== 'ready') {
    return <p>{documentState.status}</p>;
  }

  return (
    <p>
      Page {documentState.progress.currentPage}, scale {String(documentState.progress.scale)}, view{' '}
      {documentState.progress.viewMode}
    </p>
  );
}

function SaveProbe({
  currentPage,
  fileId,
  scale = 1.25,
  viewMode = 'single-page',
}: {
  currentPage: number;
  fileId: string;
  scale?: ReaderScale;
  viewMode?: ViewMode;
}) {
  useReaderProgress({
    fileId,
    currentPage,
    scale,
    scrollOffset: 0,
    viewMode,
  });

  return null;
}

describe('reader progress', () => {
  beforeEach(async () => {
    vi.useRealTimers();
    await resetDatabase();
  });

  it('restores saved page, scale, and view mode when opening a document', async () => {
    await saveImportedFile(
      makeFileRecord({ id: 'reader-file', pageCount: 9, storageKey: 'reader-storage' }),
      makePdfBlob('%PDF reader'),
      makeProgress({
        fileId: 'reader-file',
        currentPage: 4,
        scale: 1.5,
        viewMode: 'single-page',
      }),
    );

    render(<ProgressProbe fileId="reader-file" />);

    expect(
      await screen.findByText('Page 4, scale 1.5, view single-page'),
    ).toBeInTheDocument();
  });

  it('saves progress when the active page changes after debounce', async () => {
    await saveImportedFile(
      makeFileRecord({ id: 'reader-file', storageKey: 'reader-storage' }),
      makePdfBlob('%PDF reader'),
      makeProgress({ fileId: 'reader-file', currentPage: 1 }),
    );

    const { rerender } = render(<SaveProbe currentPage={2} fileId="reader-file" />);
    rerender(<SaveProbe currentPage={5} fileId="reader-file" />);

    await expect(getProgress('reader-file')).resolves.toMatchObject({ currentPage: 1 });

    await waitFor(async () => {
      await expect(getProgress('reader-file')).resolves.toMatchObject({
        currentPage: 5,
        scale: 1.25,
        viewMode: 'single-page',
      });
    });
  });

  it('flushes progress when the document becomes hidden', async () => {
    await saveImportedFile(
      makeFileRecord({ id: 'reader-file', storageKey: 'reader-storage' }),
      makePdfBlob('%PDF reader'),
      makeProgress({ fileId: 'reader-file', currentPage: 1 }),
    );

    render(<SaveProbe currentPage={7} fileId="reader-file" scale="fit-width" />);

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    });
    document.dispatchEvent(new Event('visibilitychange'));

    await waitFor(async () => {
      await expect(getProgress('reader-file')).resolves.toMatchObject({
        currentPage: 7,
        scale: 'fit-width',
      });
    });
  });
});
