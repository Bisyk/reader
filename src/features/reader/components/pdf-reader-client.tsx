'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  deleteNote,
  getNoteById,
  listNotesForFile,
  saveNote,
} from '@/features/shared/db/note-repository';
import { getSettings, saveSettings } from '@/features/shared/db/settings-repository';
import type { Note, NoteAnchor, NoteSortOrder, ReaderScale, ViewMode } from '@/features/shared/db/schema';
import { Button } from '@/features/shared/components/button';
import { useReaderDocument } from '../hooks/use-reader-document';
import { useReaderProgress } from '../hooks/use-reader-progress';
import { PdfCanvasPage } from './pdf-canvas-page';
import { ReaderToolbar, type BookmarkActionState } from './reader-toolbar';

type PdfReaderClientProps = {
  fileId: string;
  initialPage?: number | null;
  initialNoteId?: string | null;
};

function clampPage(page: number, pageCount: number): number {
  return Math.min(Math.max(page, 1), Math.max(pageCount, 1));
}

type NoteDraft = {
  selectedText: string;
  anchor: NoteAnchor;
  pageNumber: number;
  panelPosition: {
    x: number;
    y: number;
  };
};

const NOTE_COLORS = ['#F59E0B', '#EF4444', '#6366F1', '#10B981', '#EC4899'] as const;

function firstLine(text: string): string {
  return text.split('\n').map((line) => line.trim()).find((line) => line.length > 0) ?? text.trim();
}

function noteSortLabel(sortOrder: NoteSortOrder): string {
  return sortOrder === 'created-desc' ? 'Newest first' : 'Page order';
}

