import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { upsertBookmark } from '@/features/shared/db/bookmark-repository';
import { resetDatabase } from '@/features/shared/tests/db-test-utils';
import { makeBookmark } from '@/features/shared/tests/file-factories';
import { ReaderToolbar } from './reader-toolbar';

function renderToolbar(
  overrides: Partial<React.ComponentProps<typeof ReaderToolbar>> = {},
) {
  const props: React.ComponentProps<typeof ReaderToolbar> = {
    currentPage: 3,
    fileId: 'reader-file',
    fileTitle: 'Reader Notes',
    onBookmark: vi.fn(),
    onNextPage: vi.fn(),
    onToggleNotesSidebar: vi.fn(),
    onPageChange: vi.fn(),
    onPreviousPage: vi.fn(),
    onScaleChange: vi.fn(),
    notesSidebarOpen: false,
    pageCount: 5,
    scale: 1,
    viewMode: 'single-page',
    ...overrides,
  };

  render(<ReaderToolbar {...props} />);

  return props;
}

describe('ReaderToolbar', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('uses arrow and paging keys to navigate when focus is outside an input', async () => {
    const user = userEvent.setup();
    const props = renderToolbar();

    await user.keyboard('{ArrowRight}{PageDown} {ArrowLeft}{PageUp}{Shift>} {/Shift}');

    expect(props.onNextPage).toHaveBeenCalledTimes(3);
    expect(props.onPreviousPage).toHaveBeenCalledTimes(3);
  });

  it('ignores keyboard shortcuts inside text entry targets', async () => {
    const user = userEvent.setup();
    const props = renderToolbar();

    const pageInput = screen.getByRole('spinbutton', { name: /page number/i });
    await user.click(pageInput);
    await user.keyboard('{ArrowRight}{PageDown} {ArrowLeft}{PageUp}');

    expect(props.onNextPage).not.toHaveBeenCalled();
    expect(props.onPreviousPage).not.toHaveBeenCalled();
  });

  it('clamps submitted page numbers between one and the page count', async () => {
    const user = userEvent.setup();
    const props = renderToolbar();

    const pageInput = screen.getByRole('spinbutton', { name: /page number/i });
    await user.clear(pageInput);
    await user.type(pageInput, '99{Enter}');
    expect(props.onPageChange).toHaveBeenLastCalledWith(5);

    await user.clear(pageInput);
    await user.type(pageInput, '0{Enter}');
    expect(props.onPageChange).toHaveBeenLastCalledWith(1);
  });

  it('passes current page state to the bookmark action', async () => {
    const user = userEvent.setup();
    const props = renderToolbar({ currentPage: 4, scale: 1.5 });

    await user.click(screen.getByRole('button', { name: /bookmark page 4/i }));

    expect(props.onBookmark).toHaveBeenCalledWith({
      currentPage: 4,
      fileId: 'reader-file',
      scale: 1.5,
      viewMode: 'single-page',
    });
  });

  it('shows active bookmark state for the current page', async () => {
    await upsertBookmark(
      makeBookmark({
        id: 'current-page-bookmark',
        fileId: 'reader-file',
        pageNumber: 3,
      }),
    );

    renderToolbar();

    expect(
      await screen.findByRole('button', { name: /bookmark page 3/i, pressed: true }),
    ).toBeInTheDocument();
  });
});
