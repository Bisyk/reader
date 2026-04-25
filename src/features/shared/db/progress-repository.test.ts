import { beforeEach, describe, expect, it } from 'vitest';
import { getProgress, upsertProgress } from './progress-repository';
import { resetDatabase } from '../tests/db-test-utils';
import { makeProgress } from '../tests/file-factories';

describe('progress repository', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('creates default reading progress for a file', async () => {
    const progress = makeProgress({ fileId: 'file-1' });

    await upsertProgress(progress);

    await expect(getProgress('file-1')).resolves.toEqual({
      fileId: 'file-1',
      currentPage: 1,
      scrollOffset: null,
      scale: 'fit-width',
      viewMode: 'continuous',
      updatedAt: progress.updatedAt,
    });
  });

  it('updates progress per file without changing another file', async () => {
    const firstFileProgress = makeProgress({ fileId: 'file-1', currentPage: 2 });
    const secondFileProgress = makeProgress({ fileId: 'file-2', currentPage: 7 });

    await upsertProgress(firstFileProgress);
    await upsertProgress(secondFileProgress);
    await upsertProgress({
      ...firstFileProgress,
      currentPage: 5,
      scrollOffset: 128,
      scale: 1.25,
      updatedAt: '2026-04-25T21:00:00.000Z',
    });

    await expect(getProgress('file-1')).resolves.toMatchObject({
      currentPage: 5,
      scrollOffset: 128,
      scale: 1.25,
    });
    await expect(getProgress('file-2')).resolves.toEqual(secondFileProgress);
  });
});
