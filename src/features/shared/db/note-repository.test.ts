import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '@/features/shared/tests/db-test-utils';
import { listNotesForFile, saveNote } from './note-repository';
import type { Note } from './schema';

function makeNote(overrides: Partial<Note>): Note {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    fileId: overrides.fileId ?? 'file-1',
    pageNumber: overrides.pageNumber ?? 1,
    title: overrides.title ?? null,
    selectedText: overrides.selectedText ?? 'selection',
    comment: overrides.comment ?? null,
    color: overrides.color ?? '#ff0',
    anchor: overrides.anchor ?? { quote: 'quote', prefix: '', suffix: '', rects: [] },
    createdAt: overrides.createdAt ?? '2026-01-01T00:00:00.000Z',
    updatedAt: overrides.updatedAt ?? overrides.createdAt ?? '2026-01-01T00:00:00.000Z',
  };
}

describe('note repository sorting', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('returns newest notes first for created-desc', async () => {
    const older = makeNote({ id: 'old', createdAt: '2026-01-01T00:00:00.000Z' });
    const newer = makeNote({ id: 'new', createdAt: '2026-01-02T00:00:00.000Z' });

    await saveNote(older);
    await saveNote(newer);

    const sorted = await listNotesForFile('file-1', 'created-desc');

    expect(sorted.map((note) => note.id)).toEqual(['new', 'old']);
  });

  it('sorts by page ascending and keeps newest first within same page', async () => {
    const pageOneNewer = makeNote({
      id: 'p1-new',
      pageNumber: 1,
      createdAt: '2026-01-03T00:00:00.000Z',
    });
    const pageOneOlder = makeNote({
      id: 'p1-old',
      pageNumber: 1,
      createdAt: '2026-01-02T00:00:00.000Z',
    });
    const pageTwo = makeNote({
      id: 'p2',
      pageNumber: 2,
      createdAt: '2026-01-04T00:00:00.000Z',
    });

    await saveNote(pageTwo);
    await saveNote(pageOneOlder);
    await saveNote(pageOneNewer);

    const sorted = await listNotesForFile('file-1', 'page-asc');

    expect(sorted.map((note) => note.id)).toEqual(['p1-new', 'p1-old', 'p2']);
  });
});
