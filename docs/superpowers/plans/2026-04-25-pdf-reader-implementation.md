# PDF Reader Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local-first PDF e-reader that imports local PDFs, stores them in IndexedDB, resumes reading progress per file, supports title-page bookmarks, and works without accounts or server storage.

**Architecture:** Use a feature-based Next.js App Router structure: routes are thin shells, while import, library, reader, bookmarks, and settings own their UI, hooks, and tests. Browser-only concerns live behind client components and typed infrastructure modules for IndexedDB, PDF.js, hashing, and storage quota.

**Tech Stack:** Next.js App Router, TypeScript, Tailwind CSS, Dexie, PDF.js via `pdfjs-dist`, Vitest, React Testing Library, Playwright, Web Crypto API, IndexedDB, Web Storage Manager API.

---

## Source Spec

Implementation follows `.cursor/plans/pdf-reader-spec_11afc473.plan.md`.

Resolved product decisions for version 1:
- Persistence is IndexedDB-first through Dexie. Request persistent storage from the browser only after a user imports PDFs or enables it from settings.
- Use direct `pdfjs-dist`, not a React PDF wrapper, for tighter worker, canvas, and memory control.
- Block duplicate imports by SHA-256 in v1 and offer an action to open the existing file.
- Auto-create a first-page `title-page` bookmark when `autoBookmarkFirstPage` is enabled. The default setting is `true`.
- Build as a standard Next.js app first. Keep PDF and storage code isolated so static export can be validated later without rewriting features.
- Backup export/import is outside the v1 build unless added as a separate plan. Settings still show storage usage and persistence controls.

## Feature-Based Project Structure

Create the app with `src/` and keep route files thin:

```text
reader/
  src/
    app/
      layout.tsx
      globals.css
      page.tsx
      import/page.tsx
      reader/[fileId]/page.tsx
      files/[fileId]/page.tsx
      bookmarks/page.tsx
      settings/page.tsx
      manifest.ts
    features/
      import/
        components/import-dropzone.tsx
        components/import-queue.tsx
        hooks/use-import-pdfs.ts
        import-service.ts
        import-service.test.ts
        types.ts
      library/
        components/library-view.tsx
        components/continue-reading-card.tsx
        components/file-list-item.tsx
        hooks/use-library.ts
        library-selectors.ts
        library-selectors.test.ts
      reader/
        components/pdf-reader-client.tsx
        components/pdf-canvas-page.tsx
        components/reader-toolbar.tsx
        components/page-navigator.tsx
        hooks/use-reader-document.ts
        hooks/use-reader-progress.ts
        hooks/use-reader-keyboard.ts
        reader-progress.test.ts
      bookmarks/
        components/bookmark-button.tsx
        components/bookmark-list.tsx
        bookmark-service.ts
        bookmark-service.test.ts
      file-detail/
        components/file-detail-view.tsx
        components/file-actions.tsx
      settings/
        components/settings-view.tsx
        components/storage-settings.tsx
        settings-service.ts
      shared/
        components/app-shell.tsx
        components/button.tsx
        components/dialog.tsx
        components/empty-state.tsx
        components/form-field.tsx
        db/db.ts
        db/schema.ts
        db/file-repository.ts
        db/progress-repository.ts
        db/bookmark-repository.ts
        db/settings-repository.ts
        pdf/pdfjs.ts
        pdf/pdf-metadata.ts
        storage/hash-file.ts
        storage/storage-quota.ts
        time/format-date.ts
        tests/db-test-utils.ts
        tests/file-factories.ts
  e2e/
    pdf-reader.spec.ts
    fixtures/tiny.pdf
```

Ownership rules:
- `src/app/**` imports feature components only. It does not import Dexie, PDF.js, or browser APIs directly.
- `src/features/shared/db/**` is the only Dexie schema and transaction layer.
- Feature services orchestrate repositories and browser APIs, but UI components call services through hooks.
- PDF.js is loaded only from client code. Heavy PDF components are dynamically imported with server rendering disabled.
- Avoid feature barrel files for app-critical components; import directly to keep bundle boundaries visible.

## Core Types

