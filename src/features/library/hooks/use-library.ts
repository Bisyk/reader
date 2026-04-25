'use client';

import { startTransition, useCallback, useEffect, useMemo, useState } from 'react';
import { listBookmarks } from '@/features/shared/db/bookmark-repository';
import { listFiles } from '@/features/shared/db/file-repository';
import { getProgress } from '@/features/shared/db/progress-repository';
import type { ReadingProgress } from '@/features/shared/db/schema';
import {
  buildLibrarySummaries,
  filterLibraryFiles,
  selectContinueFile,
  type LibraryFileSummary,
} from '../library-selectors';

export interface LibraryState {
  files: LibraryFileSummary[];
  continueFile: LibraryFileSummary | null;
  isLoading: boolean;
  search: string;
  setSearch(search: string): void;
  refresh(): Promise<void>;
}

async function readLibrarySummaries(): Promise<LibraryFileSummary[]> {
  const [files, bookmarks] = await Promise.all([listFiles(), listBookmarks()]);
  const progressRecords = await Promise.all(files.map(async (file) => getProgress(file.id)));

  return buildLibrarySummaries(
    files,
    progressRecords.filter((progress): progress is ReadingProgress => progress !== undefined),
    bookmarks,
  );
}

export function useLibrary(): LibraryState {
  const [allFiles, setAllFiles] = useState<LibraryFileSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearchState] = useState('');

  const refresh = useCallback(async () => {
    setAllFiles(await readLibrarySummaries());
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let isActive = true;

    void readLibrarySummaries().then((summaries) => {
      if (!isActive) {
        return;
      }

      setAllFiles(summaries);
      setIsLoading(false);
    });

    return () => {
      isActive = false;
    };
  }, []);

  const setSearch = useCallback((nextSearch: string) => {
    startTransition(() => {
      setSearchState(nextSearch);
    });
  }, []);

  const files = useMemo(() => filterLibraryFiles(allFiles, search), [allFiles, search]);
  const continueFile = useMemo(() => selectContinueFile(allFiles), [allFiles]);

  return {
    files,
    continueFile,
    isLoading,
    search,
    setSearch,
    refresh,
  };
}
