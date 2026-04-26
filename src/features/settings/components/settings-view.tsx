'use client';

import { useEffect, useState } from 'react';
import type { AppSettings, ReaderScale } from '@/features/shared/db/schema';
import { getAppSettings, updateSettings, type SettingsUpdate } from '../settings-service';
import { StorageSettings } from './storage-settings';

type SettingsState =
  | { status: 'loading'; settings: null; message: null }
  | { status: 'ready'; settings: AppSettings; message: string | null }
  | { status: 'error'; settings: null; message: string };

const fieldClassName =
  'mt-2 min-h-11 w-full rounded-full border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] px-4 text-sm text-[hsl(var(--text-primary))] outline-none transition-colors focus:border-[hsl(var(--accent))]';

function serializeScale(scale: ReaderScale): string {
  return typeof scale === 'number' ? String(scale) : scale;
}

function parseScale(value: string): ReaderScale {
  const numericScale = Number(value);

  return Number.isFinite(numericScale) ? numericScale : (value as ReaderScale);
}

export function SettingsView() {
  const [state, setState] = useState<SettingsState>({
    status: 'loading',
    settings: null,
    message: null,
  });
  const [isSaving, setIsSaving] = useState(false);

  async function refreshSettings() {
    try {
      const settings = await getAppSettings();
      setState({ status: 'ready', settings, message: null });
    } catch {
      setState({
        status: 'error',
        settings: null,
        message: 'We could not load settings from this browser. Try refreshing the page.',
      });
    }
  }

  useEffect(() => {
    let isActive = true;

    void getAppSettings()
      .then((settings) => {
        if (isActive) {
          setState({ status: 'ready', settings, message: null });
        }
      })
      .catch(() => {
        if (isActive) {
          setState({
            status: 'error',
            settings: null,
            message: 'We could not load settings from this browser. Try refreshing the page.',
          });
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  async function saveUpdate(update: SettingsUpdate) {
    if (state.status !== 'ready') {
      return;
    }

    const previousSettings = state.settings;
    const optimisticSettings = { ...previousSettings, ...update, id: 'default' as const };

    setState({ status: 'ready', settings: optimisticSettings, message: null });
    setIsSaving(true);
    try {
      const savedSettings = await updateSettings(update);
      setState({ status: 'ready', settings: savedSettings, message: 'Settings saved.' });
    } catch {
      setState({
        status: 'ready',
        settings: previousSettings,
        message: 'We could not save settings. Your last change was not applied.',
      });
    } finally {
      setIsSaving(false);
    }
  }

  if (state.status === 'loading') {
    return (
      <section className="w-full rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 shadow-sm">
        <p className="text-sm text-[hsl(var(--text-secondary))]" role="status">
          Loading settings...
        </p>
      </section>
    );
  }

  if (state.status === 'error') {
    return (
      <section
        className="w-full rounded-[2rem] border border-red-200 bg-red-50 p-6 text-red-950 shadow-sm"
        role="alert"
      >
        <h1 className="text-3xl font-semibold tracking-[-0.04em]">Settings unavailable</h1>
        <p className="mt-3 text-sm leading-6">{state.message}</p>
        <button
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-red-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-red-800"
          onClick={refreshSettings}
          type="button"
        >
          Try again
        </button>
      </section>
    );
  }

  const { settings } = state;

  return (
    <section className="w-full rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">
            Settings
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-[hsl(var(--text-primary))]">
            Reader preferences
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[hsl(var(--text-secondary))]">
            These preferences stay in this browser with your local PDF library.
          </p>
        </div>
        <p aria-live="polite" className="text-sm text-[hsl(var(--text-secondary))]" role="status">
          {isSaving ? 'Saving...' : state.message}
        </p>
      </div>

      <div className="mt-8 grid gap-5">
        <StorageSettings />

        <section className="rounded-[1.5rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-reader))] p-5">
          <h2 className="text-xl font-semibold tracking-[-0.03em] text-[hsl(var(--text-primary))]">
            Reading defaults
          </h2>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium text-[hsl(var(--text-secondary))]">
                Theme preference
              </span>
              <select
                className={fieldClassName}
                onChange={(event) => {
                  void saveUpdate({ theme: event.currentTarget.value as AppSettings['theme'] });
                }}
                value={settings.theme}
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-[hsl(var(--text-secondary))]">
                Default view mode
              </span>
              <select
                className={fieldClassName}
                onChange={(event) => {
                  void saveUpdate({
                    defaultViewMode: event.currentTarget.value as AppSettings['defaultViewMode'],
                  });
                }}
                value={settings.defaultViewMode}
              >
                <option value="continuous">Continuous</option>
                <option value="single-page">Single page</option>
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-[hsl(var(--text-secondary))]">
                Default scale
              </span>
              <select
                className={fieldClassName}
                onChange={(event) => {
                  void saveUpdate({ defaultScale: parseScale(event.currentTarget.value) });
                }}
                value={serializeScale(settings.defaultScale)}
              >
                <option value="fit-width">Fit width</option>
                <option value="fit-page">Fit page</option>
                <option value="1">100%</option>
                <option value="1.25">125%</option>
              </select>
            </label>
          </div>

          <div className="mt-5 grid gap-3">
            <label className="flex items-start gap-3 rounded-2xl border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-4">
              <input
                checked={settings.autoBookmarkFirstPage}
                className="mt-1 h-4 w-4 accent-[hsl(var(--accent))]"
                onChange={(event) => {
                  void saveUpdate({ autoBookmarkFirstPage: event.currentTarget.checked });
                }}
                type="checkbox"
              />
              <span>
                <span className="block text-sm font-semibold text-[hsl(var(--text-primary))]">
                  Auto-bookmark first page
                </span>
                <span className="mt-1 block text-sm leading-6 text-[hsl(var(--text-secondary))]">
                  Add a title-page bookmark during import when one can be detected.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-3 rounded-2xl border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-4">
              <input
                checked={settings.reducedMotion}
                className="mt-1 h-4 w-4 accent-[hsl(var(--accent))]"
                onChange={(event) => {
                  void saveUpdate({ reducedMotion: event.currentTarget.checked });
                }}
                type="checkbox"
              />
              <span>
                <span className="block text-sm font-semibold text-[hsl(var(--text-primary))]">
                  Reduced-motion preference
                </span>
                <span className="mt-1 block text-sm leading-6 text-[hsl(var(--text-secondary))]">
                  Prefer calmer transitions and reader interactions.
                </span>
              </span>
            </label>
          </div>
        </section>
      </div>
    </section>
  );
}
