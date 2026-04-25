'use client';

import { useCallback, useEffect, useState } from 'react';
import { getFileById } from '@/features/shared/db/file-repository';
import { getProgress } from '@/features/shared/db/progress-repository';
import type { FileRecord, ReadingProgress } from '@/features/shared/db/schema';
import { BookmarkList } from '@/features/bookmarks/components/bookmark-list';
import { formatFileDate } from '@/features/library/library-selectors';
import { FileActions } from './file-actions';

type FileDetailViewProps = {
  fileId: string;
};

type FileDetailState =
  | {
      status: 'loading';
      file: null;
      progress: null;
    }
  | {
      status: 'ready';
      file: FileRecord;
      progress: ReadingProgress | null;
    }
  | {
      status: 'missing';
      file: null;
      progress: null;
    }
  | {
      status: 'error';
      file: null;
      progress: null;
      message: string;
    };

async function readFileDetail(fileId: string): Promise<FileDetailState> {
  const [file, progress] = await Promise.all([
    getFileById(fileId),
    getProgress(fileId),
  ]);

  if (!file) {
    return { status: 'missing', file: null, progress: null };
  }

  return {
    status: 'ready',
    file,
    progress: progress ?? null,
  };
}

function formatBytes(sizeBytes: number): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 1,
    style: 'unit',
    unit: 'megabyte',
    unitDisplay: 'short',
  }).format(sizeBytes / 1_000_000);
}

function progressPercent(progress: ReadingProgress | null, pageCount: number): number {
  if (!progress || pageCount <= 0) {
    return 0;
  }

  const currentPage = Math.min(Math.max(progress.currentPage, 1), pageCount);

  return Math.round((currentPage / pageCount) * 100);
}

export function FileDetailView({ fileId }: FileDetailViewProps) {
  const [actionError, setActionError] = useState<string | null>(null);
  const [state, setState] = useState<FileDetailState>({
    status: 'loading',
    file: null,
    progress: null,
  });

  const refresh = useCallback(async () => {
    try {
      setState(await readFileDetail(fileId));
      setActionError(null);
    } catch {
      setState({
        status: 'error',
        file: null,
        progress: null,
        message: 'We could not load this file. Try again from the library.',
      });
    }
  }, [fileId]);

  useEffect(() => {
    let isActive = true;

    void readFileDetail(fileId)
      .then((nextState) => {
        if (isActive) {
          setState(nextState);
          setActionError(null);
        }
      })
      .catch(() => {
        if (isActive) {
          setState({
            status: 'error',
            file: null,
            progress: null,
            message: 'We could not load this file. Try again from the library.',
          });
        }
      });

    return () => {
      isActive = false;
    };
  }, [fileId]);

  if (state.status === 'loading') {
    return (
      <section className="w-full rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 shadow-sm">
        <p className="text-sm text-[hsl(var(--text-secondary))]">Loading file details...</p>
      </section>
    );
  }

  if (state.status === 'missing') {
    return (
      <section className="w-full rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 shadow-sm">
        <h1 className="text-3xl font-semibold tracking-[-0.04em] text-[hsl(var(--text-primary))]">
          File not found
        </h1>
        <p className="mt-3 text-[hsl(var(--text-secondary))]">
          This PDF is no longer in the local browser library.
        </p>
      </section>
    );
  }

  if (state.status === 'error') {
    return (
      <section
        className="w-full rounded-[2rem] border border-red-200 bg-red-50 p-6 text-red-950 shadow-sm"
        role="alert"
      >
        <h1 className="text-3xl font-semibold tracking-[-0.04em]">File detail unavailable</h1>
        <p className="mt-3 text-sm leading-6">{state.message}</p>
      </section>
    );
  }

  const { file, progress } = state;
  const currentPage = progress ? Math.min(Math.max(progress.currentPage, 1), file.pageCount) : 1;

  return (
    <section className="w-full rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 shadow-sm">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">
            File Detail
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-[hsl(var(--text-primary))]">
            {file.name}
          </h1>
          <p className="mt-2 text-sm text-[hsl(var(--text-secondary))]">
            {file.originalFileName}
          </p>
        </div>
        <FileActions
          fileId={file.id}
          fileName={file.name}
          onActionError={setActionError}
          onRenamed={refresh}
        />
      </div>

      {actionError ? (
        <p
          className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-950"
          role="alert"
        >
          {actionError}
        </p>
      ) : null}

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <dl className="rounded-[1.5rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-reader))] p-5">
          <dt className="text-sm font-semibold text-[hsl(var(--text-primary))]">Progress</dt>
          <dd className="mt-2 text-sm leading-6 text-[hsl(var(--text-secondary))]">
            Page {currentPage} of {file.pageCount}, {progressPercent(progress, file.pageCount)}%
            complete
          </dd>
        </dl>
        <dl className="rounded-[1.5rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-reader))] p-5">
          <dt className="text-sm font-semibold text-[hsl(var(--text-primary))]">Metadata</dt>
          <dd className="mt-2 text-sm leading-6 text-[hsl(var(--text-secondary))]">
            {file.pageCount} pages, {formatBytes(file.sizeBytes)}
            <br />
            Imported {formatFileDate(file.importedAt)}
            <br />
            {file.lastOpenedAt ? `Last opened ${formatFileDate(file.lastOpenedAt)}` : 'Never opened'}
          </dd>
        </dl>
      </div>

      <section aria-label="File bookmarks" className="mt-8">
        <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[hsl(var(--text-primary))]">
          Bookmarks
        </h2>
        <div className="mt-4">
          <BookmarkList fileId={file.id} scope="file" />
        </div>
      </section>
    </section>
  );
}
