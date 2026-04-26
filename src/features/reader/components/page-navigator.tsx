'use client';

import { FormEvent, KeyboardEvent, useRef } from 'react';

type PageNavigatorProps = {
  currentPage: number;
  onPageChange(page: number): void;
  pageCount: number;
};

function clampPage(page: number, pageCount: number): number {
  return Math.min(Math.max(page, 1), Math.max(pageCount, 1));
}

export function PageNavigator({ currentPage, onPageChange, pageCount }: PageNavigatorProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  function submitPage() {
    const input = inputRef.current;
    const parsedPage = Number.parseInt(input?.value ?? '', 10);
    const nextPage = clampPage(Number.isNaN(parsedPage) ? currentPage : parsedPage, pageCount);

    if (input) {
      input.value = String(nextPage);
    }
    onPageChange(nextPage);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitPage();
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      submitPage();
    }
  }

  return (
    <form className="flex flex-wrap items-center gap-2 text-sm" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor="reader-page-number">
        Page number
      </label>
      <input
        className="min-h-11 w-20 rounded-full border border-[hsl(var(--border-soft))] bg-white px-3 text-center font-semibold text-[hsl(var(--text-primary))]"
        defaultValue={currentPage}
        id="reader-page-number"
        inputMode="numeric"
        key={currentPage}
        max={pageCount}
        min={1}
        onKeyDown={handleInputKeyDown}
        ref={inputRef}
        type="number"
      />
      <span className="text-[hsl(var(--text-secondary))]">of {pageCount}</span>
      <button
        aria-label="Go to page"
        className="min-h-11 min-w-11 rounded-full border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] px-3 text-sm font-semibold text-[hsl(var(--text-primary))]"
        type="submit"
      >
        Go
      </button>
    </form>
  );
}
