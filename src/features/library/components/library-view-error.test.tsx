import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LibraryView } from './library-view';

vi.mock('@/features/shared/db/file-repository', () => ({
  listFiles: vi.fn().mockRejectedValue(new Error('IndexedDB unavailable')),
}));

vi.mock('@/features/shared/db/bookmark-repository', () => ({
  listBookmarks: vi.fn().mockResolvedValue([]),
}));

vi.mock('@/features/shared/db/progress-repository', () => ({
  getProgress: vi.fn(),
}));

describe('LibraryView load errors', () => {
  it('shows a recoverable error when the local library cannot load', async () => {
    render(<LibraryView />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not load your local library.',
    );
    expect(screen.getByRole('button', { name: /try again/i })).toBeEnabled();
  });
});
