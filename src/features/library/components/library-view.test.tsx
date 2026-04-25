import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { saveImportedFile } from '@/features/shared/db/file-repository';
import { upsertBookmark } from '@/features/shared/db/bookmark-repository';
import { resetDatabase } from '@/features/shared/tests/db-test-utils';
import { makeBookmark, makeFileRecord, makePdfBlob, makeProgress } from '@/features/shared/tests/file-factories';
import { LibraryView } from './library-view';

async function seedLibraryFile({
  id,
  name,
  originalFileName,
  currentPage,
  pageCount,
  importedAt,
  lastOpenedAt,
  bookmarkCount,
}: {
  id: string;
  name: string;
  originalFileName: string;
  currentPage: number;
  pageCount: number;
  importedAt: string;
  lastOpenedAt: string | null;
  bookmarkCount: number;
}) {
  const file = makeFileRecord({
    id,
    name,
    originalFileName,
    pageCount,
    importedAt,
    lastOpenedAt,
    sha256: `sha256-${id}`,
    storageKey: `storage-${id}`,
  });

  await saveImportedFile(
    file,
    makePdfBlob(`%PDF ${id}`),
    makeProgress({ fileId: id, currentPage }),
  );

  await Promise.all(
    Array.from({ length: bookmarkCount }, (_, index) =>
      upsertBookmark(
        makeBookmark({
          id: `${id}-bookmark-${index + 1}`,
          fileId: id,
          pageNumber: index + 1,
        }),
      ),
    ),
  );
}

describe('LibraryView', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('shows empty library copy with privacy reassurance and an import CTA', async () => {
    render(<LibraryView />);

    expect(await screen.findByRole('heading', { name: /your library is private/i })).toBeInTheDocument();
    expect(screen.getByText(/PDFs stay in this browser/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /import a pdf/i })).toHaveAttribute('href', '/import');
  });

  it('shows continue reading and file list details with actions', async () => {
    await seedLibraryFile({
      id: 'older-file',
      name: 'Older Manual',
      originalFileName: 'manual.pdf',
      currentPage: 5,
      pageCount: 20,
      importedAt: '2026-04-20T12:00:00.000Z',
      lastOpenedAt: '2026-04-24T12:00:00.000Z',
      bookmarkCount: 1,
    });
    await seedLibraryFile({
      id: 'recent-file',
      name: 'Recent Research',
      originalFileName: 'research-source.pdf',
      currentPage: 3,
      pageCount: 6,
      importedAt: '2026-04-21T12:00:00.000Z',
      lastOpenedAt: '2026-04-25T12:00:00.000Z',
      bookmarkCount: 2,
    });

    render(<LibraryView />);

    const continueReading = await screen.findByRole('region', { name: /continue reading/i });
    expect(continueReading).toHaveTextContent('Recent Research');
    expect(within(continueReading).getByRole('link', { name: /open reader/i })).toHaveAttribute(
      'href',
      '/reader/recent-file',
    );

    const recentItem = screen.getByRole('listitem', { name: /recent research/i });
    expect(recentItem).toHaveTextContent('research-source.pdf');
    expect(recentItem).toHaveTextContent('50%');
    expect(recentItem).toHaveTextContent('Last opened Apr 25, 2026');
    expect(recentItem).toHaveTextContent('Imported Apr 21, 2026');
    expect(recentItem).toHaveTextContent('2 bookmarks');
    expect(within(recentItem).getByRole('link', { name: /open reader/i })).toHaveAttribute(
      'href',
      '/reader/recent-file',
    );
    expect(within(recentItem).getByRole('link', { name: /details/i })).toHaveAttribute(
      'href',
      '/files/recent-file',
    );
  });

  it('filters the visible file list by search text', async () => {
    const user = userEvent.setup();
    await seedLibraryFile({
      id: 'matching-file',
      name: 'Architecture Notes',
      originalFileName: 'system-design.pdf',
      currentPage: 1,
      pageCount: 10,
      importedAt: '2026-04-21T12:00:00.000Z',
      lastOpenedAt: null,
      bookmarkCount: 0,
    });
    await seedLibraryFile({
      id: 'hidden-file',
      name: 'Garden Ideas',
      originalFileName: 'plants.pdf',
      currentPage: 1,
      pageCount: 10,
      importedAt: '2026-04-22T12:00:00.000Z',
      lastOpenedAt: null,
      bookmarkCount: 0,
    });

    render(<LibraryView />);

    await screen.findByText('Architecture Notes');
    await user.type(screen.getByRole('searchbox', { name: /search library/i }), 'system');

    expect(screen.getByText('Architecture Notes')).toBeInTheDocument();
    expect(screen.queryByText('Garden Ideas')).not.toBeInTheDocument();
  });
});
