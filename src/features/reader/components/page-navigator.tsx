'use client';

import { FormEvent, KeyboardEvent, useEffect, useState } from 'react';

type PageNavigatorProps = {
  currentPage: number;
  onPageChange(page: number): void;
  pageCount: number;
};

function clampPage(page: number, pageCount: number): number {
  return Math.min(Math.max(page, 1), Math.max(pageCount, 1));
}

export function PageNavigator({ currentPage, onPageChange, pageCount }: PageNavigatorProps) {
  const [pageValue, setPageValue] = useState(String(currentPage));

  useEffect(() => {
    setPageValue(String(currentPage));
  }, [currentPage]);

  function submitPage() {
    const parsedPage = Number.parseInt(pageValue, 10);
    const nextPage = clampPage(Number.isNaN(parsedPage) ? currentPage : parsedPage, pageCount);

    setPageValue(String(nextPage));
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
    <form className="flex items-center gap-2 text-sm" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor="reader-page-number">
        Page number
      </label>
      <input
        className="h-10 w-20 rounded-full border border-[hsl(var(--border-soft))] bg-white px-3 text-center font-semibold text-[hsl(var(--text-primary))]"
        id="reader-page-number"
        inputMode="numeric"
        max={pageCount}
        min={1}
        onChange={(event) => setPageValue(event.target.value)}
        onKeyDown={handleInputKeyDown}
        type="number"
        value={pageValue}
      />
      <span className="text-[hsl(var(--text-secondary))]">of {pageCount}</span>
      <button
        aria-label="Go to page"
        className="h-10 rounded-full border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] px-3 text-sm font-semibold text-[hsl(var(--text-primary))]"
        type="submit"
      >
        Go
      </button>
    </form>
  );
}
