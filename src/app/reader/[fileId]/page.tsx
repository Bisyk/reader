import { ReaderPageClient } from './reader-page-client';

type ReaderPageProps = {
  params: Promise<{ fileId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export function parseReaderInitialPage(page: string | string[] | undefined): number | null {
  if (typeof page !== 'string' || !/^\d+$/.test(page)) {
    return null;
  }

  const parsedPage = Number(page);

  return parsedPage > 0 ? parsedPage : null;
}

export default async function ReaderPage({ params, searchParams }: ReaderPageProps) {
  const [{ fileId }, query] = await Promise.all([params, searchParams]);

  return <ReaderPageClient fileId={fileId} initialPage={parseReaderInitialPage(query.page)} />;
}
