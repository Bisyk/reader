import { BookmarkList } from '@/features/bookmarks/components/bookmark-list';

export default function BookmarksPage() {
  return (
    <section className="mx-auto grid w-full max-w-4xl gap-5 rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-6 shadow-sm">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">
          Bookmarks
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-[hsl(var(--text-primary))]">
          Saved pages
        </h1>
      </div>
      <BookmarkList scope="global" />
    </section>
  );
}
