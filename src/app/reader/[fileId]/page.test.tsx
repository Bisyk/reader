import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ReaderPage, { parseReaderInitialPage } from './page';

vi.mock('./reader-page-client', () => ({
  ReaderPageClient: ({
    fileId,
    initialPage,
  }: {
    fileId: string;
    initialPage: number | null;
  }) => (
    <div>
      Reader client for {fileId}
      {initialPage ? ` at page ${initialPage}` : ''}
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
  it('renders the client reader with the route file id and parsed query page', async () => {
    const page = await ReaderPage({
      params: Promise.resolve({ fileId: 'file-123' }),
      searchParams: Promise.resolve({ page: '8' }),
    });

    render(page);

    expect(await screen.findByText('Reader client for file-123 at page 8')).toBeInTheDocument();
  });
});
