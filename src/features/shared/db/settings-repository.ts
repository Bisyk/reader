import { db } from './db';
import type { AppSettings } from './schema';

const DEFAULT_SETTINGS: AppSettings = {
  id: 'default',
  theme: 'system',
  defaultViewMode: 'continuous',
  defaultScale: 'fit-width',
  autoBookmarkFirstPage: true,
  reducedMotion: false,
  notesSidebarOpen: false,
};

export async function getSettings(): Promise<AppSettings> {
  return (await db.settings.get('default')) ?? DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await db.settings.put(settings);
}
