---
name: pdf-reader-spec
overview: A detailed product and implementation specification for a local-first PDF e-reader built with Next.js and Tailwind, covering file import, per-file reading progress, title-page bookmarks, and a very simple reader interface.
todos:
  - id: confirm-storage
    content: "Confirm local persistence strategy: IndexedDB-first, optional persistent storage request, no cloud sync in v1."
    status: pending
  - id: choose-pdf-renderer
    content: "Choose PDF rendering integration: direct PDF.js or a maintained React wrapper."
    status: pending
  - id: define-mvp
    content: Finalize MVP scope around import, library, reader progress, bookmarks, deletion, and responsive UI.
    status: pending
  - id: plan-implementation
    content: Convert the accepted specification into task-level implementation steps with tests.
    status: pending
isProject: false
---

# PDF E-Reader App Specification

## Product Goal
Build a local-first PDF e-reader web app that lets users import PDF files, read them in a clean interface, automatically save reading progress per file, create bookmarks for title pages or important pages, and return to those bookmarks later. The app should feel calm, fast, and obvious, with no account requirement and no server dependency for core use.

## Core Principles
- Local-first: imported files, progress, settings, and bookmarks live on the user's device by default.
- Privacy by design: PDFs are not uploaded unless a future explicit sync feature is added.
- Simple interface: the main actions are Import, Continue Reading, Bookmark, and Library.
- Resilient offline use: existing files and metadata remain usable without network access.
- Progressive disclosure: advanced actions like rename, delete, export data, or storage repair are available but not visually dominant.

## Target Users
- Readers managing academic papers, manuals, reports, ebooks, or scanned PDFs.
- Users who want a low-friction local reading tool without accounts, libraries, or cloud sync.
- Users who may read across short sessions and need reliable resume behavior.

## Feature Scope
### Must Have
- Import one or more local PDF files.
- Store imported PDF binaries locally in IndexedDB.
- Show a library of imported files.
- Open a PDF in a reader view.
- Save per-file progress automatically.
- Resume each file at its last read page and zoom mode.
- Create bookmarks on selected pages, especially title pages.
- View all bookmarks later from a dedicated bookmarks view and from each file detail.
- Jump from a bookmark back into the reader.
- Delete files and associated metadata.
- Work without authentication.

### Should Have
- Drag-and-drop import.
- Rename imported files without changing original file metadata.
- Detect duplicate files by content hash.
- Search/filter library by title or filename.
- Store bookmark notes or labels.
- Keyboard shortcuts for page navigation and bookmarking.
- Basic PWA install/offline shell support.

### Could Have Later
- Text selection highlights and annotations.
- Full-text search inside PDFs.
- Cloud sync as an opt-in extension.
- Collections/tags.
- Export/import app backup.
- OPFS storage backend for very large libraries.

### Explicit Non-Goals For Version 1
- User accounts.
- Cloud upload or sync.
- Social sharing.
- DRM-protected PDFs.
- Editing PDF contents.
- Complex library management workflows.

## Technical Stack
- Next.js App Router with TypeScript.
- Tailwind CSS for styling and design tokens.
- Client Components for all browser-only PDF, storage, and file APIs.
- PDF rendering through `pdfjs-dist` or a maintained React wrapper around PDF.js.
- IndexedDB for local persistence, preferably via a small typed wrapper such as Dexie.
- Web Crypto API for file hashing.
- Optional PWA support through a manifest and service worker strategy.

## Next.js Architecture
The app should treat PDF reading and storage as browser-only concerns. Next.js can still provide routing, static shell rendering, metadata, and component structure, but anything that touches `window`, `File`, `Blob`, IndexedDB, PDF.js workers, or browser storage must run in Client Components.

Recommended route structure:
- `/`: Library home and continue-reading entry point.
- `/import`: Import flow, drag-and-drop, duplicate handling.
- `/reader/[fileId]`: PDF reader view.
- `/files/[fileId]`: File detail, metadata, progress, bookmarks for that file.
- `/bookmarks`: Cross-file bookmark list.
- `/settings`: Storage usage, data export/import, theme, reading preferences.

Use server components for static layout and metadata where useful, but keep the app's meaningful state on the client. For a fully local app, static export should remain possible if the PDF worker and asset paths are configured correctly.

## Data Model
### FileRecord
- `id`: stable UUID generated on import.
- `sha256`: content hash for duplicate detection.
- `name`: display name, editable by user.
- `originalFileName`: original imported filename.
- `mimeType`: expected `application/pdf`.
- `sizeBytes`: original file size.
- `pageCount`: total pages after PDF metadata is parsed.
- `importedAt`: ISO timestamp.
- `lastOpenedAt`: ISO timestamp or null.
- `coverPageNumber`: usually 1, can be changed if needed.
- `storageKey`: key used to retrieve the stored Blob.

