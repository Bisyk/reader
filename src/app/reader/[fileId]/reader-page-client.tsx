'use client';

import dynamic from 'next/dynamic';

const PdfReaderClient = dynamic(
  () => import('@/features/reader/components/pdf-reader-client').then((mod) => mod.PdfReaderClient),
  { ssr: false },
);

type ReaderPageClientProps = {
  fileId: string;
  initialPage: number | null;
  initialNoteId: string | null;
};

export function ReaderPageClient({ fileId, initialNoteId, initialPage }: ReaderPageClientProps) {
  return <PdfReaderClient fileId={fileId} initialNoteId={initialNoteId} initialPage={initialPage} />;
}
