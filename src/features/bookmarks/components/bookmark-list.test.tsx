import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { upsertBookmark } from '@/features/shared/db/bookmark-repository';
import { saveImportedFile } from '@/features/shared/db/file-repository';
import { resetDatabase } from '@/features/shared/tests/db-test-utils';
import {
  makeBookmark,
  makeFileRecord,
  makePdfBlob,
  makeProgress,
} from '@/features/shared/tests/file-factories';
import { BookmarkList } from './bookmark-list';

async function seedFile(id: string, name: string) {
  await saveImportedFile(
    makeFileRecord({
      id,
      name,
      sha256: `sha256-${id}`,
      storageKey: `storage-${id}`,
    }),
    makePdfBlob(`%PDF ${id}`),
    makeProgress({ fileId: id }),
  );
}

describe('BookmarkList', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('shows empty-state copy when there are no bookmarks', async () => {
    render(<BookmarkList scope="global" />);

    expect(
      await screen.findByText(
        'Bookmarks help you jump back to title pages, chapters, and important pages. Open a PDF and press Bookmark on any page.',
      ),
    ).toBeInTheDocument();
  });

  it('sorts global bookmarks by creation time descending and includes file names', async () => {
    await seedFile('old-file', 'Old Field Guide');
    await seedFile('new-file', 'New Research Notes');
    await upsertBookmark(
      makeBookmark({
        id: 'older-bookmark',
        fileId: 'old-file',
        pageNumber: 2,
        label: 'Older section',
        createdAt: '2026-04-24T10:00:00.000Z',
      }),
    );
    await upsertBookmark(
      makeBookmark({
        id: 'newer-bookmark',
        fileId: 'new-file',
        pageNumber: 6,
        label: 'Newer section',
        createdAt: '2026-04-25T10:00:00.000Z',
      }),
    );

    render(<BookmarkList scope="global" />);

    const items = await screen.findAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Newer section');
    expect(items[0]).toHaveTextContent('New Research Notes');
    expect(items[1]).toHaveTextContent('Older section');
    expect(items[1]).toHaveTextContent('Old Field Guide');
  });

  it('links each bookmark to the reader page query parameter', async () => {
    await seedFile('reader-file', 'Reader Notes');
    await upsertBookmark(
      makeBookmark({
        id: 'reader-bookmark',
        fileId: 'reader-file',
        pageNumber: 8,
        label: 'Important table',
      }),
    );

    render(<BookmarkList scope="global" />);

    const item = await screen.findByRole('listitem', { name: /important table/i });
    expect(
      within(item).getByRole('link', {
        name: 'Open bookmark Important table in Reader Notes on page 8',
      }),
    ).toHaveAttribute('href', '/reader/reader-file?page=8');
  });
});
