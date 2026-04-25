import { describe, expect, it, vi } from 'vitest';

const pdfjsState = vi.hoisted(() => ({
  imported: false,
  workerSrc: '',
}));

vi.mock('pdfjs-dist', () => {
  pdfjsState.imported = true;

  return {
    GlobalWorkerOptions: {
      get workerSrc() {
        return pdfjsState.workerSrc;
      },
      set workerSrc(value: string) {
        pdfjsState.workerSrc = value;
      },
    },
    getDocument: vi.fn(),
  };
});

describe('getPdfJs', () => {
  it('defers loading PDF.js until the browser-only accessor is called', async () => {
    const { getPdfJs } = await import('./pdfjs');

    expect(pdfjsState.imported).toBe(false);

    const pdfjs = await getPdfJs();

    expect(pdfjsState.imported).toBe(true);
    expect(pdfjs.GlobalWorkerOptions.workerSrc).toContain('pdf.worker.mjs');
  });
});