### ReadingProgress
- `fileId`: references `FileRecord.id`.
- `currentPage`: last visible or active page.
- `scrollOffset`: optional normalized offset for continuous mode.
- `scale`: explicit zoom value or named mode such as `fit-width`.
- `viewMode`: `single-page` or `continuous`.
- `updatedAt`: ISO timestamp.

### Bookmark
- `id`: stable UUID.
- `fileId`: references `FileRecord.id`.
- `pageNumber`: bookmarked page.
- `label`: user-visible label, defaulting to title or page label.
- `note`: optional short note.
- `kind`: `title-page` or `bookmark`.
- `createdAt`: ISO timestamp.
- `thumbnailStorageKey`: optional local thumbnail reference.

### AppSettings
- `theme`: `system`, `light`, or `dark`.
- `defaultViewMode`: `single-page` or `continuous`.
- `defaultScale`: `fit-width`, `fit-page`, or numeric.
- `autoBookmarkFirstPage`: boolean.
- `reducedMotion`: boolean or follows OS preference.

## Local Storage Strategy
Use IndexedDB as the primary persistence layer:
- Store PDF files as `Blob`s in a `files` object store.
- Store metadata, progress, bookmarks, and settings in separate object stores.
- Keep object stores versioned with explicit migrations.
- Never rely on `localStorage` for PDF data; it is too small and synchronous.
- Use `localStorage` only for tiny non-critical preferences if needed, but IndexedDB can cover all state.

For large PDFs, the app should warn when storage quota is low. If supported, request persistent storage using `navigator.storage.persist()` after the user imports files or opts into it in settings.

## Import Flow
1. User clicks `Import PDFs` or drops files onto the library.
2. App validates file type and extension.
3. App computes SHA-256 hash in the browser.
4. App checks for duplicates by hash.
5. App stores the PDF Blob in IndexedDB.
6. App extracts page count and basic metadata through PDF.js.
7. App creates a `FileRecord` and initial `ReadingProgress`.
8. If enabled, app creates a first-page `title-page` bookmark.
9. User lands on the library with the imported file highlighted, or directly opens the reader if only one file was imported.

Error handling:
- Invalid file: show a short inline message explaining that only PDFs are supported.
- Duplicate file: offer `Open existing file` and `Import another copy` only if duplicate copies are intentionally supported.
- Storage failure: explain that browser storage is full or blocked, and suggest deleting files or enabling persistent storage.
- Corrupt/encrypted PDF: keep the import failed and do not create a broken library item.

## Reader Experience
The reader should prioritize reading over controls.

Primary layout:
- Top bar with Back, file title, current page / total pages, and bookmark action.
- Main canvas/document area.
- Minimal bottom or side controls for previous page, next page, zoom, and page jump.
- Optional collapsible bookmark drawer.

Progress behavior:
- Save progress when the active page changes.
- Debounce writes to avoid excessive IndexedDB updates.
- Save immediately on tab visibility change, route change, and before unloading when possible.
- Restore page, scale, and view mode when reopening.

Bookmark behavior:
- Bookmark button creates a bookmark for the current page.
- If the current page is page 1, default kind should be `title-page`.
- User can label a bookmark, but labeling should be optional.
- Bookmarked pages should show a subtle active state in the reader.
- Re-clicking an existing bookmark button should allow remove or edit, not create duplicates.

Navigation behavior:
- Arrow keys move between pages in single-page mode.
- Space/PageDown and Shift+Space/PageUp can navigate if not focused in an input.
- URL may include `?page=12` for shareable local navigation, but it must not imply the file is available on another device.

## Library Experience
The library home should answer three questions quickly:
- What can I continue reading?
- What files do I have?
- How do I import another PDF?

Recommended sections:
- Empty state with import CTA and privacy reassurance.
- Continue Reading card for the most recently opened file.
- File list sorted by last opened, then imported date.
- Search/filter input once there are several files.

Each file item should show:
- Display name.
- Reading progress as page count or percentage.
- Last opened/imported date.
- Bookmark count.
- Primary action: `Continue` or `Open`.
- Secondary actions: Rename, Details, Delete.

## Bookmark Views
### Global Bookmarks Page
Shows bookmarks across every imported file, sorted by recently created or grouped by file. Each bookmark should show:
- Bookmark label.
- File name.
- Page number.
- Optional note.
- Created date.
- Action to open reader at that page.

### File Detail Bookmarks
Shows only bookmarks for one file. Useful for title pages, table of contents pages, chapters, or frequently referenced sections.

Empty state copy should teach the feature: `Bookmarks help you jump back to title pages, chapters, and important pages. Open a PDF and press Bookmark on any page.`

## UI Direction
The interface should be quiet, readable, and tactile. It should not feel like a document management dashboard. A good visual direction is an editorial reading desk: warm neutral surfaces, high-contrast text, careful spacing, and controls that recede while reading.

