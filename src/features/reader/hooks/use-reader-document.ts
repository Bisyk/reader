"use client";

import { useEffect, useState } from "react";
import {
  getFileById,
  getPdfBlob,
  markFileOpened,
} from "@/features/shared/db/file-repository";
import { getProgress } from "@/features/shared/db/progress-repository";
import { getSettings } from "@/features/shared/db/settings-repository";
import type {
  AppSettings,
  FileRecord,
  ReadingProgress,
} from "@/features/shared/db/schema";
import { getPdfJs } from "@/features/shared/pdf/pdfjs";
import { PageViewport } from "pdfjs-dist/types/src/display/editor/annotation_editor_layer";

export type LoadedPdfPage = {
  getViewport(options: { scale: number }): PageViewport;
  getTextContent(): Promise<
    ReadableStream | import("pdfjs-dist/types/src/display/api").TextContent
  >;
  streamTextContent?(params?: {
    includeMarkedContent?: boolean;
    disableNormalization?: boolean;
  }): ReadableStream;
  render(options: {
    canvasContext: CanvasRenderingContext2D;
    transform?: number[];
    viewport: unknown;
  }): {
    cancel(): void;
    promise: Promise<unknown>;
  };
};

export type LoadedPdfDocument = {
  destroy(): Promise<void> | void;
  getPage(pageNumber: number): Promise<LoadedPdfPage>;
  numPages: number;
};

type PdfLoadingTask = {
  destroy(): Promise<void> | void;
  promise: Promise<unknown>;
};

type ReaderDocumentState =
  | {
      status: "loading";
    }
  | {
      status: "ready";
      file: FileRecord;
      pdf: LoadedPdfDocument;
      progress: ReadingProgress;
    }
  | {
      status: "missing";
    }
  | {
      status: "error";
      message: string;
    };

function clampPage(page: number, pageCount: number): number {
  return Math.min(Math.max(page, 1), Math.max(pageCount, 1));
}

function defaultProgress(
  fileId: string,
  settings: AppSettings,
): ReadingProgress {
  return {
    fileId,
    currentPage: 1,
    scrollOffset: null,
    scale: settings.defaultScale,
    viewMode: settings.defaultViewMode,
    updatedAt: new Date().toISOString(),
  };
}

export function useReaderDocument(fileId: string): ReaderDocumentState {
  const [state, setState] = useState<ReaderDocumentState>({
    status: "loading",
  });

  useEffect(() => {
    let isActive = true;
    let loadedPdf: LoadedPdfDocument | null = null;
    let loadingTask: PdfLoadingTask | null = null;

    async function loadDocument() {
      setState({ status: "loading" });

      try {
        const [file, savedProgress, settings] = await Promise.all([
          getFileById(fileId),
          getProgress(fileId),
          getSettings(),
        ]);

        if (!file) {
          if (isActive) {
            setState({ status: "missing" });
          }
          return;
        }

        const blob = await getPdfBlob(file.storageKey);

        if (!blob) {
          if (isActive) {
            setState({ status: "missing" });
          }
          return;
        }

        const data = new Uint8Array(await blob.arrayBuffer());
        const pdfjs = await getPdfJs();
        loadingTask = pdfjs.getDocument({ data }) as PdfLoadingTask;
        const pdf = (await loadingTask.promise) as LoadedPdfDocument;
        loadedPdf = pdf;
        loadingTask = null;

        const progress = savedProgress ?? defaultProgress(file.id, settings);
        const restoredProgress: ReadingProgress = {
          ...progress,
          currentPage: clampPage(progress.currentPage, file.pageCount),
        };

        await markFileOpened(file.id, new Date().toISOString());

        if (isActive) {
          setState({
            status: "ready",
            file,
            pdf,
            progress: restoredProgress,
          });
        } else {
          void pdf.destroy();
        }
      } catch {
        if (isActive) {
          setState({
            status: "error",
            message: "We could not load this PDF. Try again from the library.",
          });
        }
      }
    }

    void loadDocument();

    return () => {
      isActive = false;
      if (loadingTask) {
        void loadingTask.destroy();
      }
      if (loadedPdf) {
        void loadedPdf.destroy();
      }
    };
  }, [fileId]);

  return state;
}
