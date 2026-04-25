import Link from 'next/link';
import type { ReactNode } from 'react';

const navigationItems = [
  { href: '/', label: 'Library' },
  { href: '/import', label: 'Import' },
  { href: '/bookmarks', label: 'Bookmarks' },
  { href: '/settings', label: 'Settings' },
];

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[hsl(var(--surface-app))]">
      <header className="border-b border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel)/0.88)]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-full text-lg font-semibold tracking-[-0.03em] text-[hsl(var(--text-primary))]"
          >
            PDF Reader
          </Link>
          <nav aria-label="Primary navigation">
            <ul className="flex flex-wrap gap-2">
              {navigationItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-[hsl(var(--text-secondary))] transition-colors hover:bg-[hsl(var(--surface-reader))] hover:text-[hsl(var(--text-primary))]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 px-5 py-10">
        {children}
      </main>
    </div>
  );
}
