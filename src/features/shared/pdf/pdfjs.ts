import * as pdfjsLib from 'pdfjs-dist';

let configured = false;

export function getPdfJs() {
  if (!configured) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.mjs',
      import.meta.url,
    ).toString();
    configured = true;
  }

  return pdfjsLib;
}