Create `src/features/shared/db/schema.ts` with these exact domain types in Task 2:

```ts
export type ThemePreference = 'system' | 'light' | 'dark';
export type ViewMode = 'single-page' | 'continuous';
export type ScaleMode = 'fit-width' | 'fit-page';
export type ReaderScale = ScaleMode | number;
export type BookmarkKind = 'title-page' | 'bookmark';

export interface FileRecord {
  id: string;
  sha256: string;
  name: string;
  originalFileName: string;
  mimeType: 'application/pdf';
  sizeBytes: number;
  pageCount: number;
  importedAt: string;
  lastOpenedAt: string | null;
  coverPageNumber: number;
  storageKey: string;
}

export interface StoredPdfBlob {
  storageKey: string;
  blob: Blob;
}

export interface ReadingProgress {
  fileId: string;
  currentPage: number;
  scrollOffset: number | null;
  scale: ReaderScale;
  viewMode: ViewMode;
  updatedAt: string;
}

export interface Bookmark {
  id: string;
  fileId: string;
  pageNumber: number;
  label: string;
  note: string | null;
  kind: BookmarkKind;
  createdAt: string;
  thumbnailStorageKey: string | null;
}

export interface AppSettings {
  id: 'default';
  theme: ThemePreference;
  defaultViewMode: ViewMode;
  defaultScale: ReaderScale;
  autoBookmarkFirstPage: boolean;
  reducedMotion: boolean;
}
```

## Task 1: Bootstrap Next.js, Tooling, And App Shell

**Files:**
- Create: `package.json`
- Create: `src/app/layout.tsx`
- Create: `src/app/globals.css`
- Create: `src/features/shared/components/app-shell.tsx`
- Create: `src/features/shared/components/button.tsx`
- Create: `src/features/shared/components/empty-state.tsx`
- Create: `vitest.config.ts`
- Create: `playwright.config.ts`

- [ ] **Step 1: Create the app**

Run:

```bash
pnpm dlx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-pnpm --yes
pnpm add dexie pdfjs-dist clsx
pnpm add -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom playwright
pnpm exec playwright install chromium
```

Expected: `src/app/page.tsx`, Tailwind, TypeScript, and ESLint files exist.

If `create-next-app` refuses to initialize the current directory because `.cursor/` or `docs/` already exists, run:

```bash
pnpm dlx create-next-app@latest /tmp/local-pdf-reader --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-pnpm --yes
cp -R /tmp/local-pdf-reader/. .
rm -rf /tmp/local-pdf-reader
pnpm install
```

- [ ] **Step 2: Configure Vitest**

Create `vitest.config.ts`:

```ts
import path from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/features/shared/tests/setup-tests.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

Create `src/features/shared/tests/setup-tests.ts`:

```ts
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 3: Add base scripts**

Modify `package.json` scripts:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "test": "vitest run",
    "test:watch": "vitest",
    "e2e": "playwright test"
  }
}
```

- [ ] **Step 4: Add Tailwind tokens and app shell**

Replace `src/app/globals.css` with warm reading-desk tokens:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --surface-app: 42 33% 96%;
  --surface-panel: 40 33% 99%;
  --surface-reader: 36 25% 92%;
  --text-primary: 25 25% 12%;
  --text-secondary: 26 12% 34%;
  --text-muted: 28 9% 48%;
  --accent: 28 84% 42%;
  --border-soft: 32 18% 82%;
}

html {
  color-scheme: light;
}

body {
  min-height: 100vh;
  background: hsl(var(--surface-app));
  color: hsl(var(--text-primary));
}

:focus-visible {
  outline: 3px solid hsl(var(--accent));
  outline-offset: 3px;
}
```

Create a simple shell with navigation to Library, Import, Bookmarks, and Settings. All buttons and links must have at least 44px touch target height.

- [ ] **Step 5: Verify**

Run:

```bash
pnpm lint
pnpm test
pnpm build
```