export function PdfReaderClient({
  fileId,
  initialPage = null,
  initialNoteId = null,
}: PdfReaderClientProps) {
  const router = useRouter();
  const documentState = useReaderDocument(fileId);
  const [pageOverride, setPageOverride] = useState<{ fileId: string; value: number } | null>(null);
  const [scaleOverride, setScaleOverride] = useState<{ fileId: string; value: ReaderScale } | null>(
    null,
  );
  const [bookmarkMessage, setBookmarkMessage] = useState<string | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [notesSidebarOpen, setNotesSidebarOpen] = useState(false);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(initialNoteId);
  const [sortOrder, setSortOrder] = useState<NoteSortOrder>('created-desc');
  const [noteDraft, setNoteDraft] = useState<NoteDraft | null>(null);
  const [draftColor, setDraftColor] = useState<(typeof NOTE_COLORS)[number]>(NOTE_COLORS[0]);
  const notesSidebarRef = useRef<HTMLElement | null>(null);
  const closeSidebarTimeoutRef = useRef<number | null>(null);
  const [isSidebarClosing, setIsSidebarClosing] = useState(false);

  const isReady = documentState.status === 'ready';
  const pageCount = isReady ? documentState.file.pageCount : 1;
  const restoredPage =
    documentState.status === 'ready'
      ? clampPage(documentState.progress.currentPage, documentState.file.pageCount)
      : 1;
  const currentPage =
    pageOverride?.fileId === fileId
      ? clampPage(pageOverride.value, pageCount)
      : initialPage !== null
        ? clampPage(initialPage, pageCount)
        : restoredPage;
  const scale =
    scaleOverride?.fileId === fileId
      ? scaleOverride.value
      : documentState.status === 'ready'
        ? documentState.progress.scale
        : 'fit-width';
  const viewMode: ViewMode =
    documentState.status === 'ready' ? documentState.progress.viewMode : 'single-page';
  const goToPage = useCallback(
    (page: number) => {
      setBookmarkMessage(null);
      setProgressError(null);
      setPageOverride({ fileId, value: clampPage(page, pageCount) });
    },
    [fileId, pageCount],
  );
  const pageNotes = useMemo(
    () => notes.filter((note) => note.pageNumber === currentPage),
    [currentPage, notes],
  );

  const refreshNotes = useCallback(() => listNotesForFile(fileId, sortOrder), [fileId, sortOrder]);

  useEffect(() => {
    let isActive = true;
    void refreshNotes()
      .then((result) => {
        if (!isActive) {
          return;
        }
        setNotes(result);
        setNotesError(null);
      })
      .catch(() => {
        if (!isActive) {
          return;
        }
        setNotesError('Could not load notes for this book.');
      });

    return () => {
      isActive = false;
    };
  }, [refreshNotes]);

  useEffect(() => {
    let isActive = true;

    void getSettings()
      .then((settings) => {
        if (isActive) {
          setNotesSidebarOpen(settings.notesSidebarOpen);
        }
      })
      .catch(() => {
        // Keep default closed state if settings cannot be loaded.
      });

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (!initialNoteId) {
      return;
    }

    let isActive = true;
    void getNoteById(initialNoteId).then((note) => {
      if (!isActive) {
        return;
      }

      if (!note || note.fileId !== fileId) {
        toast.error('Note not found.');
        return;
      }

      setActiveNoteId(note.id);
      goToPage(note.pageNumber);
      setNotesSidebarOpen(true);
    });

    return () => {
      isActive = false;
    };
  }, [fileId, goToPage, initialNoteId]);

  useReaderProgress({
    currentPage,
    enabled: isReady,
    fileId,
    onSaveError: setProgressError,
    scale,
    scrollOffset: 0,
    viewMode,
  });

  const goToPreviousPage = useCallback(() => {
    goToPage(currentPage - 1);
  }, [currentPage, goToPage]);

  const goToNextPage = useCallback(() => {
    goToPage(currentPage + 1);
  }, [currentPage, goToPage]);

  const handleBookmark = useCallback((state: BookmarkActionState) => {
    setBookmarkMessage(`Bookmark action received for page ${state.currentPage}.`);
  }, []);

  const handleScaleChange = useCallback(
    (nextScale: ReaderScale) => {
      setProgressError(null);
      setScaleOverride({ fileId, value: nextScale });
    },
    [fileId],
  );

  const persistSidebarPreference = useCallback(async (nextOpen: boolean) => {
    setNotesSidebarOpen(nextOpen);

    try {
      const settings = await getSettings();
      await saveSettings({ ...settings, notesSidebarOpen: nextOpen, id: 'default' });
    } catch {
      toast.error('Could not remember sidebar preference.');
    }
  }, []);

  const handleToggleSidebar = useCallback(() => {
    void persistSidebarPreference(!notesSidebarOpen);
  }, [notesSidebarOpen, persistSidebarPreference]);

  const handleCloseSidebar = useCallback(() => {
    void persistSidebarPreference(false);
  }, [persistSidebarPreference]);

  useEffect(() => {
    return () => {
      if (closeSidebarTimeoutRef.current !== null) {
        window.clearTimeout(closeSidebarTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (notesSidebarOpen) {
      if (closeSidebarTimeoutRef.current !== null) {
        window.clearTimeout(closeSidebarTimeoutRef.current);
        closeSidebarTimeoutRef.current = null;
      }
      setIsSidebarClosing(false);
      return;
    }

    setIsSidebarClosing(true);
    closeSidebarTimeoutRef.current = window.setTimeout(() => {
      setIsSidebarClosing(false);
      closeSidebarTimeoutRef.current = null;
    }, 240);
  }, [notesSidebarOpen]);

  useEffect(() => {
    if (!notesSidebarOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!notesSidebarRef.current) {
        return;
      }

      if (!notesSidebarRef.current.contains(event.target as Node)) {
        void persistSidebarPreference(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [notesSidebarOpen, persistSidebarPreference]);
  const shouldRenderSidebar = notesSidebarOpen || isSidebarClosing;

  const handleCreateDraft = useCallback((draft: NoteDraft) => {
    setDraftColor(NOTE_COLORS[0]);
    setNoteDraft(draft);
  }, []);

  const handleSaveNote = useCallback(async () => {
    if (!noteDraft) {
      return;
    }

    const now = new Date().toISOString();
    const note: Note = {
      id: crypto.randomUUID(),
      fileId,
      pageNumber: noteDraft.pageNumber,
      title: null,
      selectedText: noteDraft.selectedText,
      comment: null,
      color: draftColor,
      anchor: noteDraft.anchor,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await saveNote(note);
      setNoteDraft(null);
      setActiveNoteId(note.id);
      setNotes(await refreshNotes());
      toast.success('Note saved.');
      router.replace(`/reader/${fileId}?page=${note.pageNumber}`, {
        scroll: false,
      });
    } catch {
      toast.error('Could not save note.');
    }
  }, [draftColor, fileId, noteDraft, refreshNotes, router]);

  const handleDeleteNote = useCallback(
    async (note: Note) => {
      try {
        await deleteNote(note.id);
        setNotes(await refreshNotes());
        if (activeNoteId === note.id) {
          setActiveNoteId(null);
        }

        toast.success('Note deleted.', {
          action: {
            label: 'Undo',
            onClick: () => {
              void saveNote(note).then(async () => {
                setNotes(await refreshNotes());
              });
            },
          },
        });
      } catch {
        toast.error('Could not delete note.');
      }
    },
    [activeNoteId, refreshNotes],
  );

  const handleOpenNote = useCallback(
    (note: Note) => {
      setActiveNoteId(note.id);
      goToPage(note.pageNumber);
      router.replace(`/reader/${fileId}?page=${note.pageNumber}&noteId=${note.id}`);
    },
    [fileId, goToPage, router],
  );

  const handleUpdateNoteColor = useCallback(
    async (note: Note, color: string) => {
      try {
        await saveNote({
          ...note,
          color,
          updatedAt: new Date().toISOString(),
        });
        setNotes(await refreshNotes());
      } catch {
        toast.error('Could not update note color.');
      }
    },
    [refreshNotes],
  );

  if (documentState.status === 'loading') {
    return (
      <section className="rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 shadow-sm">
        <p className="text-sm text-[hsl(var(--text-secondary))]" role="status">
          Loading reader...
        </p>
      </section>
    );
  }

  if (documentState.status === 'missing') {
    return (
      <section className="rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 shadow-sm">
        <h1 className="text-3xl font-semibold tracking-[-0.04em] text-[hsl(var(--text-primary))]">
          File not found
        </h1>
        <p className="mt-3 text-[hsl(var(--text-secondary))]">
          This PDF is no longer in the local browser library.
        </p>
      </section>
    );
  }

  if (documentState.status === 'error') {
    return (
      <section
        className="rounded-[2rem] border border-red-200 bg-red-50 p-6 text-red-950 shadow-sm"
        role="alert"
      >
        <h1 className="text-3xl font-semibold tracking-[-0.04em]">Reader unavailable</h1>
        <p className="mt-3 text-sm leading-6">{documentState.message}</p>
      </section>
    );
  }

  return (
    <section aria-label="PDF reader" className="grid gap-6">
      <ReaderToolbar
        currentPage={currentPage}
        fileId={documentState.file.id}
        fileTitle={documentState.file.name}
        onBookmark={handleBookmark}
        onNextPage={goToNextPage}
        onToggleNotesSidebar={() => void handleToggleSidebar()}
        onPageChange={goToPage}
        onPreviousPage={goToPreviousPage}
        onScaleChange={handleScaleChange}
        notesSidebarOpen={notesSidebarOpen}
        pageCount={pageCount}
        scale={scale}
        viewMode={viewMode}
      />

      {bookmarkMessage ? (
        <p
          className="rounded-2xl border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] px-4 py-3 text-sm text-[hsl(var(--text-secondary))]"
          role="status"
        >
          {bookmarkMessage}
        </p>
      ) : null}

      {progressError ? (
        <p
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-950"
          role="alert"
        >
          {progressError}
        </p>
      ) : null}

      <div className="relative">
        <div
          aria-label="PDF page viewport"
          className="overflow-auto rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-reader))] p-4"
          role="region"
        >
          <PdfCanvasPage
            notes={pageNotes}
            onCreateNoteDraft={handleCreateDraft}
            pageNumber={currentPage}
            pdf={documentState.pdf}
            scale={scale}
          />
        </div>
        {noteDraft ? (
          <aside
            className="absolute z-20 w-full max-w-76 -translate-x-1/2 -translate-y-full rounded-xl border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))]/95 p-2 shadow-lg backdrop-blur"
            style={{
              left: `${noteDraft.panelPosition.x * 100}%`,
              top: `${noteDraft.panelPosition.y * 100}%`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
              {NOTE_COLORS.map((color) => (
                <button
                  aria-label={`Select ${color} note color`}
                  className="h-5 w-5 rounded-full border border-black/10"
                  key={color}
                  onClick={() => setDraftColor(color)}
                  style={{
                    boxShadow: draftColor === color ? '0 0 0 2px hsl(var(--accent))' : undefined,
                    backgroundColor: color,
                  }}
                  type="button"
                />
              ))}
              </div>
              <div className="flex items-center gap-1.5">
                <Button className="h-8 px-2.5 text-xs" onClick={() => setNoteDraft(null)} variant="secondary">
                  Cancel
                </Button>
                <Button className="h-8 px-2.5 text-xs" onClick={() => void handleSaveNote()}>
                  Save
                </Button>
              </div>
            </div>
          </aside>
        ) : null}
      </div>
      {shouldRenderSidebar ? (
        <aside
          className={`fixed inset-y-0 right-0 z-40 w-[30%] min-w-[20rem] max-w-full overflow-hidden border-l border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))]/95 shadow-lg backdrop-blur transition-transform duration-200 ease-out ${
            notesSidebarOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
          }`}
          ref={notesSidebarRef}
        >
          <div className="flex items-center justify-between border-b border-[hsl(var(--border-soft))] px-4 py-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-[hsl(var(--text-secondary))]">
              Notes
            </h2>
            <div className="flex items-center gap-3">
              <button
                className="text-sm text-[hsl(var(--text-secondary))] underline decoration-dotted underline-offset-4"
                onClick={() =>
                  setSortOrder((current) => (current === 'created-desc' ? 'page-asc' : 'created-desc'))
                }
                type="button"
              >
                {noteSortLabel(sortOrder)}
              </button>
              <button
                aria-label="Close notes"
                className="rounded-lg border border-[hsl(var(--border-soft))] px-2 py-1 text-sm text-[hsl(var(--text-secondary))]"
                onClick={handleCloseSidebar}
                type="button"
              >
                Close
              </button>
            </div>
          </div>
          {notesError ? (
            <p className="px-4 py-3 text-sm text-red-900">{notesError}</p>
          ) : (
            <ul className="h-[calc(100vh-4.5rem)] overflow-auto p-2">
              {notes.map((note) => (
                <li key={note.id}>
                  <button
                    className={`mb-2 w-full rounded-xl border bg-[hsl(var(--surface-reader))] p-3 text-left transition-colors hover:bg-[hsl(var(--surface-panel))] ${
                      activeNoteId === note.id
                        ? 'border-[hsl(var(--accent))]'
                        : 'border-[hsl(var(--border-soft))]'
                    }`}
                    onClick={() => handleOpenNote(note)}
                    type="button"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: note.color }}
                      />
                      <span className="rounded-full border border-[hsl(var(--border-soft))] px-2 py-0.5 text-xs text-[hsl(var(--text-secondary))]">
                        p.{note.pageNumber}
                      </span>
                      <span className="text-xs text-[hsl(var(--text-muted))]">
                        {new Date(note.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-2 truncate text-sm font-semibold text-[hsl(var(--text-primary))]">
                      {note.title ?? firstLine(note.selectedText)}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-[hsl(var(--text-secondary))]">
                      {note.selectedText}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs text-[hsl(var(--accent))]">Open note</span>
                      <div className="flex items-center gap-2">
                        <input
                          aria-label="Update note color"
                          className="h-6 w-8 cursor-pointer rounded border border-[hsl(var(--border-soft))]"
                          onChange={(event) => {
                            void handleUpdateNoteColor(note, event.currentTarget.value);
                          }}
                          type="color"
                          value={note.color}
                        />
                        <button
                          className="text-xs text-red-700 underline decoration-dotted underline-offset-4"
                          onClick={(event) => {
                            event.stopPropagation();
                            void handleDeleteNote(note);
                          }}
                          type="button"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
              {notes.length === 0 ? (
                <li className="px-3 py-6 text-center text-sm text-[hsl(var(--text-secondary))]">
                  No notes yet. Select text to save your first note.
                </li>
              ) : null}
            </ul>
          )}
        </aside>
      ) : null}
    </section>
  );
}
