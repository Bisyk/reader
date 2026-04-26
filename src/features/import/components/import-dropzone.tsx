'use client';

import { useCallback, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import { clsx } from 'clsx';

type ImportDropzoneProps = {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
};

function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

export function ImportDropzone({ onFilesSelected, disabled = false }: ImportDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const openFilePicker = useCallback(() => {
    if (!disabled) {
      inputRef.current?.click();
    }
  }, [disabled]);

  const selectFiles = useCallback(
    (fileList: FileList | File[]) => {
      if (disabled) {
        return;
      }

      const files = Array.from(fileList);
      const rejectedFiles = files.filter((file) => !isPdfFile(file));
      const pdfFiles = files.filter(isPdfFile);

      setErrors(
        rejectedFiles.map((file) => `${file.name} is not a PDF. Only PDF files are supported.`),
      );

      if (pdfFiles.length > 0) {
        onFilesSelected(pdfFiles);
      }
    },
    [disabled, onFilesSelected],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openFilePicker();
      }
    },
    [openFilePicker],
  );

  const handleDragEnter = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (disabled) {
      return;
    }

    setIsDragging(true);
  }, [disabled]);

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  }, []);

  const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragging(false);
      if (disabled) {
        return;
      }

      selectFiles(event.dataTransfer.files);
    },
    [disabled, selectFiles],
  );

  return (
    <section className="space-y-4">
      <div
        aria-describedby={errors.length > 0 ? 'import-dropzone-errors' : undefined}
        aria-label="Import PDF files"
        aria-busy={disabled}
        aria-disabled={disabled}
        className={clsx(
          'flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-[2rem] border border-dashed px-8 py-12 text-center transition-colors',
          isDragging
            ? 'border-[hsl(var(--accent))] bg-[hsl(var(--surface-reader))]'
            : 'border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))]',
          disabled && 'cursor-not-allowed opacity-60',
        )}
        onClick={openFilePicker}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={disabled ? -1 : 0}
      >
        <input
          ref={inputRef}
          accept="application/pdf,.pdf"
          aria-label="Choose PDF files"
          className="sr-only"
          disabled={disabled}
          multiple
          onClick={(event) => {
            event.stopPropagation();
          }}
          onChange={(event) => {
            selectFiles(event.currentTarget.files ?? []);
            event.currentTarget.value = '';
          }}
          type="file"
        />
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">
          Import
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-0.04em] text-[hsl(var(--text-primary))] sm:text-5xl">
          {isDragging ? 'Drop PDFs to import' : 'Drag PDFs here'}
        </h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-[hsl(var(--text-secondary))]">
          Add one or more local PDFs. Files stay in this browser library.
        </p>
        <span className="mt-8 inline-flex min-h-11 items-center justify-center rounded-full bg-[hsl(var(--accent))] px-5 text-sm font-semibold text-white">
          Choose PDF files
        </span>
      </div>
      {errors.length > 0 ? (
        <div
          className="rounded-3xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-900"
          id="import-dropzone-errors"
          role="alert"
        >
          <p className="font-semibold">Some files were not imported.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
