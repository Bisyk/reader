import { getSettings, saveSettings } from '@/features/shared/db/settings-repository';
import type { AppSettings } from '@/features/shared/db/schema';

export type SettingsUpdate = Partial<Omit<AppSettings, 'id'>>;

let settingsUpdateQueue: Promise<void> = Promise.resolve();

export async function getAppSettings(): Promise<AppSettings> {
  return getSettings();
}

export async function updateSettings(update: SettingsUpdate): Promise<AppSettings> {
  const nextUpdate = settingsUpdateQueue.then(async () => {
    const currentSettings = await getSettings();
    const nextSettings: AppSettings = {
      ...currentSettings,
      ...update,
      id: 'default',
    };

    await saveSettings(nextSettings);

    return nextSettings;
  });

  settingsUpdateQueue = nextUpdate.then(
    () => undefined,
    () => undefined,
  );

  return nextUpdate;
}
