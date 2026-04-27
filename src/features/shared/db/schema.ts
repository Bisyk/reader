export type ThemePreference = 'system' | 'light' | 'dark';
export type ViewMode = 'single-page' | 'continuous';
export type ScaleMode = 'fit-width' | 'fit-page';
export type ReaderScale = ScaleMode | number;
export type BookmarkKind = 'title-page' | 'bookmark';
export type NoteSortOrder = 'created-desc' | 'page-asc';

export interface NoteAnchorRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface NoteAnchor {
  quote: string;
  prefix: string;
  suffix: string;
  rects: NoteAnchorRect[];
}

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

export interface Note {
  id: string;
  fileId: string;
  pageNumber: number;
  title: string | null;
  selectedText: string;
  comment: string | null;
  color: string;
  anchor: NoteAnchor;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  id: 'default';
  theme: ThemePreference;
  defaultViewMode: ViewMode;
  defaultScale: ReaderScale;
  autoBookmarkFirstPage: boolean;
  reducedMotion: boolean;
  notesSidebarOpen: boolean;
}
