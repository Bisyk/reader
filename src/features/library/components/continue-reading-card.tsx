import { ButtonLink } from '@/features/shared/components/button';
import { formatFileDate, type LibraryFileSummary } from '../library-selectors';
import { PdfPreviewThumbnail } from './pdf-preview-thumbnail';

type ContinueReadingCardProps = {
  file: LibraryFileSummary | null;
};

export function ContinueReadingCard({ file }: ContinueReadingCardProps) {
  if (!file) {
    return (
      <section
        aria-label="Continue reading"
        className="rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 shadow-sm"
      >
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">
          Continue Reading
        </p>
        <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-[hsl(var(--text-primary))]">
          Your library is private.
        </h2>
        <p className="mt-4 text-base leading-7 text-[hsl(var(--text-secondary))]">
          PDFs stay in this browser. Import a local file to start reading without uploading it.
        </p>
        <div className="mt-6">
          <ButtonLink href="/import">Import a PDF</ButtonLink>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Continue reading"
      className="rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 shadow-sm"
    >
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">
        Continue Reading
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:items-start">
        <PdfPreviewThumbnail
          fileName={file.name}
          pageNumber={file.coverPageNumber}
          storageKey={file.storageKey}
        />
        <div className="min-w-0">
          <h2
            className="truncate text-3xl font-semibold tracking-[-0.04em] text-[hsl(var(--text-primary))]"
            title={file.name}
          >
            {file.name}
          </h2>
          <p className="mt-2 truncate text-sm text-[hsl(var(--text-secondary))]" title={file.originalFileName}>
            {file.originalFileName}
          </p>
          <p className="mt-2 text-sm text-[hsl(var(--text-secondary))]">
            Page {file.currentPage} of {file.pageCount}
          </p>
          <div
            aria-label="Reading progress"
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={file.progressPercent}
            className="mt-3 space-y-1.5"
            role="progressbar"
          >
            <div className="h-2 w-full overflow-hidden rounded-full bg-[hsl(var(--surface-reader))]">
              <div
                className="h-full rounded-full bg-[hsl(var(--accent))] transition-[width] duration-300"
                style={{ width: `${file.progressPercent}%` }}
              />
            </div>
            <p className="text-sm text-[hsl(var(--text-secondary))]">{file.progressPercent}% complete</p>
          </div>
          <p className="mt-3 text-sm text-[hsl(var(--text-muted))]">
            Last opened {formatFileDate(file.lastOpenedAt ?? file.importedAt)}
          </p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href={`/reader/${file.id}`}>Open reader</ButtonLink>
        <ButtonLink href={`/files/${file.id}`} variant="secondary">
          Details
        </ButtonLink>
      </div>
    </section>
  );
}
