'use client';

import { useEffect, useMemo, useRef } from 'react';
import { upsertProgress } from '@/features/shared/db/progress-repository';
import type { ReaderScale, ReadingProgress, ViewMode } from '@/features/shared/db/schema';

type ReaderProgressInput = {
  currentPage: number;
  enabled?: boolean;
  fileId: string;
  onSaveError?: (message: string) => void;
  scale: ReaderScale;
  scrollOffset: number | null;
  viewMode: ViewMode;
};

const SAVE_ERROR_MESSAGE = 'We could not save your reading progress.';

export function useReaderProgress({
  currentPage,
  enabled = true,
  fileId,
  onSaveError,
  scale,
  scrollOffset,
  viewMode,
}: ReaderProgressInput) {
  const latestProgressRef = useRef<ReaderProgressInput | null>(null);
  const pendingSaveRef = useRef<ReadingProgress | null>(null);
  const isSavingRef = useRef(false);
  const onSaveErrorRef = useRef(onSaveError);

  const progressSnapshot = useMemo<ReaderProgressInput>(() => ({
    currentPage,
    enabled,
    fileId,
    onSaveError,
    scale,
    scrollOffset,
    viewMode,
  }), [currentPage, enabled, fileId, onSaveError, scale, scrollOffset, viewMode]);

  useEffect(() => {
    latestProgressRef.current = progressSnapshot;
    onSaveErrorRef.current = onSaveError;
  }, [onSaveError, progressSnapshot]);

  useEffect(() => {
    async function runSave(progress: ReadingProgress): Promise<void> {
      isSavingRef.current = true;

      try {
        await upsertProgress(progress);
      } catch {
        onSaveErrorRef.current?.(SAVE_ERROR_MESSAGE);
      } finally {
        isSavingRef.current = false;
        const pendingSave = pendingSaveRef.current;
        pendingSaveRef.current = null;

        if (pendingSave) {
          void runSave(pendingSave);
        }
      }
    }

    function enqueueSave() {
      const progress = latestProgressRef.current;

      if (!progress?.enabled) {
        return;
      }

      const nextProgress: ReadingProgress = {
        fileId: progress.fileId,
        currentPage: progress.currentPage,
        scale: progress.scale,
        scrollOffset: progress.scrollOffset,
        viewMode: progress.viewMode,
        updatedAt: new Date().toISOString(),
      };

      if (isSavingRef.current) {
        pendingSaveRef.current = nextProgress;
        return;
      }

      void runSave(nextProgress);
    }

    if (!enabled) {
      return;
    }

    const timeout = window.setTimeout(() => {
      enqueueSave();
    }, 500);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [enabled, progressSnapshot]);

  useEffect(() => {
    function runSave(progress: ReadingProgress): void {
      if (isSavingRef.current) {
        pendingSaveRef.current = progress;
        return;
      }

      isSavingRef.current = true;
      void upsertProgress(progress)
        .catch(() => {
          onSaveErrorRef.current?.(SAVE_ERROR_MESSAGE);
        })
        .finally(() => {
          isSavingRef.current = false;
          const pendingSave = pendingSaveRef.current;
          pendingSaveRef.current = null;

          if (pendingSave) {
            runSave(pendingSave);
          }
        });
    }

    function flush() {
      const progress = latestProgressRef.current;

      if (!progress?.enabled) {
        return;
      }

      runSave({
        fileId: progress.fileId,
        currentPage: progress.currentPage,
        scale: progress.scale,
        scrollOffset: progress.scrollOffset,
        viewMode: progress.viewMode,
        updatedAt: new Date().toISOString(),
      });
    }

    function flushIfHidden() {
      if (document.visibilityState === 'hidden') {
        flush();
      }
    }

    function flushBeforeUnload() {
      flush();
    }

    document.addEventListener('visibilitychange', flushIfHidden);
    window.addEventListener('beforeunload', flushBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', flushIfHidden);
      window.removeEventListener('beforeunload', flushBeforeUnload);
      flush();
    };
  }, []);
}
