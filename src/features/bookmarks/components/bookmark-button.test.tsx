import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Bookmark } from '@/features/shared/db/schema';
import { findBookmarkForPage } from '@/features/shared/db/bookmark-repository';
import { toggleBookmarkForPage } from '../bookmark-service';
import { BookmarkButton } from './bookmark-button';

vi.mock('@/features/shared/db/bookmark-repository', () => ({
  findBookmarkForPage: vi.fn(),
}));

vi.mock('../bookmark-service', () => ({
  toggleBookmarkForPage: vi.fn(),
}));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });

  return { promise, reject, resolve };
}

describe('BookmarkButton', () => {
  beforeEach(() => {
    vi.mocked(findBookmarkForPage).mockReset();
    vi.mocked(toggleBookmarkForPage).mockReset();
  });

  it('ignores a stale post-toggle refresh after the button moves to another page', async () => {
    const user = userEvent.setup();
    const toggle = deferred<{ bookmarked: boolean }>();
    const staleRefresh = deferred<Bookmark | undefined>();

    vi.mocked(findBookmarkForPage)
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(undefined)
      .mockReturnValueOnce(staleRefresh.promise);
    vi.mocked(toggleBookmarkForPage).mockReturnValueOnce(toggle.promise).mockResolvedValueOnce({
      bookmarked: true,
    });

    const { rerender } = render(<BookmarkButton fileId="reader-file" pageNumber={2} />);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /bookmark page 2/i })).toHaveAttribute(
        'aria-pressed',
        'false',
      ),
    );
    await user.click(screen.getByRole('button', { name: /bookmark page 2/i }));

    rerender(<BookmarkButton fileId="reader-file" pageNumber={3} />);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /bookmark page 3/i })).toHaveAttribute(
        'aria-pressed',
        'false',
      ),
    );
    toggle.resolve({ bookmarked: false });
    staleRefresh.resolve({
      id: 'page-2-bookmark',
      fileId: 'reader-file',
      pageNumber: 2,
      label: 'Page 2',
      note: null,
      kind: 'bookmark',
      createdAt: '2026-04-25T20:00:00.000Z',
      thumbnailStorageKey: null,
    });

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /bookmark page 3/i })).not.toBeDisabled(),
    );
    expect(screen.getByRole('button', { name: /bookmark page 3/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    await user.click(screen.getByRole('button', { name: /bookmark page 3/i }));

    expect(toggleBookmarkForPage).toHaveBeenLastCalledWith({
      fileId: 'reader-file',
      pageNumber: 3,
      existingBookmarkId: null,
    });
  });
});
