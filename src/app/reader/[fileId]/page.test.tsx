import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ReaderPage, { parseReaderInitialPage, parseReaderNoteId } from './page';

vi.mock('./reader-page-client', () => ({
  ReaderPageClient: ({
    fileId,
    initialPage,
    initialNoteId,
  }: {
    fileId: string;
    initialPage: number | null;
    initialNoteId: string | null;
  }) => (
    <div>
      Reader client for {fileId}
      {initialPage ? ` at page ${initialPage}` : ''}
      {initialNoteId ? ` note ${initialNoteId}` : ''}
    </div>
  ),
}));

describe('parseReaderInitialPage', () => {
  it('parses a positive integer page search param', () => {
    expect(parseReaderInitialPage('8')).toBe(8);
  });

  it('ignores missing, array, invalid, and non-positive page search params', () => {
    expect(parseReaderInitialPage(undefined)).toBeNull();
    expect(parseReaderInitialPage(['8'])).toBeNull();
    expect(parseReaderInitialPage('chapter-1')).toBeNull();
    expect(parseReaderInitialPage('0')).toBeNull();
  });
});

describe('ReaderPage', () => {
  it('parses valid note ids from query', () => {
    expect(parseReaderNoteId('note-1')).toBe('note-1');
    expect(parseReaderNoteId('   ')).toBeNull();
    expect(parseReaderNoteId(['note-1'])).toBeNull();
  });

  it('renders the client reader with the route file id and parsed query page', async () => {
    const page = await ReaderPage({
      params: Promise.resolve({ fileId: 'file-123' }),
      searchParams: Promise.resolve({ page: '8', noteId: 'note-9' }),
    });

    render(page);

    expect(await screen.findByText('Reader client for file-123 at page 8 note note-9')).toBeInTheDocument();
  });
});