Expected: all commands pass.

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-lock.yaml src vitest.config.ts playwright.config.ts
git commit -m "chore: bootstrap pdf reader app"
```

## Task 2: IndexedDB Schema, Repositories, And Test Utilities

**Files:**
- Create: `src/features/shared/db/schema.ts`
- Create: `src/features/shared/db/db.ts`
- Create: `src/features/shared/db/file-repository.ts`
- Create: `src/features/shared/db/progress-repository.ts`
- Create: `src/features/shared/db/bookmark-repository.ts`
- Create: `src/features/shared/db/settings-repository.ts`
- Create: `src/features/shared/tests/db-test-utils.ts`
- Create: `src/features/shared/tests/file-factories.ts`
- Test: `src/features/shared/db/file-repository.test.ts`
- Test: `src/features/shared/db/progress-repository.test.ts`
- Test: `src/features/shared/db/bookmark-repository.test.ts`

- [ ] **Step 1: Write repository tests first**

Cover:
- saving a PDF blob and metadata then reading both after reopening Dexie;
- duplicate lookup by `sha256`;
- creating default reading progress;
- updating progress per file without changing another file;
- creating one bookmark per file/page/kind combination;
- deleting a file cascades to blob, progress, and bookmarks.

Use `fake-indexeddb` for Vitest:

```bash
pnpm add -D fake-indexeddb
```

Add to `setup-tests.ts`:

```ts
import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
pnpm test src/features/shared/db
```

Expected: FAIL because repositories do not exist.

- [ ] **Step 3: Implement Dexie schema**

Create `db.ts` using Dexie typed tables and versioned stores:

```ts
import Dexie, { type EntityTable } from 'dexie';
import type { AppSettings, Bookmark, FileRecord, ReadingProgress, StoredPdfBlob } from './schema';

export type ReaderDatabase = Dexie & {
  files: EntityTable<FileRecord, 'id'>;
  pdfBlobs: EntityTable<StoredPdfBlob, 'storageKey'>;
  progress: EntityTable<ReadingProgress, 'fileId'>;
  bookmarks: EntityTable<Bookmark, 'id'>;
  settings: EntityTable<AppSettings, 'id'>;
};

export const db = new Dexie('LocalPdfReader') as ReaderDatabase;

db.version(1).stores({
  files: 'id, sha256, lastOpenedAt, importedAt, name',
  pdfBlobs: 'storageKey',
  progress: 'fileId, updatedAt',
  bookmarks: 'id, fileId, [fileId+pageNumber], [fileId+pageNumber+kind], createdAt, kind',
  settings: 'id',
});
```

- [ ] **Step 4: Implement repositories**

Repository function names must be stable because later tasks call them:
- `saveImportedFile(record, blob, progress): Promise<void>`
- `getFileById(fileId): Promise<FileRecord | undefined>`
- `getPdfBlob(storageKey): Promise<Blob | undefined>`
- `findFileByHash(sha256): Promise<FileRecord | undefined>`
- `listFiles(): Promise<FileRecord[]>`
- `renameFile(fileId, name): Promise<void>`
- `markFileOpened(fileId, openedAt): Promise<void>`
- `deleteFileCascade(fileId): Promise<void>`
- `getProgress(fileId): Promise<ReadingProgress | undefined>`
- `upsertProgress(progress): Promise<void>`
- `listBookmarks(fileId?: string): Promise<Bookmark[]>`
- `findBookmarkForPage(fileId, pageNumber): Promise<Bookmark | undefined>`
- `upsertBookmark(bookmark): Promise<void>`
- `deleteBookmark(bookmarkId): Promise<void>`
- `getSettings(): Promise<AppSettings>`
- `saveSettings(settings): Promise<void>`

Use `db.transaction('rw', ...)` for import and delete cascade so metadata and blobs cannot diverge.

- [ ] **Step 5: Verify**

Run:

```bash
pnpm test src/features/shared/db
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/features/shared/db src/features/shared/tests package.json pnpm-lock.yaml
git commit -m "feat: add local persistence layer"
```

## Task 3: PDF Infrastructure, Hashing, And Metadata Extraction

**Files:**
- Create: `src/features/shared/pdf/pdfjs.ts`
- Create: `src/features/shared/pdf/pdf-metadata.ts`
- Create: `src/features/shared/storage/hash-file.ts`
- Test: `src/features/shared/storage/hash-file.test.ts`
- Test: `src/features/shared/pdf/pdf-metadata.test.ts`

- [ ] **Step 1: Write tests**

Hash tests:
- `hashFile()` returns the known SHA-256 for a small Blob.
- Two Blobs with identical bytes produce the same hash.

PDF metadata tests:
- `extractPdfMetadata()` returns `{ pageCount, title }`.
- A rejected PDF.js loading task becomes `{ ok: false, reason: 'corrupt-or-encrypted' }`.

- [ ] **Step 2: Run tests to verify failure**

```bash
pnpm test src/features/shared/storage src/features/shared/pdf
```

Expected: FAIL because modules do not exist.

- [ ] **Step 3: Implement hashing**

Create `hash-file.ts`:

```ts
export async function hashFile(file: Blob): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}
```

- [ ] **Step 4: Implement PDF.js setup**

Create `pdfjs.ts`:

```ts
import * as pdfjsLib from 'pdfjs-dist';

