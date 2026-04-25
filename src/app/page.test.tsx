import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Home from './page';

describe('Home', () => {
  it('links the empty library CTA to the import route', () => {
    render(<Home />);

    expect(screen.getByRole('link', { name: 'Import a PDF' })).toHaveAttribute(
      'href',
      '/import',
    );
  });
});
