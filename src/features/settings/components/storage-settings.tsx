'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/features/shared/components/button';
import {
  getStorageEstimate,
  requestPersistentStorage,
  type StorageEstimate,
} from '@/features/shared/storage/storage-quota';

type StorageState =
  | { status: 'loading'; estimate: null; message: null }
  | { status: 'ready'; estimate: StorageEstimate; message: string | null }
  | { status: 'error'; estimate: null; message: string };

function formatBytes(bytes: number | null): string {
  if (bytes === null) {
    return 'Unavailable';
  }

  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 1,
    style: 'unit',
    unit: 'megabyte',
    unitDisplay: 'short',
  }).format(bytes / 1_000_000);
}

function formatPersistentStatus(estimate: StorageEstimate): string {
  if (!estimate.supported || estimate.persisted === null) {
    return 'Unavailable in this browser';
  }

  return estimate.persisted ? 'Persistent storage is enabled' : 'Persistent storage is not enabled';
}

export function StorageSettings() {
  const [state, setState] = useState<StorageState>({
    status: 'loading',
    estimate: null,
    message: null,
  });
  const [isRequestingPersistence, setIsRequestingPersistence] = useState(false);

  async function refreshEstimate() {
    try {
      const estimate = await getStorageEstimate();
      setState({ status: 'ready', estimate, message: null });
    } catch {
      setState({
        status: 'error',
        estimate: null,
        message: 'We could not read browser storage usage. Try refreshing the page.',
      });
    }
  }

  useEffect(() => {
    let isActive = true;

    void getStorageEstimate()
      .then((estimate) => {
        if (isActive) {
          setState({ status: 'ready', estimate, message: null });
        }
      })
      .catch(() => {
        if (isActive) {
          setState({
            status: 'error',
            estimate: null,
            message: 'We could not read browser storage usage. Try refreshing the page.',
          });
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  async function handleRequestPersistence() {
    setIsRequestingPersistence(true);
    try {
      const result = await requestPersistentStorage();
      const message =
        result === 'granted'
          ? 'Persistent storage is enabled for this browser.'
          : result === 'denied'
            ? 'This browser did not grant persistent storage.'
            : 'Persistent storage requests are not supported in this browser.';

      const estimate = await getStorageEstimate();
      setState({ status: 'ready', estimate, message });
    } catch {
      setState((currentState) => ({
        status: 'error',
        estimate: null,
        message:
          currentState.status === 'ready'
            ? 'We could not update persistent storage. Try again.'
            : 'We could not update persistent storage. Try refreshing the page.',
      }));
    } finally {
      setIsRequestingPersistence(false);
    }
  }

  if (state.status === 'loading') {
    return (
      <section className="rounded-[1.5rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-reader))] p-5">
        <h2 className="text-xl font-semibold tracking-[-0.03em] text-[hsl(var(--text-primary))]">
          Browser storage
        </h2>
        <p className="mt-3 text-sm text-[hsl(var(--text-secondary))]">Checking storage usage...</p>
      </section>
    );
  }

  if (state.status === 'error') {
    return (
      <section
        className="rounded-[1.5rem] border border-red-200 bg-red-50 p-5 text-red-950"
        role="alert"
      >
        <h2 className="text-xl font-semibold tracking-[-0.03em]">Browser storage</h2>
        <p className="mt-3 text-sm leading-6">{state.message}</p>
        <Button className="mt-4" onClick={refreshEstimate} variant="secondary">
          Try again
        </Button>
      </section>
    );
  }

  const { estimate } = state;

  return (
    <section className="rounded-[1.5rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-reader))] p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-[-0.03em] text-[hsl(var(--text-primary))]">
            Browser storage
          </h2>
          <p className="mt-2 text-sm leading-6 text-[hsl(var(--text-secondary))]">
            PDFs, reading progress, and bookmarks are stored in this browser.
          </p>
        </div>
        <Button
          disabled={isRequestingPersistence}
          onClick={handleRequestPersistence}
          variant="secondary"
        >
          {isRequestingPersistence ? 'Requesting...' : 'Request persistent storage'}
        </Button>
      </div>

      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
        <div className="rounded-2xl border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-4">
          <dt className="font-semibold text-[hsl(var(--text-primary))]">Used</dt>
          <dd className="mt-1 text-[hsl(var(--text-secondary))]">
            {estimate.supported ? formatBytes(estimate.usageBytes) : 'Unavailable'}
          </dd>
        </div>
        <div className="rounded-2xl border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-4">
          <dt className="font-semibold text-[hsl(var(--text-primary))]">Quota</dt>
          <dd className="mt-1 text-[hsl(var(--text-secondary))]">
            {estimate.supported ? formatBytes(estimate.quotaBytes) : 'Unavailable'}
          </dd>
        </div>
        <div className="rounded-2xl border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-4">
          <dt className="font-semibold text-[hsl(var(--text-primary))]">Persistence</dt>
          <dd className="mt-1 text-[hsl(var(--text-secondary))]">
            {formatPersistentStatus(estimate)}
          </dd>
        </div>
      </dl>

      {state.message ? (
        <p
          className="mt-4 rounded-2xl border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] px-4 py-3 text-sm text-[hsl(var(--text-secondary))]"
          role="status"
        >
          {state.message}
        </p>
      ) : null}
    </section>
  );
}
