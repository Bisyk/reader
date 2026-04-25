import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '@/features/shared/tests/db-test-utils';
import Home from './page';

describe('Home', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('links the empty library CTA to the import route', async () => {
    render(<Home />);

    expect(await screen.findByRole('link', { name: 'Import a PDF' })).toHaveAttribute(
      'href',
      '/import',
    );
  });
});
