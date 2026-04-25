let configured = false;
let pdfJsPromise: Promise<typeof import('pdfjs-dist')> | null = null;

export async function getPdfJs() {
  pdfJsPromise ??= import('pdfjs-dist');
  const pdfjsLib = await pdfJsPromise;

  if (!configured) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.mjs',
      import.meta.url,
    ).toString();
    configured = true;
  }

  return pdfjsLib;
}
