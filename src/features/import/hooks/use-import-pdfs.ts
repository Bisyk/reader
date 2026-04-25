'use client';

import { useCallback, useState } from 'react';
import { importPdfFiles } from '../import-service';
import type { ImportResult } from '../types';

export type ImportQueueItem = ImportResult & {
  id: string;
};

export function useImportPdfs() {
  const [items, setItems] = useState<ImportQueueItem[]>([]);
  const [isImporting, setIsImporting] = useState(false);

  const importFiles = useCallback(async (files: File[]) => {
    if (files.length === 0) {
      return;
    }

    const queuedItems = files.map((file) => ({
      id: crypto.randomUUID(),
      fileName: file.name,
      status: 'queued' as const,
      fileId: null,
      existingFileId: null,
      message: 'Waiting to import.',
    }));

    setItems((currentItems) => [...queuedItems, ...currentItems]);
    setIsImporting(true);

    try {
      const results = await importPdfFiles(files);
      setItems((currentItems) => [
        ...results.map((result, index) => ({
          ...result,
          id: queuedItems[index]?.id ?? crypto.randomUUID(),
        })),
        ...currentItems.filter((item) => !queuedItems.some((queuedItem) => queuedItem.id === item.id)),
      ]);
    } finally {
      setIsImporting(false);
    }
  }, []);

  const firstStoredFileId = items.find((item) => item.status === 'stored' && item.fileId)?.fileId ?? null;

  return {
    items,
    isImporting,
    importFiles,
    firstStoredFileId,
  };
}
