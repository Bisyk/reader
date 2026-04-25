import Link from 'next/link';
import type { ImportQueueItem } from '../hooks/use-import-pdfs';
import type { ImportStatus } from '../types';

type ImportQueueProps = {
  items: ImportQueueItem[];
};

const STATUS_TEXT: Record<ImportStatus, string> = {
  queued: 'Queued',
  hashing: 'Hashing',
  'extracting-metadata': 'Reading metadata',
  stored: 'Imported',
  duplicate: 'Duplicate',
  failed: 'Failed',
};

export function ImportQueue({ items }: ImportQueueProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Import queue"
      className="rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-4 shadow-sm"
    >
      <h2 className="px-2 text-lg font-semibold tracking-[-0.02em] text-[hsl(var(--text-primary))]">
        Import queue
      </h2>
      <ul className="mt-4 divide-y divide-[hsl(var(--border-soft))]">
        {items.map((item) => (
          <li
            className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
            key={item.id}
          >
            <div className="min-w-0">
              <p className="truncate font-medium text-[hsl(var(--text-primary))]">{item.fileName}</p>
              <p className="mt-1 text-sm text-[hsl(var(--text-secondary))]">{item.message}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-[hsl(var(--surface-reader))] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[hsl(var(--text-secondary))]">
                {STATUS_TEXT[item.status]}
              </span>
              {item.status === 'duplicate' && item.existingFileId ? (
                <Link
                  className="text-sm font-semibold text-[hsl(var(--accent))] underline-offset-4 hover:underline"
                  href={`/reader/${item.existingFileId}`}
                >
                  Open existing file
                </Link>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
