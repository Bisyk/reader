import { beforeEach, describe, expect, it, vi } from 'vitest';

const getDocument = vi.hoisted(() => vi.fn());

vi.mock('./pdfjs', () => ({
  getPdfJs: () => ({
    getDocument,
  }),
}));

import { extractPdfMetadata } from './pdf-metadata';

describe('extractPdfMetadata', () => {
  beforeEach(() => {
    getDocument.mockReset();
  });

  it('returns page count and title from PDF.js metadata', async () => {
    const destroy = vi.fn().mockResolvedValue(undefined);
    const getMetadata = vi.fn().mockResolvedValue({
      info: {
        Title: 'Reader Test PDF',
      },
    });
    const file = new Blob(['pdf bytes']);

    getDocument.mockReturnValue({
      promise: Promise.resolve({
        numPages: 12,
        getMetadata,
        destroy,
      }),
    });

    await expect(extractPdfMetadata(file)).resolves.toEqual({
      ok: true,
      pageCount: 12,
      title: 'Reader Test PDF',
    });

    expect(getDocument).toHaveBeenCalledWith({
      data: new Uint8Array(await file.arrayBuffer()),
    });
    expect(getMetadata).toHaveBeenCalledOnce();
    expect(destroy).toHaveBeenCalledOnce();
    expect(getMetadata.mock.invocationCallOrder[0]).toBeLessThan(
      destroy.mock.invocationCallOrder[0],
    );
  });

  it("maps rejected PDF.js loading to a corrupt-or-encrypted result", async () => {
    getDocument.mockReturnValue({
      promise: Promise.reject(new Error('Unable to load PDF')),
    });

    await expect(extractPdfMetadata(new Blob(['not a pdf']))).resolves.toEqual({
      ok: false,
      reason: 'corrupt-or-encrypted',
    });
  });

  it('destroys the PDF.js loading task when loading rejects', async () => {
    const destroy = vi.fn().mockResolvedValue(undefined);

    getDocument.mockReturnValue({
      promise: Promise.reject(new Error('Unable to load PDF')),
      destroy,
    });

    await expect(extractPdfMetadata(new Blob(['not a pdf']))).resolves.toEqual({
      ok: false,
      reason: 'corrupt-or-encrypted',
    });
    expect(destroy).toHaveBeenCalledOnce();
  });
});
