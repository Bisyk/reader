import { afterEach, describe, expect, it, vi } from 'vitest';
import { getStorageEstimate, requestPersistentStorage } from './storage-quota';

function setNavigatorStorage(storage: StorageManager | undefined) {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: storage ? { storage } : {},
  });
}

describe('storage quota helpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setNavigatorStorage(undefined);
  });

  it('returns usage, quota, and persisted state when storage APIs are supported', async () => {
    setNavigatorStorage({
      estimate: vi.fn().mockResolvedValue({ usage: 1234, quota: 9876 }),
      persisted: vi.fn().mockResolvedValue(true),
    } as unknown as StorageManager);

    await expect(getStorageEstimate()).resolves.toEqual({
      supported: true,
      usageBytes: 1234,
      quotaBytes: 9876,
      persisted: true,
    });
  });

  it('returns an unavailable estimate when storage APIs are unsupported', async () => {
    setNavigatorStorage(undefined);

    await expect(getStorageEstimate()).resolves.toEqual({
      supported: false,
      usageBytes: null,
      quotaBytes: null,
      persisted: null,
    });
  });

  it('returns granted when persistent storage is granted', async () => {
    setNavigatorStorage({
      persist: vi.fn().mockResolvedValue(true),
    } as unknown as StorageManager);

    await expect(requestPersistentStorage()).resolves.toBe('granted');
  });

  it('returns denied when persistent storage is denied', async () => {
    setNavigatorStorage({
      persist: vi.fn().mockResolvedValue(false),
    } as unknown as StorageManager);

    await expect(requestPersistentStorage()).resolves.toBe('denied');
  });

  it('returns unsupported when persistent storage cannot be requested', async () => {
    setNavigatorStorage(undefined);

    await expect(requestPersistentStorage()).resolves.toBe('unsupported');
  });
});
