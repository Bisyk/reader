import { db } from '../db/db';

export async function resetDatabase(): Promise<void> {
  db.close();
  await db.delete();
  await db.open();
}

export async function closeAndReopenDatabase(): Promise<void> {
  db.close();
  await db.open();
}
