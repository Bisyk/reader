import { describe, expect, it } from 'vitest';
import { hashFile } from './hash-file';

describe('hashFile', () => {
  it('returns the SHA-256 hash for a small Blob', async () => {
    const hash = await hashFile(new Blob(['hello']));

    expect(hash).toBe('2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
  });

  it('returns the same hash for Blobs with identical bytes', async () => {
    const first = new Blob([new Uint8Array([0, 1, 2, 3, 255])]);
    const second = new Blob([new Uint8Array([0, 1, 2, 3, 255])]);

    await expect(hashFile(first)).resolves.toBe(await hashFile(second));
  });
});
