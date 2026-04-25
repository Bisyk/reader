import { getPdfJs } from './pdfjs';

export type PdfMetadataResult =
  | { ok: true; pageCount: number; title: string | null }
  | { ok: false; reason: 'corrupt-or-encrypted' };

type PdfInfo = {
  Title?: unknown;
};

export async function extractPdfMetadata(file: Blob): Promise<PdfMetadataResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdfjs = await getPdfJs();
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
    const pdf = await loadingTask.promise.catch(async () => {
      await loadingTask.destroy();
      throw new Error('PDF loading failed');
    });

    try {
      const metadata = await pdf.getMetadata();
      const info = metadata.info as PdfInfo;

      return {
        ok: true,
        pageCount: pdf.numPages,
        title: typeof info.Title === 'string' && info.Title.length > 0 ? info.Title : null,
      };
    } finally {
      await pdf.destroy();
    }
  } catch {
    return { ok: false, reason: 'corrupt-or-encrypted' };
  }
}