let configured = false;

export function getPdfJs() {
  if (!configured) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.mjs',
      import.meta.url,
    ).toString();
    configured = true;
  }

  return pdfjsLib;
}
```

Use `getDocument({ data: new Uint8Array(arrayBuffer) })` in metadata and reader code. This follows PDF.js guidance for binary PDF data and avoids object URLs for local blobs.

- [ ] **Step 5: Implement metadata extraction**

`extractPdfMetadata(file: Blob)` must return:

```ts
export type PdfMetadataResult =
  | { ok: true; pageCount: number; title: string | null }
  | { ok: false; reason: 'corrupt-or-encrypted' };
```

Read `pdf.numPages` and `metadata.info.Title` when present. Always call `pdf.destroy()` after extraction.

- [ ] **Step 6: Verify**

```bash
pnpm test src/features/shared/storage src/features/shared/pdf
pnpm build
```

Expected: tests pass and PDF.js worker configuration does not break production build.

- [ ] **Step 7: Commit**

```bash
git add src/features/shared/pdf src/features/shared/storage package.json pnpm-lock.yaml
git commit -m "feat: add pdf hashing and metadata utilities"
```

## Task 4: Import Feature

**Files:**
- Create: `src/features/import/types.ts`
- Create: `src/features/import/import-service.ts`
- Create: `src/features/import/hooks/use-import-pdfs.ts`
- Create: `src/features/import/components/import-dropzone.tsx`
- Create: `src/features/import/components/import-queue.tsx`
- Modify: `src/app/import/page.tsx`
- Test: `src/features/import/import-service.test.ts`
- Test: `src/features/import/components/import-dropzone.test.tsx`

- [ ] **Step 1: Write service tests**

Cover:
- non-PDF files produce `{ status: 'failed', reason: 'Only PDF files are supported.' }`;
- duplicate PDF returns `{ status: 'duplicate', existingFileId }`;
- corrupt PDF does not create `FileRecord`, `ReadingProgress`, or `Bookmark`;
- successful import creates file metadata, blob, initial progress, and first-page title bookmark.

- [ ] **Step 2: Run tests to verify failure**

```bash
pnpm test src/features/import
```

Expected: FAIL because import feature does not exist.

- [ ] **Step 3: Implement `importPdfFiles()`**

Define result types:

```ts
export type ImportStatus = 'queued' | 'hashing' | 'extracting-metadata' | 'stored' | 'duplicate' | 'failed';

export interface ImportResult {
  fileName: string;
  status: ImportStatus;
  fileId: string | null;
  existingFileId: string | null;
  message: string;
}
```

For each file:
- validate `file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')`;
- hash bytes with `hashFile()`;
- check `findFileByHash()`;
- extract metadata;
- generate `fileId` and `storageKey` with `crypto.randomUUID()`;
- store `FileRecord`, `Blob`, default `ReadingProgress`, and optional title bookmark in one repository call.

- [ ] **Step 4: Implement UI**

