export type ImportStatus =
  | 'queued'
  | 'hashing'
  | 'extracting-metadata'
  | 'stored'
  | 'duplicate'
  | 'failed';

export interface ImportResult {
  fileName: string;
  status: ImportStatus;
  fileId: string | null;
  existingFileId: string | null;
  message: string;
}
