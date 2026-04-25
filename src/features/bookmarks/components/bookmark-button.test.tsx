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

  it('does not submit the previous page bookmark id while the next page lookup is pending', async () => {
    const user = userEvent.setup();
    const pendingPageThreeLookup = deferred<Bookmark | undefined>();

    vi.mocked(findBookmarkForPage)
      .mockResolvedValueOnce({
        id: 'page-2-bookmark',
        fileId: 'reader-file',
        pageNumber: 2,
        label: 'Page 2',
        note: null,
        kind: 'bookmark',
        createdAt: '2026-04-25T20:00:00.000Z',
        thumbnailStorageKey: null,
      })
      .mockReturnValueOnce(pendingPageThreeLookup.promise)
      .mockResolvedValueOnce(undefined);
    vi.mocked(toggleBookmarkForPage).mockResolvedValue({ bookmarked: true });

    const { rerender } = render(<BookmarkButton fileId="reader-file" pageNumber={2} />);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /bookmark page 2/i })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    );

    rerender(<BookmarkButton fileId="reader-file" pageNumber={3} />);

    expect(screen.getByRole('button', { name: /bookmark page 3/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await user.click(screen.getByRole('button', { name: /bookmark page 3/i }));

    expect(toggleBookmarkForPage).toHaveBeenCalledWith({
      fileId: 'reader-file',
      pageNumber: 3,
      existingBookmarkId: null,
    });

    pendingPageThreeLookup.resolve(undefined);
  });

  it('lets the current page lookup win when an old page refresh starts later', async () => {
    const user = userEvent.setup();
    const pageThreeLookup = deferred<Bookmark | undefined>();
    const toggle = deferred<{ bookmarked: boolean }>();
    const staleRefresh = deferred<Bookmark | undefined>();

    vi.mocked(findBookmarkForPage)
      .mockResolvedValueOnce(undefined)
      .mockReturnValueOnce(pageThreeLookup.promise)
      .mockReturnValueOnce(staleRefresh.promise);
    vi.mocked(toggleBookmarkForPage).mockReturnValueOnce(toggle.promise);

    const { rerender } = render(<BookmarkButton fileId="reader-file" pageNumber={2} />);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /bookmark page 2/i })).toHaveAttribute(
        'aria-pressed',
        'false',
      ),
    );
    await user.click(screen.getByRole('button', { name: /bookmark page 2/i }));
    rerender(<BookmarkButton fileId="reader-file" pageNumber={3} />);

    toggle.resolve({ bookmarked: true });
    await waitFor(() => expect(findBookmarkForPage).toHaveBeenCalledTimes(3));

    staleRefresh.resolve(undefined);
    pageThreeLookup.resolve({
      id: 'page-3-bookmark',
      fileId: 'reader-file',
      pageNumber: 3,
      label: 'Page 3',
      note: null,
      kind: 'bookmark',
      createdAt: '2026-04-25T20:00:00.000Z',
      thumbnailStorageKey: null,
    });

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /bookmark page 3/i })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    );
  });
});
