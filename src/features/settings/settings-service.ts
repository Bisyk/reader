import { getSettings, saveSettings } from '@/features/shared/db/settings-repository';
import type { AppSettings } from '@/features/shared/db/schema';

export type SettingsUpdate = Partial<Omit<AppSettings, 'id'>>;

export async function getAppSettings(): Promise<AppSettings> {
  return getSettings();
}

export async function updateSettings(update: SettingsUpdate): Promise<AppSettings> {
  const currentSettings = await getSettings();
  const nextSettings: AppSettings = {
    ...currentSettings,
    ...update,
    id: 'default',
  };

  await saveSettings(nextSettings);

  return nextSettings;
}
