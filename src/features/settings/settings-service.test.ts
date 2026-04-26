import { beforeEach, describe, expect, it } from 'vitest';
import { closeAndReopenDatabase, resetDatabase } from '@/features/shared/tests/db-test-utils';
import { getAppSettings, updateSettings } from './settings-service';

describe('settings service', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('returns the reader settings defaults from the spec', async () => {
    await expect(getAppSettings()).resolves.toEqual({
      id: 'default',
      theme: 'system',
      defaultViewMode: 'continuous',
      defaultScale: 'fit-width',
      autoBookmarkFirstPage: true,
      reducedMotion: false,
    });
  });

  it('persists updated settings across repository reloads', async () => {
    await updateSettings({
      theme: 'dark',
      defaultViewMode: 'single-page',
      defaultScale: 'fit-page',
      autoBookmarkFirstPage: false,
      reducedMotion: true,
    });

    await closeAndReopenDatabase();

    await expect(getAppSettings()).resolves.toEqual({
      id: 'default',
      theme: 'dark',
      defaultViewMode: 'single-page',
      defaultScale: 'fit-page',
      autoBookmarkFirstPage: false,
      reducedMotion: true,
    });
  });
});
