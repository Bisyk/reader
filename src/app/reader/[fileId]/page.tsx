'use client';

import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';

const PdfReaderClient = dynamic(
  () => import('@/features/reader/components/pdf-reader-client').then((mod) => mod.PdfReaderClient),
  { ssr: false },
);

export default function ReaderPage() {
  const { fileId } = useParams<{ fileId: string }>();

  return <PdfReaderClient fileId={fileId} />;
}
