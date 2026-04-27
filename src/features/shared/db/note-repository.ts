import { db } from './db';
import type { Note, NoteSortOrder } from './schema';

function byCreatedDescending(a: Note, b: Note): number {
  return b.createdAt.localeCompare(a.createdAt);
}

function byPageAscending(a: Note, b: Note): number {
  if (a.pageNumber !== b.pageNumber) {
    return a.pageNumber - b.pageNumber;
  }

  return b.createdAt.localeCompare(a.createdAt);
}

export async function listNotesForFile(
  fileId: string,
  sortOrder: NoteSortOrder = 'created-desc',
): Promise<Note[]> {
  const notes = await db.notes.where('fileId').equals(fileId).toArray();
  return notes.sort(sortOrder === 'page-asc' ? byPageAscending : byCreatedDescending);
}

export async function getNoteById(noteId: string): Promise<Note | undefined> {
  return db.notes.get(noteId);
}

export async function saveNote(note: Note): Promise<void> {
  await db.notes.put(note);
}

export async function deleteNote(noteId: string): Promise<void> {
  await db.notes.delete(noteId);
}
