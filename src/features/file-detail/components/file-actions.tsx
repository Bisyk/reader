'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, ButtonLink } from '@/features/shared/components/button';
import { deleteFileCascade, renameFile } from '@/features/shared/db/file-repository';

type FileActionsProps = {
  fileId: string;
  fileName: string;
  onActionError(message: string): void;
  onRenamed(): Promise<void>;
};

export function FileActions({ fileId, fileName, onActionError, onRenamed }: FileActionsProps) {
  const router = useRouter();
  const [isWorking, setIsWorking] = useState(false);

  async function handleRename() {
    const nextName = window.prompt('Rename PDF', fileName)?.trim();

    if (!nextName || nextName === fileName) {
      return;
    }

    setIsWorking(true);
    try {
      await renameFile(fileId, nextName);
      await onRenamed();
    } catch {
      onActionError('We could not rename this PDF. Try again.');
    } finally {
      setIsWorking(false);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        `Delete "${fileName}"? This removes the PDF, progress, and bookmarks from this browser.`,
      )
    ) {
      return;
    }

    setIsWorking(true);
    try {
      await deleteFileCascade(fileId);
      router.push('/');
    } catch {
      onActionError('We could not delete this PDF. Try again.');
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      <ButtonLink href={`/reader/${fileId}`}>Open reader</ButtonLink>
      <Button disabled={isWorking} onClick={handleRename} variant="secondary">
        Rename
      </Button>
      <Button disabled={isWorking} onClick={handleDelete} variant="secondary">
        Delete
      </Button>
    </div>
  );
}
