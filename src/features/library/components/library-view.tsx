'use client';

import { ButtonLink } from '@/features/shared/components/button';
import { ContinueReadingCard } from './continue-reading-card';
import { FileListItem } from './file-list-item';
import { useLibrary } from '../hooks/use-library';

export function LibraryView() {
  const { continueFile, error, files, isLoading, refresh, search, setSearch } = useLibrary();
  const showGlobalImportAction =
    !isLoading && (continueFile !== null || files.length > 0 || search.trim().length > 0);

  if (isLoading) {
    return (
      <section className="w-full rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 shadow-sm">
        <p className="text-sm text-[hsl(var(--text-secondary))]" role="status">
          Loading library...
        </p>
      </section>
    );
  }

  if (error) {
    return (
      <section
        className="w-full rounded-[2rem] border border-red-200 bg-red-50 p-6 text-red-950 shadow-sm"
        role="alert"
      >
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">
          Local library unavailable
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6">{error}</p>
        <button
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-red-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-red-800"
          onClick={() => {
            void refresh();
          }}
          type="button"
        >
          Try again
        </button>
      </section>
    );
  }

  return (
    <div className="grid w-full gap-6 lg:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.2fr)]">
      <div className="flex flex-col gap-4">
        {showGlobalImportAction ? (
          <div className="lg:hidden">
            <ButtonLink href="/import">Import a PDF</ButtonLink>
          </div>
        ) : null}
        <ContinueReadingCard file={continueFile} />
      </div>
      <section
        aria-label="Library files"
        className="rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel)/0.72)] p-5 shadow-sm"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">
              Library
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-[hsl(var(--text-primary))]">
              Local PDFs
            </h1>
          </div>
          {showGlobalImportAction ? (
            <div className="hidden lg:block">
              <ButtonLink href="/import" variant="secondary">
                Import a PDF
              </ButtonLink>
            </div>
          ) : null}
        </div>
        <label className="mt-5 block">
          <span className="text-sm font-medium text-[hsl(var(--text-secondary))]">
            Search library
          </span>
          <input
            className="mt-2 min-h-11 w-full rounded-full border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] px-4 text-sm text-[hsl(var(--text-primary))] outline-none transition-colors placeholder:text-[hsl(var(--text-muted))] focus:border-[hsl(var(--accent))]"
            onChange={(event) => setSearch(event.currentTarget.value)}
            placeholder="Search by title or filename"
            type="search"
            value={search}
          />
        </label>
        {files.length > 0 ? (
          <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {files.map((file) => (
              <FileListItem key={file.id} file={file} onDeleted={refresh} />
            ))}
          </ul>
        ) : (
          <div className="mt-5 rounded-[1.5rem] border border-dashed border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 text-sm leading-6 text-[hsl(var(--text-secondary))]">
            {search.trim()
              ? 'No PDFs match that search.'
              : 'Imported PDFs will appear here with progress, bookmarks, and quick actions.'}
          </div>
        )}
      </section>
    </div>
  );
}