Tailwind should be used with explicit theme tokens:
- Surface colors for app background, panels, reader canvas, and overlays.
- Text colors for primary, secondary, muted, and disabled text.
- Accent color used sparingly for primary actions and active bookmark states.
- Fixed product UI type scale for controls and metadata.
- Comfortable touch targets, at least 44px for primary controls.

Responsive behavior:
- Desktop: library can use a two-column layout with Continue Reading beside the file list.
- Tablet: reader controls stay reachable but unobtrusive.
- Mobile: reader uses a single-column layout, large page controls, and collapsible menus.
- No critical action should disappear on small screens.

Accessibility requirements:
- Keyboard-accessible import, navigation, bookmark creation, and deletion.
- Visible focus states.
- Screen-reader labels for icon buttons.
- Proper headings for library, file detail, and bookmarks pages.
- Reduced-motion support.
- Sufficient contrast in light and dark themes.

## State Diagram
```mermaid
flowchart TD
  emptyLibrary["Empty Library"] --> importFlow["Import PDFs"]
  importFlow --> validateFiles["Validate Files"]
  validateFiles --> storeLocal["Store In IndexedDB"]
  storeLocal --> library["Library"]
  library --> reader["Reader"]
  reader --> saveProgress["Auto Save Progress"]
  reader --> createBookmark["Create Bookmark"]
  createBookmark --> bookmarkList["Bookmarks"]
  bookmarkList --> reader
  saveProgress --> library
```

## Component Architecture
Suggested components:
- `ImportDropzone`: handles file picker and drag/drop.
- `ImportQueue`: shows import progress, duplicates, and failures.
- `LibraryView`: coordinates library sections.
- `FileListItem`: compact file row/card.
- `ContinueReadingCard`: focused resume action.
- `PdfReader`: owns PDF rendering and reader state.
- `ReaderToolbar`: navigation, zoom, bookmark action.
- `PageNavigator`: current page input and previous/next controls.
- `BookmarkButton`: create/remove/edit current page bookmark.
- `BookmarkList`: reusable list for global and file-specific views.
- `StorageSettings`: quota, persistent storage, export/import data.

Suggested service modules:
- `db`: IndexedDB schema and migrations.
- `fileRepository`: CRUD for files and metadata.
- `progressRepository`: progress reads/writes.
- `bookmarkRepository`: bookmark reads/writes.
- `pdfMetadata`: page count and title extraction.
- `hashFile`: SHA-256 hashing.
- `storageQuota`: quota and persistence helpers.

## Acceptance Criteria
- A user can import a valid PDF and see it in the library after refresh.
- A user can open an imported PDF while offline.
- The app resumes a file at the last read page after closing and reopening the tab.
- Progress is tracked separately for each imported file.
- A user can bookmark the title page of a PDF.
- A user can view title-page bookmarks later and jump back to them.
- Deleting a file removes its Blob, progress, bookmarks, and thumbnails.
- Invalid or corrupt PDFs do not create unusable library records.
- The main reading flow is usable by keyboard.
- The UI remains functional on mobile and desktop.

## Testing Strategy
- Unit test repository functions for files, progress, bookmarks, duplicate detection, and deletion cascade.
- Unit test progress debounce behavior with fake timers.
- Component test import states, empty library, file list, bookmark list, and reader toolbar interactions.
- End-to-end test import, read, refresh, resume, bookmark, open bookmark, and delete flows.
- Manual test with large PDFs, scanned PDFs, password-protected PDFs, mobile viewport, offline mode, and low-storage conditions.

## Implementation Milestones
1. App shell, routes, Tailwind tokens, empty library UI.
2. IndexedDB schema and typed repositories.
3. PDF import flow with validation, hashing, metadata extraction, and duplicate detection.
4. Library view with persisted files and continue-reading state.
5. Reader view with PDF rendering and basic navigation.
6. Per-file progress persistence and restoration.
7. Bookmark creation, listing, and jump-to-page behavior.
8. Storage management, deletion cascade, and quota warnings.
9. Accessibility, responsive polish, and PWA shell.
10. Test coverage and release hardening.

## Risks And Mitigations
- Browser storage quota varies by browser: expose storage usage and handle quota failures clearly.
- PDF.js worker configuration can be fragile in bundled apps: isolate PDF setup and test production builds early.
- Large PDFs can hurt memory and rendering performance: render only visible pages, avoid unnecessary Blob copies, and debounce persistence.
- Local-first data can be lost if users clear browser data: add export/import backup once core flows are stable.
- Mobile PDF reading can feel cramped: prioritize fit-width mode, large controls, and a collapsible toolbar.

## Open Decisions
- Whether version 1 should use pure PDF.js or a React wrapper.
- Whether title-page bookmarks should be auto-created for every import or suggested after opening.
- Whether duplicate imports are blocked or allowed as separate library records.
- Whether the app should support static export from day one or assume a standard Next.js deployment.
- Whether backup/export is part of version 1 or a follow-up milestone.