`ImportDropzone` must support:
- click-to-select through a hidden file input;
- drag enter/leave/drop;
- multiple files;
- keyboard activation with Enter and Space;
- accessible labels and inline error summaries.

`ImportQueue` must show one row per file with status text and an `Open existing file` link for duplicates.

- [ ] **Step 5: Wire route**

`src/app/import/page.tsx` renders the import feature and after one successful import provides an `Open reader` and `Back to library` action.

- [ ] **Step 6: Verify**

```bash
pnpm test src/features/import
pnpm lint
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/features/import src/app/import
git commit -m "feat: add pdf import flow"
```

## Task 5: Library Home And File Detail

**Files:**
- Create: `src/features/library/hooks/use-library.ts`
- Create: `src/features/library/library-selectors.ts`
- Create: `src/features/library/components/library-view.tsx`
- Create: `src/features/library/components/continue-reading-card.tsx`
- Create: `src/features/library/components/file-list-item.tsx`
- Create: `src/features/file-detail/components/file-detail-view.tsx`
- Create: `src/features/file-detail/components/file-actions.tsx`
- Modify: `src/app/page.tsx`
- Modify: `src/app/files/[fileId]/page.tsx`
- Test: `src/features/library/library-selectors.test.ts`
- Test: `src/features/library/components/library-view.test.tsx`

- [ ] **Step 1: Write tests**

Cover:
- empty library copy includes privacy reassurance and import CTA;
- files sort by `lastOpenedAt` descending, then `importedAt` descending;
- search filters by display name and original filename;
- continue-reading card selects the most recently opened file;
- file list shows progress percentage, last opened/imported date, bookmark count, and actions.

- [ ] **Step 2: Run tests to verify failure**

```bash
pnpm test src/features/library
```

Expected: FAIL because library feature does not exist.

- [ ] **Step 3: Implement selectors and hook**

`useLibrary()` loads files, progress, and bookmark counts from repositories on mount and exposes:

```ts
interface LibraryState {
  files: LibraryFileSummary[];
  continueFile: LibraryFileSummary | null;
  search: string;
  setSearch(search: string): void;
  refresh(): Promise<void>;
}
```

Use `startTransition` for search updates if the list grows large. Keep repository calls parallel with `Promise.all`.

- [ ] **Step 4: Implement library UI**

Use a quiet two-column desktop layout:
- left: Continue Reading or empty state;
- right: search and file list;
- mobile: one column with Import action visible at the top.

No critical action disappears below tablet width.

- [ ] **Step 5: Implement file detail**

File detail shows metadata, progress, file-specific bookmarks, Rename, Delete, and Open Reader. Delete uses `deleteFileCascade()` and returns to `/`.

- [ ] **Step 6: Verify**

```bash
pnpm test src/features/library
pnpm lint
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/features/library src/features/file-detail src/app/page.tsx src/app/files
git commit -m "feat: add library and file detail views"
```

## Task 6: Reader Rendering, Navigation, And Progress

**Files:**
- Create: `src/features/reader/components/pdf-reader-client.tsx`
- Create: `src/features/reader/components/pdf-canvas-page.tsx`
- Create: `src/features/reader/components/reader-toolbar.tsx`
- Create: `src/features/reader/components/page-navigator.tsx`
- Create: `src/features/reader/hooks/use-reader-document.ts`
- Create: `src/features/reader/hooks/use-reader-progress.ts`
- Create: `src/features/reader/hooks/use-reader-keyboard.ts`
- Modify: `src/app/reader/[fileId]/page.tsx`
- Test: `src/features/reader/reader-progress.test.ts`
- Test: `src/features/reader/components/reader-toolbar.test.tsx`

- [ ] **Step 1: Write tests**

Cover:
- progress restores page, scale, and view mode;
- progress saves when active page changes after debounce;
- progress flushes on `visibilitychange`;
- arrow keys navigate pages when focus is not inside an input;
- page input clamps between 1 and `pageCount`;
- bookmark button receives current page state.

- [ ] **Step 2: Run tests to verify failure**

```bash
pnpm test src/features/reader
```

Expected: FAIL because reader feature does not exist.

- [ ] **Step 3: Make route client-safe**

