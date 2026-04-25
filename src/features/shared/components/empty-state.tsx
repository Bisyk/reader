import type { ReactNode } from 'react';

type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] px-8 py-14 text-center shadow-sm">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">
        Local Library
      </p>
      <h1 className="text-4xl font-semibold tracking-[-0.04em] text-[hsl(var(--text-primary))] sm:text-5xl">
        {title}
      </h1>
      <p className="mt-5 max-w-xl text-base leading-7 text-[hsl(var(--text-secondary))]">
        {description}
      </p>
      {action ? <div className="mt-8">{action}</div> : null}
    </section>
  );
}
