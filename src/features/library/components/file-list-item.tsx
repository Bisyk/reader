import { ButtonLink } from '@/features/shared/components/button';
import { formatFileDate, type LibraryFileSummary } from '../library-selectors';

type FileListItemProps = {
  file: LibraryFileSummary;
};

function pluralizeBookmarks(count: number): string {
  return `${count} ${count === 1 ? 'bookmark' : 'bookmarks'}`;
}

export function FileListItem({ file }: FileListItemProps) {
  return (
    <li
      aria-label={file.name}
      className="rounded-[1.5rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-5 shadow-sm"
    >
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold tracking-[-0.02em] text-[hsl(var(--text-primary))]">
            {file.name}
          </h3>
          <p className="mt-1 truncate text-sm text-[hsl(var(--text-secondary))]">
            {file.originalFileName}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={`/reader/${file.id}`}>Open reader</ButtonLink>
          <ButtonLink href={`/files/${file.id}`} variant="secondary">
            Details
          </ButtonLink>
        </div>
      </div>
      <div className="mt-5 grid gap-3 text-sm text-[hsl(var(--text-secondary))] sm:grid-cols-2">
        <p>
          <span className="font-semibold text-[hsl(var(--text-primary))]">
            {file.progressPercent}%
          </span>{' '}
          complete, page {file.currentPage} of {file.pageCount}
        </p>
        <p>{pluralizeBookmarks(file.bookmarkCount)}</p>
        <p>
          {file.lastOpenedAt
            ? `Last opened ${formatFileDate(file.lastOpenedAt)}`
            : 'Never opened'}
        </p>
        <p>Imported {formatFileDate(file.importedAt)}</p>
      </div>
    </li>
  );
}
