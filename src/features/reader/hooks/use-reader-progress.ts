'use client';

import { useEffect, useRef } from 'react';
import { upsertProgress } from '@/features/shared/db/progress-repository';
import type { ReaderScale, ViewMode } from '@/features/shared/db/schema';

type ReaderProgressInput = {
  currentPage: number;
  enabled?: boolean;
  fileId: string;
  scale: ReaderScale;
  scrollOffset: number | null;
  viewMode: ViewMode;
};

export function useReaderProgress({
  currentPage,
  enabled = true,
  fileId,
  scale,
  scrollOffset,
  viewMode,
}: ReaderProgressInput) {
  const pendingProgressRef = useRef<ReaderProgressInput | null>(null);
  const flushRef = useRef<() => void>(() => {});

  pendingProgressRef.current = {
    currentPage,
    enabled,
    fileId,
    scale,
    scrollOffset,
    viewMode,
  };

  flushRef.current = () => {
    const progress = pendingProgressRef.current;

    if (!progress?.enabled) {
      return;
    }

    void upsertProgress({
      fileId: progress.fileId,
      currentPage: progress.currentPage,
      scale: progress.scale,
      scrollOffset: progress.scrollOffset,
      viewMode: progress.viewMode,
      updatedAt: new Date().toISOString(),
    });
  };

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const timeout = window.setTimeout(() => {
      flushRef.current();
    }, 500);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [currentPage, enabled, fileId, scale, scrollOffset, viewMode]);

  useEffect(() => {
    function flushIfHidden() {
      if (document.visibilityState === 'hidden') {
        flushRef.current();
      }
    }

    function flushBeforeUnload() {
      flushRef.current();
    }

    document.addEventListener('visibilitychange', flushIfHidden);
    window.addEventListener('beforeunload', flushBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', flushIfHidden);
      window.removeEventListener('beforeunload', flushBeforeUnload);
      flushRef.current();
    };
  }, []);
}
