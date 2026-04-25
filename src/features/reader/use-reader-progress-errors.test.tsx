import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReadingProgress } from '@/features/shared/db/schema';
import { useReaderProgress } from './hooks/use-reader-progress';

const upsertProgressMock = vi.fn<(progress: ReadingProgress) => Promise<void>>();

vi.mock('@/features/shared/db/progress-repository', () => ({
  upsertProgress: (progress: ReadingProgress) => upsertProgressMock(progress),
}));

function SaveProbe({
  currentPage,
  onSaveError,
}: {
  currentPage: number;
  onSaveError?: (message: string) => void;
}) {
  useReaderProgress({
    currentPage,
    fileId: 'reader-file',
    onSaveError,
    scale: 1,
    scrollOffset: 0,
    viewMode: 'single-page',
  });

  return null;
}

describe('useReaderProgress save failures', () => {
  beforeEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    upsertProgressMock.mockResolvedValue(undefined);
  });

  it('reports failed progress writes', async () => {
    const onSaveError = vi.fn();
    upsertProgressMock.mockRejectedValueOnce(new Error('write failed'));

    render(<SaveProbe currentPage={2} onSaveError={onSaveError} />);

    await waitFor(() => {
      expect(onSaveError).toHaveBeenCalledWith('We could not save your reading progress.');
    });
  });

  it('does not allow an older slow save to run after newer state is available', async () => {
    let releaseFirstSave!: () => void;
    upsertProgressMock.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          releaseFirstSave = resolve;
        }),
    );
    upsertProgressMock.mockResolvedValue(undefined);

    const { rerender } = render(<SaveProbe currentPage={2} />);

    await waitFor(() => {
      expect(upsertProgressMock).toHaveBeenCalledWith(
        expect.objectContaining({ currentPage: 2 }),
      );
    });

    rerender(<SaveProbe currentPage={5} />);
    releaseFirstSave();

    await waitFor(() => {
      expect(upsertProgressMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ currentPage: 5 }),
      );
    });
    expect(upsertProgressMock).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
