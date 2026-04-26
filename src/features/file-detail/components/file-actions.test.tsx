import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteFileCascade, renameFile } from '@/features/shared/db/file-repository';
import { FileActions } from './file-actions';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

vi.mock('@/features/shared/db/file-repository', () => ({
  deleteFileCascade: vi.fn(),
  renameFile: vi.fn(),
}));

describe('FileActions', () => {
  beforeEach(() => {
    push.mockReset();
    vi.mocked(deleteFileCascade).mockReset();
    vi.mocked(renameFile).mockReset();
  });

  it('confirms deletion with the file name and local data removal warning', async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);

    render(
      <FileActions
        fileId="file-1"
        fileName="Research Notes.pdf"
        onActionError={vi.fn()}
        onRenamed={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /delete/i }));

    expect(confirm).toHaveBeenCalledWith(
      'Delete "Research Notes.pdf"? This removes the PDF, progress, and bookmarks from this browser.',
    );
    expect(deleteFileCascade).not.toHaveBeenCalled();
  });
});
