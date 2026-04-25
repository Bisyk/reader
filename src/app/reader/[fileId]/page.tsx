import { ButtonLink } from '@/features/shared/components/button';

export default async function ReaderPlaceholderPage({
  params,
}: {
  params: Promise<{ fileId: string }>;
}) {
  const { fileId } = await params;

  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] px-8 py-14 text-center shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">
        Reader
      </p>
      <h1 className="mt-4 text-4xl font-semibold tracking-[-0.04em] text-[hsl(var(--text-primary))] sm:text-5xl">
        Reader is coming next.
      </h1>
      <p className="mt-5 max-w-xl text-base leading-7 text-[hsl(var(--text-secondary))]">
        This temporary route keeps library actions usable until the PDF reader is implemented.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/" variant="secondary">
          Back to library
        </ButtonLink>
        <ButtonLink href={`/files/${fileId}`}>File details</ButtonLink>
      </div>
    </section>
  );
}
