import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ReaderPlaceholderPage from './page';

describe('ReaderPlaceholderPage', () => {
  it('shows a temporary reader placeholder with library and detail navigation', async () => {
    render(await ReaderPlaceholderPage({ params: Promise.resolve({ fileId: 'file-123' }) }));

    expect(await screen.findByRole('heading', { name: /reader is coming next/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to library/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /file details/i })).toHaveAttribute(
      'href',
      '/files/file-123',
    );
  });
});