In `src/app/reader/[fileId]/page.tsx`, dynamically import the client reader with server rendering disabled:

```tsx
import dynamic from 'next/dynamic';

const PdfReaderClient = dynamic(
  () => import('@/features/reader/components/pdf-reader-client').then((mod) => mod.PdfReaderClient),
  { ssr: false },
);

export default function ReaderPage({ params }: { params: { fileId: string } }) {
  return <PdfReaderClient fileId={params.fileId} />;
}
```

- [ ] **Step 4: Implement document loading**

`useReaderDocument(fileId)` loads `FileRecord`, PDF Blob, and progress. It reads the Blob into a `Uint8Array`, calls `getPdfJs().getDocument({ data })`, stores the loaded document in state, and cleans up with `pdf.destroy()` on unmount.

- [ ] **Step 5: Implement canvas rendering**

`PdfCanvasPage` renders the active page into a canvas:
- use `devicePixelRatio` for sharp text;
- cancel in-flight render tasks when page or scale changes;
- render only the current page for v1 single-page mode;
- show a loading state while the page renders.

- [ ] **Step 6: Implement toolbar and keyboard navigation**

Toolbar contains Back, file title, current page / total pages, Bookmark, previous, next, zoom, and page jump. All icon-only controls need `aria-label`.

Keyboard behavior:
- ArrowRight and PageDown go next;
- ArrowLeft and PageUp go previous;
- Space goes next;
- Shift+Space goes previous;
- ignore shortcuts inside inputs, textareas, selects, and contenteditable elements.

- [ ] **Step 7: Implement progress save**

`useReaderProgress()` debounces writes by 500ms and flushes immediately on:
- `visibilitychange` when document becomes hidden;
- route unmount;
- `beforeunload` when available.

Persist `currentPage`, `scale`, `viewMode`, `scrollOffset`, and `updatedAt`.

- [ ] **Step 8: Verify**

```bash
pnpm test src/features/reader
pnpm build
```

Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/features/reader src/app/reader
git commit -m "feat: add pdf reader and progress"
```

## Task 7: Bookmarks

**Files:**
- Create: `src/features/bookmarks/bookmark-service.ts`
- Create: `src/features/bookmarks/components/bookmark-button.tsx`
- Create: `src/features/bookmarks/components/bookmark-list.tsx`
- Modify: `src/features/reader/components/reader-toolbar.tsx`
- Modify: `src/features/file-detail/components/file-detail-view.tsx`
- Modify: `src/app/bookmarks/page.tsx`
- Test: `src/features/bookmarks/bookmark-service.test.ts`
- Test: `src/features/bookmarks/components/bookmark-list.test.tsx`

- [ ] **Step 1: Write tests**

Cover:
- page 1 defaults to `title-page`;
- other pages default to `bookmark`;
- re-clicking a bookmarked page removes or edits the existing bookmark instead of creating a duplicate;
- global bookmark list sorts by `createdAt` descending and includes file name;
- opening a bookmark links to `/reader/[fileId]?page=[pageNumber]`.

- [ ] **Step 2: Run tests to verify failure**

```bash
pnpm test src/features/bookmarks
```

Expected: FAIL because bookmark feature does not exist.

- [ ] **Step 3: Implement bookmark service**

Expose:

```ts
export async function toggleBookmarkForPage(input: {
  fileId: string;
  pageNumber: number;
  existingBookmarkId: string | null;
  label?: string;
  note?: string;
}): Promise<{ bookmarked: boolean }>;
```

When creating a bookmark, default label is `Title page` for page 1 and `Page ${pageNumber}` for other pages. Store `note: null` when omitted.

- [ ] **Step 4: Implement reusable bookmark list**

`BookmarkList` accepts `scope: 'global' | 'file'` and renders empty-state copy from the spec:

```text
Bookmarks help you jump back to title pages, chapters, and important pages. Open a PDF and press Bookmark on any page.
```

- [ ] **Step 5: Wire reader and file detail**

Reader toolbar shows active bookmark state for the current page. File detail embeds `BookmarkList` scoped to the file.

- [ ] **Step 6: Verify**

```bash
pnpm test src/features/bookmarks src/features/reader src/features/library
pnpm lint
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/features/bookmarks src/features/reader src/features/file-detail src/app/bookmarks
git commit -m "feat: add bookmarks"
```

## Task 8: Settings, Storage Quota, Persistence, And Deletion Hardening

**Files:**
- Create: `src/features/shared/storage/storage-quota.ts`
- Create: `src/features/settings/settings-service.ts`
- Create: `src/features/settings/components/settings-view.tsx`
- Create: `src/features/settings/components/storage-settings.tsx`
- Modify: `src/app/settings/page.tsx`
- Test: `src/features/shared/storage/storage-quota.test.ts`
- Test: `src/features/settings/settings-service.test.ts`

- [ ] **Step 1: Write tests**

Cover:
- storage estimate returns used bytes and quota bytes when supported;
- unsupported storage APIs return a known unavailable state;
- persistent storage request returns `granted`, `denied`, or `unsupported`;
- settings defaults match the spec;
- updating settings persists across repository reload.

- [ ] **Step 2: Run tests to verify failure**

```bash
pnpm test src/features/settings src/features/shared/storage
```

Expected: FAIL for missing settings and quota modules.

- [ ] **Step 3: Implement storage helpers**

Expose:

```ts
export interface StorageEstimate {
  supported: boolean;
  usageBytes: number | null;
  quotaBytes: number | null;
  persisted: boolean | null;
}

