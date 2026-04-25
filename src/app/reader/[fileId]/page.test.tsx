import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ReaderPage from './page';

vi.mock('@/features/reader/components/pdf-reader-client', () => ({
  PdfReaderClient: ({ fileId }: { fileId: string }) => <div>Reader client for {fileId}</div>,
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({ fileId: 'file-123' }),
}));

describe('ReaderPage', () => {
  it('renders the client reader for the route file id', async () => {
    render(<ReaderPage />);

    expect(await screen.findByText('Reader client for file-123')).toBeInTheDocument();
  });
});
