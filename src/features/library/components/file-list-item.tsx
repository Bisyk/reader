'use client';

import { useState } from 'react';
import { Button, ButtonLink } from '@/features/shared/components/button';
import { deleteFileCascade } from '@/features/shared/db/file-repository';
import { formatFileDate, type LibraryFileSummary } from '../library-selectors';
import { PdfPreviewThumbnail } from './pdf-preview-thumbnail';

type FileListItemProps = {
  file: LibraryFileSummary;
  onDeleted(): Promise<void>;
};

function pluralizeBookmarks(count: number): string {
  return `${count} ${count === 1 ? 'bookmark' : 'bookmarks'}`;
}

export function FileListItem({ file, onDeleted }: FileListItemProps) {
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleDelete() {
    if (
      !window.confirm(
        `Delete "${file.name}"? This removes the PDF, progress, and bookmarks from this browser.`,
      )
    ) {
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteFileCascade(file.id);
      await onDeleted();
    } catch {
      setDeleteError('We could not delete this PDF. Try again.');
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <li
      aria-label={file.name}
      className="rounded-[1.5rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-4 shadow-sm"
    >
      <div className="space-y-4">
        <PdfPreviewThumbnail
          fileName={file.name}
          pageNumber={file.coverPageNumber}
          storageKey={file.storageKey}
        />
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold tracking-[-0.02em] text-[hsl(var(--text-primary))]">
            {file.name}
          </h3>
          <p className="mt-1 truncate text-xs text-[hsl(var(--text-secondary))]">{file.originalFileName}</p>
        </div>
        <div
          aria-label="Reading progress"
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={file.progressPercent}
          className="space-y-2"
          role="progressbar"
        >
          <div className="h-2 w-full overflow-hidden rounded-full bg-[hsl(var(--surface-reader))]">
            <div
              className="h-full rounded-full bg-[hsl(var(--accent))] transition-[width] duration-300"
              style={{ width: `${file.progressPercent}%` }}
            />
          </div>
          <p className="text-sm text-[hsl(var(--text-secondary))]">
            <span className="font-semibold text-[hsl(var(--text-primary))]">{file.progressPercent}%</span> complete,
            page {file.currentPage} of {file.pageCount}
          </p>
        </div>
        <div className="grid gap-2 text-xs text-[hsl(var(--text-secondary))] sm:grid-cols-2">
          <p>{pluralizeBookmarks(file.bookmarkCount)}</p>
          <p>
            {file.lastOpenedAt ? `Last opened ${formatFileDate(file.lastOpenedAt)}` : 'Never opened'}
          </p>
          <p className="sm:col-span-2">Imported {formatFileDate(file.importedAt)}</p>
        </div>
        <div className="flex flex-wrap gap-2 pt-1" aria-label={`Actions for ${file.name}`}>
          <ButtonLink href={`/reader/${file.id}`}>Open reader</ButtonLink>
          <ButtonLink href={`/files/${file.id}`} variant="secondary">
            Details
          </ButtonLink>
          <Button
            aria-label={`Delete ${file.name}`}
            disabled={isDeleting}
            onClick={handleDelete}
            variant="secondary"
          >
            Delete
          </Button>
        </div>
      </div>
      {deleteError ? (
        <p
          className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-950"
          role="alert"
        >
          {deleteError}
        </p>
      ) : null}
    </li>
  );
}
