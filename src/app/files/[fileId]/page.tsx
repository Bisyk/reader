import { FileDetailView } from '@/features/file-detail/components/file-detail-view';

export default async function FileDetailPage({
  params,
}: {
  params: Promise<{ fileId: string }>;
}) {
  const { fileId } = await params;

  return <FileDetailView fileId={fileId} />;
}