export async function getStorageEstimate(): Promise<StorageEstimate>;
export async function requestPersistentStorage(): Promise<'granted' | 'denied' | 'unsupported'>;
```

Use `navigator.storage.estimate()`, `navigator.storage.persisted()`, and `navigator.storage.persist()` only when available.

- [ ] **Step 4: Implement settings UI**

Settings shows:
- storage used and quota;
- persistent storage status and request action;
- theme preference;
- default view mode;
- default scale;
- auto-bookmark first page toggle;
- reduced-motion preference.

- [ ] **Step 5: Harden deletion UX**

All delete actions show a confirmation dialog that names the file and explains that the PDF, progress, and bookmarks will be removed from this browser.

- [ ] **Step 6: Verify**

```bash
pnpm test src/features/settings src/features/shared/storage src/features/shared/db
pnpm lint
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/features/settings src/features/shared/storage src/app/settings src/features/file-detail src/features/library
git commit -m "feat: add storage settings"
```

## Task 9: PWA Shell, Accessibility, Responsive Polish, And E2E Coverage

**Files:**
- Create: `src/app/manifest.ts`
- Create: `public/icon.svg`
- Create: `public/sw.js`
- Create: `src/features/shared/pwa/service-worker-registration.tsx`
- Create: `e2e/pdf-reader.spec.ts`
- Create: `e2e/fixtures/tiny.pdf`
- Modify: `src/app/layout.tsx`
- Modify: `src/features/import/components/import-dropzone.tsx`
- Modify: `src/features/library/components/library-view.tsx`
- Modify: `src/features/library/components/file-list-item.tsx`
- Modify: `src/features/reader/components/pdf-reader-client.tsx`
- Modify: `src/features/reader/components/reader-toolbar.tsx`
- Modify: `src/features/bookmarks/components/bookmark-button.tsx`
- Modify: `src/features/bookmarks/components/bookmark-list.tsx`
- Modify: `src/features/settings/components/settings-view.tsx`

- [ ] **Step 1: Add E2E fixture**

Add a tiny valid two-page PDF fixture at `e2e/fixtures/tiny.pdf`. Generate it locally and commit it so Playwright can upload it. The two pages make page navigation, progress persistence, and bookmark jumps testable.

- [ ] **Step 2: Write E2E tests**

`e2e/pdf-reader.spec.ts` covers:
- import PDF, see it in library, refresh, still see it;
- open reader, navigate to page 2, refresh, resume on page 2;
- create title-page bookmark, open global bookmarks, jump back to reader;
- delete file, verify library is empty and bookmarks are gone;
- keyboard navigation works for primary reader controls.

- [ ] **Step 3: Run E2E to verify failure**

```bash
pnpm e2e
```

Expected: FAIL if route wiring, accessible names, or persistence selectors still need fixes. Fix those failures in the feature components listed for this task before continuing.

- [ ] **Step 4: Add manifest, icon, and service worker shell**

Create `src/app/manifest.ts`:

```ts
import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Local PDF Reader',
    short_name: 'PDF Reader',
    description: 'A local-first PDF reader for private reading progress and bookmarks.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f6f1e8',
    theme_color: '#b65a14',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
