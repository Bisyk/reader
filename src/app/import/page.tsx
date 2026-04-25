'use client';

import { ButtonLink } from '@/features/shared/components/button';
import { ImportDropzone } from '@/features/import/components/import-dropzone';
import { ImportQueue } from '@/features/import/components/import-queue';
import { useImportPdfs } from '@/features/import/hooks/use-import-pdfs';

export default function ImportPage() {
  const { firstStoredFileId, importFiles, isImporting, items } = useImportPdfs();

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6">
      <ImportDropzone disabled={isImporting} onFilesSelected={importFiles} />
      {firstStoredFileId ? (
        <div className="flex flex-wrap gap-3 rounded-[2rem] border border-[hsl(var(--border-soft))] bg-[hsl(var(--surface-panel))] p-5 shadow-sm">
          <ButtonLink href={`/reader/${firstStoredFileId}`}>Open reader</ButtonLink>
          <ButtonLink href="/" variant="secondary">
            Back to library
          </ButtonLink>
        </div>
      ) : null}
      <ImportQueue items={items} />
    </main>
  );
}
