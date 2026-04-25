import { ButtonLink } from '@/features/shared/components/button';
import { formatFileDate, type LibraryFileSummary } from '../library-selectors';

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
      <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-[hsl(var(--text-primary))]">
        {file.name}
      </h2>
      <p className="mt-3 text-sm text-[hsl(var(--text-secondary))]">
        Page {file.currentPage} of {file.pageCount} &middot; {file.progressPercent}% complete
      </p>
      <p className="mt-2 text-sm text-[hsl(var(--text-muted))]">
        Last opened {formatFileDate(file.lastOpenedAt ?? file.importedAt)}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href={`/reader/${file.id}`}>Open reader</ButtonLink>
        <ButtonLink href={`/files/${file.id}`} variant="secondary">
          Details
        </ButtonLink>
      </div>
    </section>
  );
}