```

Create `public/icon.svg` with a simple warm-neutral document icon. Create `public/sw.js` with a cache-first app shell for `/`, `/import`, `/bookmarks`, `/settings`, `/manifest.webmanifest`, and `/icon.svg`. Do not cache imported PDF blobs in the service worker; PDFs remain in IndexedDB.

Create `service-worker-registration.tsx`:

```tsx
'use client';

import { useEffect } from 'react';

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // The app still works without the offline shell.
      });
    }
  }, []);

  return null;
}
```

Render `ServiceWorkerRegistration` from `src/app/layout.tsx` inside `<body>`.

- [ ] **Step 5: Accessibility pass**

Verify and fix:
- keyboard access for import, reader navigation, bookmark creation, deletion, and dialogs;
- visible focus states;
- screen-reader labels for icon buttons;
- proper heading order on Library, Import, Reader, File Detail, Bookmarks, and Settings;
- contrast for text, borders, and accent states;
- reduced motion respected by nonessential transitions.

- [ ] **Step 6: Responsive pass**

Verify at 390px, 768px, 1024px, and 1440px:
- desktop library uses two columns;
- mobile library and settings use one column;
- reader controls remain reachable on mobile;
- no critical action disappears on small screens;
- touch targets are at least 44px.

- [ ] **Step 7: Verify all quality gates**

Run:

```bash
pnpm lint
pnpm test
pnpm build
pnpm e2e
```

Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add src e2e package.json pnpm-lock.yaml playwright.config.ts
git commit -m "test: cover pdf reader workflows"
```

## Acceptance Criteria Mapping

- Import a valid PDF and see it after refresh: Tasks 2, 3, 4, 5, 9.
- Open an imported PDF while offline: Tasks 2, 6, 9.
- Resume last page after closing and reopening: Task 6.
- Track progress separately per file: Tasks 2 and 6.
- Bookmark title page: Tasks 4 and 7.
- View bookmarks later and jump back: Task 7.
- Delete file and associated metadata: Tasks 2, 5, 8.
- Reject invalid or corrupt PDFs without broken records: Tasks 3 and 4.
- Keyboard usable main reading flow: Tasks 6 and 9.
- Functional mobile and desktop UI: Tasks 1, 5, 6, 8, 9.

## Manual Test Matrix

Run these after automated tests pass:
- Import a normal text PDF, a scanned PDF, and a large PDF over 50 MB.
- Import a password-protected PDF and confirm no library item is created.
- Try importing the same PDF twice and confirm the duplicate path opens the existing item.
- Turn Wi-Fi off after import, refresh, and open the reader.
- Clear one file through Delete and confirm its bookmarks disappear from `/bookmarks`.
- Test reader controls using only keyboard.
- Test mobile viewport at 390px wide in Chromium.
- Use browser devtools to emulate reduced motion and confirm nonessential transitions stop.
- Fill browser storage close to quota if practical and confirm storage failure copy is understandable.

## Implementation Notes

- Keep Dexie record shapes serializable and stable. Do not store PDF.js document instances or rendered canvases in IndexedDB.
- Avoid `localStorage` for app data. IndexedDB owns files, metadata, progress, bookmarks, and settings.
- Call browser APIs only from client components, hooks, or modules reached by client components.
- Destroy PDF.js documents and cancel render tasks during cleanup to reduce memory pressure.
- Use repository transactions for import and deletion. Partial imports must not leave orphaned blobs.
- Debounce frequent progress writes, but flush when the page is hidden or the reader unmounts.
- Keep labels and errors short and specific. Users should understand that files stay local in this browser.
