import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ImportDropzone } from './import-dropzone';

function makeFile(name: string, type = 'application/pdf'): File {
  return new File(['%PDF test content'], name, { type });
}

describe('ImportDropzone', () => {
  it('selects multiple files through the hidden file input', async () => {
    const user = userEvent.setup();
    const onFilesSelected = vi.fn();
    render(<ImportDropzone onFilesSelected={onFilesSelected} />);

    const input = screen.getByLabelText('Choose PDF files');
    await user.upload(input, [makeFile('first.pdf'), makeFile('second.pdf')]);

    expect(input).toHaveAttribute('type', 'file');
    expect(input).toHaveAttribute('multiple');
    expect(onFilesSelected).toHaveBeenCalledWith([expect.any(File), expect.any(File)]);
  });

  it('activates file selection from the keyboard', async () => {
    const user = userEvent.setup();
    render(<ImportDropzone onFilesSelected={vi.fn()} />);
    const input = screen.getByLabelText('Choose PDF files');
    const clickInput = vi.spyOn(input, 'click');

    screen.getByRole('button', { name: /import pdf files/i }).focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(clickInput).toHaveBeenCalledTimes(2);
  });

  it('accepts dropped PDF files and clears the drag state after drop', async () => {
    const onFilesSelected = vi.fn();
    render(<ImportDropzone onFilesSelected={onFilesSelected} />);
    const dropzone = screen.getByRole('button', { name: /import pdf files/i });

    fireEvent.dragEnter(dropzone);
    expect(dropzone).toHaveTextContent('Drop PDFs to import');

    fireEvent.drop(dropzone, {
      dataTransfer: { files: [makeFile('dropped.pdf')] },
    });

    expect(onFilesSelected).toHaveBeenCalledWith([expect.any(File)]);
    expect(dropzone).toHaveTextContent('Drag PDFs here');
  });

  it('ignores dropped files when disabled', () => {
    const onFilesSelected = vi.fn();
    render(<ImportDropzone disabled onFilesSelected={onFilesSelected} />);

    fireEvent.drop(screen.getByRole('button', { name: /import pdf files/i }), {
      dataTransfer: { files: [makeFile('disabled.pdf')] },
    });

    expect(onFilesSelected).not.toHaveBeenCalled();
  });

  it('shows an inline error summary for unsupported files', async () => {
    const onFilesSelected = vi.fn();
    render(<ImportDropzone onFilesSelected={onFilesSelected} />);

    fireEvent.drop(screen.getByRole('button', { name: /import pdf files/i }), {
      dataTransfer: { files: [makeFile('notes.txt', 'text/plain')] },
    });

    expect(onFilesSelected).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'notes.txt is not a PDF. Only PDF files are supported.',
    );
  });
});
