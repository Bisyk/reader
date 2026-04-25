import { db } from './db';
import type { ReadingProgress } from './schema';

export async function getProgress(fileId: string): Promise<ReadingProgress | undefined> {
  return db.progress.get(fileId);
}

export async function upsertProgress(progress: ReadingProgress): Promise<void> {
  await db.progress.put(progress);
}
