export interface StorageEstimate {
  supported: boolean;
  usageBytes: number | null;
  quotaBytes: number | null;
  persisted: boolean | null;
}

const unavailableEstimate: StorageEstimate = {
  supported: false,
  usageBytes: null,
  quotaBytes: null,
  persisted: null,
};

function getStorageManager(): StorageManager | null {
  if (typeof navigator === 'undefined' || !navigator.storage) {
    return null;
  }

  return navigator.storage;
}

export async function getStorageEstimate(): Promise<StorageEstimate> {
  const storage = getStorageManager();

  if (!storage || typeof storage.estimate !== 'function') {
    return unavailableEstimate;
  }

  const [estimate, persisted] = await Promise.all([
    storage.estimate(),
    typeof storage.persisted === 'function' ? storage.persisted() : Promise.resolve(null),
  ]);

  return {
    supported: true,
    usageBytes: estimate.usage ?? null,
    quotaBytes: estimate.quota ?? null,
    persisted,
  };
}

export async function requestPersistentStorage(): Promise<'granted' | 'denied' | 'unsupported'> {
  const storage = getStorageManager();

  if (!storage || typeof storage.persist !== 'function') {
    return 'unsupported';
  }

  return (await storage.persist()) ? 'granted' : 'denied';
}
