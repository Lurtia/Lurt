import { act, createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useRef, useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { hasFocus } from '../../../lib/has-focus';
import { renderInShadow } from '../../../test/shadow';
import { AlertDialog, AlertDialogContent } from '../../overlays/alert-dialog';
import { Field, Form } from '../field';
import { Dropzone } from './dropzone';
import { FileRow } from './file-row';
import { FileRowList } from './file-row-list';
import { FileUpload, type FileRowState } from './file-upload';
import * as stories from './file-upload.stories';
import { formatFileSize, sortFiles } from './files';

const file = (name: string, type = 'text/plain', size = 4) => {
  const made = new File(['lurt'], name, { type });
  Object.defineProperty(made, 'size', { value: size });
  return made;
};

const input = () => document.querySelector<HTMLInputElement>('input[type=file]')!;
const zone = () => document.querySelector<HTMLElement>('[data-dropzone]')!;

/** What a drag carries, as far as jsdom can tell. */
const carrying = (files: File[] = [file('a.txt')]) => ({
  types: ['Files'],
  files,
  items: [],
  dropEffect: 'none',
});
const text = () => ({ types: ['text/plain'], files: [], items: [], dropEffect: 'none' });

/** jsdom has no DragEvent, so where the pointer went has to be put on the event. */
function leave(from: Element, to: Element) {
  const event = createEvent.dragLeave(from, { dataTransfer: carrying() });
  Object.defineProperty(event, 'relatedTarget', { value: to });
  fireEvent(from, event);
}

const rows = () => screen.queryAllByRole('listitem');
const rowNames = () => rows().map((row) => row.querySelector('bdi')!.textContent);
const listStatus = () =>
  [...document.querySelectorAll('[role=status]')].map((region) => region.textContent).join('|');

/** fireEvent answers false when something took the event. */
const taken = (dispatched: boolean) => !dispatched;

describe('file helpers', () => {
  it('sorts files into those there is room for and those there is not', () => {
    const [a, b, c] = [file('a'), file('b', 'text/plain', 20), file('c')];
    const limits = { multiple: true, maxSize: 10, maxFiles: 2 };
    expect(sortFiles([a!, b!, c!], 1, limits)).toEqual({
      accepted: [a],
      rejected: [
        { file: b, reason: 'size' },
        { file: c, reason: 'count' },
      ],
    });
    // A single file takes the place of the one held.
    expect(sortFiles([a!, c!], 1, { multiple: false }).accepted).toEqual([a]);
  });

  it('writes sizes', () => {
    const MB = 1024 * 1024;
    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(999)).toBe('999 B');
    expect(formatFileSize(1536)).toBe('1.5 kB');
    expect(formatFileSize(1024 * 1024 - 1)).toBe('1 MB');
    expect(formatFileSize(2.4 * MB)).toBe('2.4 MB');
    expect(formatFileSize(19 * MB)).toBe('19 MB');
    expect(formatFileSize(3 * 1024 * MB)).toBe('3 GB');
    expect(formatFileSize(NaN)).toBe('0 B');
    expect(formatFileSize(2.5 * MB, 'de-DE')).toBe('2,5 MB');
  });
});

describe('Dropzone', () => {
  it('has a named button that opens the file dialog', async () => {
    render(<Dropzone multiple description="PDF, up to 25 MB" />);
    const button = screen.getByRole('button', { name: 'Browse files' });
    expect(button).toHaveAccessibleDescription('PDF, up to 25 MB');
    expect(screen.getByText('Drop files here')).toBeInTheDocument();
    const click = vi.spyOn(input(), 'click');

    await userEvent.tab();
    expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(click).toHaveBeenCalledTimes(2);
    // Anywhere on it, once.
    await userEvent.click(screen.getByText('Drop files here'));
    expect(click).toHaveBeenCalledTimes(3);
  });

  it('speaks of one file without multiple', () => {
    render(<Dropzone />);
    expect(screen.getByText('Drop a file here')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Browse file' })).toBeInTheDocument();
    expect(input()).not.toHaveAttribute('multiple');
  });

  it('takes files from the dialog and adds to them', async () => {
    const onValueChange = vi.fn();
    const onFilesAdded = vi.fn();
    render(<Dropzone multiple onValueChange={onValueChange} onFilesAdded={onFilesAdded} />);
    const [a, b] = [file('a.txt'), file('b.txt')];

    await userEvent.upload(input(), [a]);
    await userEvent.upload(input(), [b]);

    expect(onValueChange.mock.calls).toEqual([[[a]], [[a, b]]]);
    expect(onFilesAdded.mock.calls).toEqual([[[a]], [[b]]]);
  });

  it('keeps one file without multiple', async () => {
    const onValueChange = vi.fn();
    render(<Dropzone onValueChange={onValueChange} />);
    const [a, b] = [file('a.txt'), file('b.txt')];
    await userEvent.upload(input(), a);
    await userEvent.upload(input(), b);
    expect(onValueChange).toHaveBeenLastCalledWith([b]);
  });

  it('turns down what does not fit, and says why', async () => {
    const onFilesRejected = vi.fn();
    const onFilesAdded = vi.fn();
    render(
      <Dropzone
        multiple
        accept=".txt"
        maxSize={10}
        onFilesRejected={onFilesRejected}
        onFilesAdded={onFilesAdded}
      />,
    );
    const big = file('big.txt', 'text/plain', 11);
    fireEvent.drop(zone(), { dataTransfer: carrying([big]) });

    expect(onFilesRejected).toHaveBeenCalledWith([{ file: big, reason: 'size' }]);
    expect(onFilesAdded).not.toHaveBeenCalled();
    expect(zone()).toHaveAttribute('data-invalid');
    expect(screen.getByRole('button')).toHaveAccessibleDescription('This file is too large');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('too large'));
    await expectNoA11yViolations();

    fireEvent.drop(zone(), { dataTransfer: carrying([file('a.png', 'image/png')]) });
    expect(screen.getByRole('button')).toHaveAccessibleDescription(
      'This file type is not supported',
    );

    // What fits clears the error.
    fireEvent.drop(zone(), { dataTransfer: carrying([file('a.txt')]) });
    await waitFor(() => expect(zone()).not.toHaveAttribute('data-invalid'));
  });

  it('counts the files it holds against maxFiles', async () => {
    const onFilesAdded = vi.fn();
    render(<Dropzone multiple maxFiles={2} onFilesAdded={onFilesAdded} />);
    const [a, b, c] = [file('a'), file('b'), file('c')];
    await userEvent.upload(input(), [a]);
    await userEvent.upload(input(), [b, c]);
    expect(onFilesAdded).toHaveBeenLastCalledWith([b]);
    expect(screen.getByRole('button')).toHaveAccessibleDescription('You can add up to 2 files');
  });

  it('takes the messages given', () => {
    render(<Dropzone maxSize={1} rejectionMessage={([first]) => `Za duży: ${first!.file.name}`} />);
    fireEvent.drop(zone(), { dataTransfer: carrying([file('a.txt')]) });
    expect(screen.getByRole('button')).toHaveAccessibleDescription('Za duży: a.txt');
  });

  it('shows the error it is given in place of the title', async () => {
    const { rerender } = render(<Dropzone />);
    rerender(<Dropzone error="The server refused it" />);
    expect(zone()).toHaveAttribute('data-invalid');
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('The server refused it'),
    );
    await waitFor(() => expect(screen.queryByText('Drop a file here')).not.toBeInTheDocument());
    rerender(<Dropzone error />);
    expect(zone()).toHaveAttribute('data-invalid');
    expect(screen.getByText('Drop a file here')).toBeInTheDocument();
  });

  it('follows files over it, across its own parts', () => {
    render(<Dropzone multiple />);
    expect(taken(fireEvent.dragEnter(zone(), { dataTransfer: carrying() }))).toBe(true);
    expect(zone()).toHaveAttribute('data-dragging');
    const title = screen.getByText('Drop to upload');

    // From the dropzone onto its title and back: still over it.
    leave(zone(), title);
    fireEvent.dragEnter(title, { dataTransfer: carrying() });
    leave(title, zone());
    expect(zone()).toHaveAttribute('data-dragging');

    leave(zone(), document.body);
    expect(zone()).not.toHaveAttribute('data-dragging');
  });

  it('ends a drag whose leave went unreported', () => {
    render(<Dropzone />);
    fireEvent.dragEnter(zone(), { dataTransfer: carrying() });
    fireEvent.dragOver(document.body, { dataTransfer: carrying() });
    expect(zone()).not.toHaveAttribute('data-dragging');
  });

  it('leaves drags of anything but files alone', () => {
    render(<Dropzone />);
    expect(taken(fireEvent.dragEnter(zone(), { dataTransfer: text() }))).toBe(false);
    expect(taken(fireEvent.dragOver(zone(), { dataTransfer: text() }))).toBe(false);
    expect(taken(fireEvent.drop(zone(), { dataTransfer: text() }))).toBe(false);
    expect(zone()).not.toHaveAttribute('data-dragging');
  });

  it('keeps the browser from opening a file dropped on it or beside it', () => {
    const { unmount } = render(<Dropzone />);
    expect(taken(fireEvent.drop(zone(), { dataTransfer: carrying() }))).toBe(true);
    const beside = carrying();
    beside.dropEffect = 'copy';
    expect(taken(fireEvent.dragOver(document.body, { dataTransfer: beside }))).toBe(true);
    expect(beside.dropEffect).toBe('none');
    expect(taken(fireEvent.drop(document.body, { dataTransfer: carrying() }))).toBe(true);
    expect(taken(fireEvent.drop(document.body, { dataTransfer: text() }))).toBe(false);
    unmount();
    expect(taken(fireEvent.drop(document.body, { dataTransfer: carrying() }))).toBe(false);
  });

  it('leaves other file inputs their drops, and the page when asked to', () => {
    render(
      <>
        <Dropzone preventPageDrop={false} />
        <input type="file" data-testid="other" />
      </>,
    );
    expect(taken(fireEvent.drop(document.body, { dataTransfer: carrying() }))).toBe(false);
    render(<Dropzone />);
    expect(taken(fireEvent.drop(screen.getByTestId('other'), { dataTransfer: carrying() }))).toBe(
      false,
    );
  });

  it('takes pasted files and leaves pasted text', () => {
    const onFilesAdded = vi.fn();
    render(<Dropzone onFilesAdded={onFilesAdded} />);
    const button = screen.getByRole('button');
    expect(taken(fireEvent.paste(button, { clipboardData: { files: [] } }))).toBe(false);
    const a = file('a.txt');
    expect(taken(fireEvent.paste(button, { clipboardData: { files: [a] } }))).toBe(true);
    expect(onFilesAdded).toHaveBeenCalledWith([a]);
  });

  it('does nothing when disabled, but still keeps the file off the browser', async () => {
    const onFilesAdded = vi.fn();
    render(<Dropzone disabled onFilesAdded={onFilesAdded} />);
    expect(screen.getByRole('button')).toBeDisabled();
    const click = vi.spyOn(input(), 'click');
    await userEvent.click(screen.getByText('Drop a file here'));
    const over = carrying();
    expect(taken(fireEvent.dragOver(zone(), { dataTransfer: over }))).toBe(true);
    expect(over.dropEffect).toBe('none');
    expect(zone()).not.toHaveAttribute('data-dragging');
    expect(taken(fireEvent.drop(zone(), { dataTransfer: carrying() }))).toBe(true);
    fireEvent.paste(screen.getByRole('button'), { clipboardData: { files: [file('a')] } });
    expect(click).not.toHaveBeenCalled();
    expect(onFilesAdded).not.toHaveBeenCalled();
    await expectNoA11yViolations();
  });

  it('is turned off by a fieldset', async () => {
    render(
      <fieldset disabled>
        <Dropzone />
      </fieldset>,
    );
    await waitFor(() => expect(zone()).toHaveAttribute('data-disabled'));
  });

  it('forwards its props, and keeps the handlers given', () => {
    const ref = createRef<HTMLDivElement>();
    const inputRef = createRef<HTMLInputElement>();
    const buttonRef = createRef<HTMLButtonElement>();
    const handlers = { onClick: vi.fn(), onDrop: vi.fn(), onPaste: vi.fn(), onDragEnter: vi.fn() };
    render(
      <Dropzone
        ref={ref}
        inputRef={inputRef}
        buttonRef={buttonRef}
        className="max-w-90"
        style={{ marginTop: 4 }}
        id="attachments"
        data-testid="zone"
        {...handlers}
      />,
    );
    expect(ref.current).toBe(screen.getByTestId('zone'));
    expect(ref.current).toHaveClass('max-w-90');
    expect(ref.current).toHaveStyle({ marginTop: '4px' });
    expect(ref.current).toHaveAttribute('id', 'attachments');
    expect(inputRef.current).toBe(input());
    expect(buttonRef.current).toBe(screen.getByRole('button'));

    fireEvent.click(ref.current!);
    fireEvent.dragEnter(ref.current!, { dataTransfer: carrying() });
    fireEvent.drop(ref.current!, { dataTransfer: carrying() });
    fireEvent.paste(ref.current!, { clipboardData: { files: [] } });
    for (const handler of Object.values(handlers)) expect(handler).toHaveBeenCalled();
  });

  it('asks for a required file in its own words, and takes the focus', async () => {
    const onSubmit = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <Dropzone name="files" required requiredMessage="Add a file" />
      </form>,
    );
    expect(input()).toBeRequired();
    act(() => void input().form!.checkValidity());
    const button = screen.getByRole('button');
    expect(button).toHaveFocus();
    expect(button).toHaveAccessibleDescription('Add a file');
    expect(zone()).toHaveAttribute('data-invalid');
  });

  it('leaves the focus to an invalid control before it', () => {
    render(
      <form>
        <input aria-label="Title" required />
        <Dropzone required />
      </form>,
    );
    act(() => void input().form!.checkValidity());
    expect(screen.getByRole('button')).not.toHaveFocus();
  });

  it('says in a Field of a native form what is missing', () => {
    render(
      <form>
        <Field label="Contract">
          <Dropzone required requiredMessage="Add the contract" />
        </Field>
      </form>,
    );
    act(() => void input().form!.checkValidity());
    expect(screen.getByRole('button')).toHaveFocus();
    expect(screen.getByRole('button')).toHaveAccessibleDescription(/Add the contract/);
  });

  it('joins a Field: its label, description and validation', async () => {
    const onSubmit = vi.fn();
    render(
      <Form onSubmit={onSubmit}>
        <Field name="contract" label="Contract" description="The signed copy.">
          <Dropzone required />
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    const button = screen.getByRole('button', { name: 'Browse file' });
    expect(button.getAttribute('aria-describedby')).toContain(
      screen.getByText('Contract').closest('label')!.id,
    );
    expect(input()).toHaveAttribute('name', 'contract');
    expect(screen.getByLabelText('Contract')).toBe(input());
    await waitFor(() => expect(button).toHaveAccessibleDescription(/The signed copy/));

    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).not.toHaveBeenCalled();
    await waitFor(() => expect(button).toHaveFocus());
    await waitFor(() => expect(zone()).toHaveAttribute('data-invalid'));
    await expectNoA11yViolations();
  });
});

describe('FileRow', () => {
  it('shows an upload, its progress and a way to cancel it', async () => {
    const onRemove = vi.fn();
    render(<FileRow name="video.mp4" size={19 * 1024 * 1024} progress={64} onRemove={onRemove} />);
    expect(screen.getByText('64% · 12 MB of 19 MB')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar', { name: 'video.mp4' });
    expect(bar).toHaveAttribute('aria-valuenow', '64');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel upload of video.mp4' }));
    expect(onRemove).toHaveBeenCalledOnce();
    await expectNoA11yViolations();
  });

  it('keeps the focus on its button as the upload ends', async () => {
    const { rerender } = render(<FileRow name="a.pdf" size={1024} onRemove={() => {}} />);
    await userEvent.tab();
    const button = screen.getByRole('button');
    rerender(<FileRow name="a.pdf" size={1024} status="done" onRemove={() => {}} />);
    expect(button).toHaveFocus();
    expect(button).toHaveAccessibleName('Remove a.pdf');
    expect(screen.getByRole('img', { name: 'Uploaded' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('a.pdf: Uploaded'));
    await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeInTheDocument());
  });

  it('says what failed and offers to try again', async () => {
    const onRetry = vi.fn();
    const onRemove = vi.fn();
    const { rerender } = render(<FileRow name="a.pdf" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    rerender(<FileRow name="a.pdf" status="failed" onRetry={onRetry} />);
    expect(screen.getByText('Upload failed. Try again.')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('a.pdf: Upload failed. Try again.'),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Retry a.pdf' }));
    expect(onRetry).toHaveBeenCalledOnce();

    // With onRemove too, a file that keeps failing can be taken away.
    rerender(<FileRow name="a.pdf" status="failed" onRetry={onRetry} onRemove={onRemove} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove a.pdf' }));
    expect(onRemove).toHaveBeenCalledOnce();
    await expectNoA11yViolations();
  });

  it('announces an error made of elements as it is written', async () => {
    const { rerender } = render(<FileRow name="a.pdf" />);
    rerender(<FileRow name="a.pdf" status="failed" error={<span>Za duży plik</span>} />);
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('a.pdf: Za duży plik'),
    );
  });

  it('moves the focus on when the second button goes', async () => {
    const both = { onRetry: () => {}, onRemove: () => {} };
    const { rerender } = render(<FileRow name="a.pdf" status="failed" {...both} />);
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Remove a.pdf' })).toHaveFocus();
    rerender(<FileRow name="a.pdf" {...both} />);
    expect(screen.getByRole('button', { name: 'Cancel upload of a.pdf' })).toHaveFocus();
  });

  it('ignores the second press of a double click on a button that has changed', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    function Retrying() {
      const [status, setStatus] = useState<'failed' | 'uploading'>('failed');
      return (
        <FileRow
          name="a.pdf"
          status={status}
          onRetry={() => setStatus('uploading')}
          onRemove={onRemove}
        />
      );
    }
    render(<Retrying />);
    await user.dblClick(screen.getByRole('button', { name: 'Retry a.pdf' }));
    expect(onRemove).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Cancel upload of a.pdf' }));
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it('keeps a progress out of range inside the bar', () => {
    const { rerender } = render(<FileRow name="a" progress={140} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    rerender(<FileRow name="a" progress={NaN} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('turns its buttons off, takes labels and forwards its props', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <FileRow
        ref={ref}
        name="a.pdf"
        status="done"
        disabled
        onRemove={() => {}}
        removeLabel={(name) => `Usuń ${name}`}
        doneLabel="Wysłano"
        meta="From the cloud"
        className="max-w-90"
        data-testid="row"
      />,
    );
    expect(screen.getByRole('button', { name: 'Usuń a.pdf' })).toBeDisabled();
    expect(screen.getByRole('img', { name: 'Wysłano' })).toBeInTheDocument();
    expect(screen.getByText('From the cloud')).toBeInTheDocument();
    expect(ref.current).toBe(screen.getByTestId('row'));
    expect(ref.current).toHaveClass('max-w-90');
    expect(ref.current!.tagName).toBe('DIV');
  });
});

function Rows({ first, finalFocus }: { first: string[]; finalFocus?: boolean }) {
  const [names, setNames] = useState(first);
  const after = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button type="button" onClick={() => setNames((all) => [...all, 'z.txt'])}>
        Add
      </button>
      <FileRowList {...(finalFocus ? { finalFocus: after } : {})}>
        {names.map((name) => (
          <FileRow
            key={name}
            name={name}
            status="done"
            onRemove={() => setNames((all) => all.filter((other) => other !== name))}
          />
        ))}
      </FileRowList>
      <button type="button" ref={after}>
        After
      </button>
    </>
  );
}

describe('FileRowList', () => {
  const remove = (name: string) => screen.getByRole('button', { name: `Remove ${name}` });

  it('is a named list of rows', () => {
    render(<Rows first={['a.txt', 'b.txt']} />);
    const list = screen.getByRole('list', { name: 'Files' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(rows()[0]).toHaveAttribute('data-first');
    expect(rows()[1]).toHaveAttribute('data-last');
    expect(listStatus()).toBe('');
  });

  it('has no named list while it has no rows', async () => {
    render(<Rows first={[]} />);
    expect(screen.queryByRole('list', { name: 'Files' })).not.toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it.each([false, true])('says what was added and removed, once (strict: %s)', async (strict) => {
    const Wrapper = strict ? StrictMode : ({ children }: { children: React.ReactNode }) => children;
    render(<Rows first={['a.txt']} />, { wrapper: Wrapper });
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(listStatus()).toBe('z.txt added'));
    await userEvent.click(remove('a.txt'));
    await waitFor(() => expect(listStatus()).toBe('a.txt removed'));
  });

  it('hands the focus of a removed row to the next, then the one before', async () => {
    render(<Rows first={['a', 'b', 'c']} />);
    await userEvent.click(remove('b'));
    expect(remove('c')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(remove('a')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(document.activeElement!.tagName).toBe('UL');
  });

  it('hands the focus of the last row to finalFocus', async () => {
    render(<Rows first={['a']} finalFocus />);
    await userEvent.click(remove('a'));
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('leaves the focus that is elsewhere alone', async () => {
    const { rerender } = render(
      <>
        <button type="button">Out</button>
        <FileRowList>
          <FileRow key="a" name="a" status="done" onRemove={() => {}} />
        </FileRowList>
      </>,
    );
    await userEvent.tab();
    rerender(
      <>
        <button type="button">Out</button>
        <FileRowList />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Out' })).toHaveFocus();
  });

  it('says when uploads end, all at once, in the words given', async () => {
    const list = (status: 'uploading' | 'done' | 'failed') => (
      <FileRowList
        uploadedMessage={(names) => `Wysłano: ${names.join(', ')}`}
        failedMessage={(names) => `Błąd: ${names.join(', ')}`}
      >
        <FileRow key="a" name="a" status={status} />
        <FileRow key="b" name="b" status={status} />
        <FileRow key="c" name="c" status={status === 'uploading' ? 'uploading' : 'failed'} />
      </FileRowList>
    );
    const { rerender } = render(list('uploading'));
    rerender(list('done'));
    await waitFor(() => expect(listStatus()).toBe('Wysłano: a, b. Błąd: c'));
  });

  it('forwards its ref and props', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <FileRowList ref={ref} data-testid="list" className="max-w-90" aria-label="Attachments">
        <FileRow key="a" name="a" />
      </FileRowList>,
    );
    expect(ref.current).toBe(screen.getByTestId('list'));
    expect(ref.current).toHaveClass('max-w-90');
    expect(screen.getByRole('list', { name: 'Attachments' })).toBeInTheDocument();
  });

  it('has room for hundreds of rows', () => {
    const many = Array.from({ length: 300 }, (_, index) => `file-${index}`);
    render(<Rows first={many} />);
    expect(rows()).toHaveLength(300);
  });
});

describe('FileUpload', () => {
  const remove = (name: string) => screen.getByRole('button', { name: `Remove ${name}` });

  it('lists the files it takes, and takes them away', async () => {
    const onValueChange = vi.fn();
    const onFileRemove = vi.fn();
    render(<FileUpload multiple onValueChange={onValueChange} onFileRemove={onFileRemove} />);
    const [a, b] = [file('a.txt'), file('b.txt', 'text/plain', 2048)];

    await userEvent.upload(input(), [a, b]);
    expect(rowNames()).toEqual(['a.txt', 'b.txt']);
    expect(screen.getByText('2 kB')).toBeInTheDocument();
    await waitFor(() => expect(listStatus()).toContain('a.txt, b.txt added'));

    await userEvent.click(remove('a.txt'));
    expect(onFileRemove).toHaveBeenCalledWith(a);
    expect(onValueChange).toHaveBeenLastCalledWith([b]);
    expect(rowNames()).toEqual(['b.txt']);
    expect(remove('b.txt')).toHaveFocus();
    await waitFor(() => expect(listStatus()).toContain('a.txt removed'));

    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Browse files' })).toHaveFocus();
    expect(rows()).toHaveLength(0);
  });

  it('shows the state it is told for each file, and retries', async () => {
    const onFileRetry = vi.fn();
    const [a, b] = [file('a.txt'), file('b.txt')];
    const state = new Map<File, FileRowState>([
      [a, { status: 'uploading', progress: 30 }],
      [b, { status: 'failed', error: 'Too slow' }],
    ]);
    render(
      <FileUpload
        multiple
        defaultValue={[a, b]}
        getFileState={(one) => state.get(one)}
        onFileRetry={onFileRetry}
      />,
    );
    expect(screen.getByRole('progressbar', { name: 'a.txt' })).toHaveAttribute(
      'aria-valuenow',
      '30',
    );
    expect(screen.getByText('Too slow')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry b.txt' }));
    expect(onFileRetry).toHaveBeenCalledWith(b);
    await expectNoA11yViolations();
  });

  it('keeps a controlled value its parent does not change', async () => {
    const held = [file('a.txt')];
    const onValueChange = vi.fn();
    render(<FileUpload multiple value={held} onValueChange={onValueChange} />);
    await userEvent.upload(input(), [file('b.txt')]);
    await userEvent.click(remove('a.txt'));
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(rowNames()).toEqual(['a.txt']);
  });

  it('keeps two files of one name apart', async () => {
    const same = file('a.txt');
    render(<FileUpload multiple defaultValue={[same, same, file('a.txt')]} />);
    expect(rows()).toHaveLength(3);
    await userEvent.click(screen.getAllByRole('button', { name: 'Remove a.txt' })[0]!);
    expect(rows()).toHaveLength(2);
  });

  it('returns to the files it started with when the form is reset', async () => {
    const start = [file('a.txt')];
    render(
      <form>
        <FileUpload multiple name="files" defaultValue={start} />
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.upload(input(), [file('b.txt')]);
    expect(rows()).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(rowNames()).toEqual(['a.txt']));
  });

  it('tells the form and its listeners that the files changed', async () => {
    const onChange = vi.fn();
    render(
      <form onChange={onChange}>
        <FileUpload name="files" />
      </form>,
    );
    fireEvent.drop(zone(), { dataTransfer: carrying([file('a.txt')]) });
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(rows()).toHaveLength(1);
  });

  it('turns the rows off with the dropzone', () => {
    render(<FileUpload disabled defaultValue={[file('a.txt')]} />);
    expect(remove('a.txt')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Browse file' })).toBeDisabled();
  });

  it('turns the rows off with a disabled Field', () => {
    render(
      <Field label="Files" disabled>
        <FileUpload defaultValue={[file('a.txt')]} />
      </Field>,
    );
    expect(remove('a.txt')).toBeDisabled();
    expect(zone()).toHaveAttribute('data-disabled');
  });

  it('keeps the click that opens the dialog away from onClick', async () => {
    const onClick = vi.fn();
    render(<FileUpload onClick={onClick} />);
    await userEvent.click(screen.getByRole('button', { name: 'Browse file' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('puts ref, className and style around the whole, the rest on the dropzone', () => {
    const ref = createRef<HTMLDivElement>();
    render(<FileUpload ref={ref} className="max-w-90" style={{ marginTop: 4 }} data-x="y" />);
    expect(ref.current).toHaveClass('max-w-90');
    expect(ref.current).toHaveStyle({ marginTop: '4px' });
    expect(ref.current).toContainElement(zone());
    expect(zone()).toHaveAttribute('data-x', 'y');
  });
});

it('has accessible stories', () => expectStoriesAccessible(stories));

describe('what a Field and a Form are given', () => {
  const send = () => userEvent.click(screen.getByRole('button', { name: 'Send' }));
  const drop = (files: File[]) => fireEvent.drop(zone(), { dataTransfer: carrying(files) });

  function setup(children: ReactNode, errors?: Record<string, string>) {
    const onFormSubmit = vi.fn();
    render(
      <Form errors={errors} onFormSubmit={onFormSubmit}>
        {children}
        <button type="submit">Send</button>
      </Form>,
    );
    const values = () => onFormSubmit.mock.lastCall![0] as Record<string, unknown>;
    return { onFormSubmit, values };
  }

  it('is the files a Dropzone holds, under its own name', async () => {
    const { values } = setup(<Dropzone name="files" multiple />);
    await send();
    expect(values()).toEqual({ files: [] });
    const held = [file('a.txt'), file('b.txt')];
    drop(held);
    await send();
    expect(values().files).toEqual(held);
  });

  it('is the files of a FileUpload, which its Field names and validates', async () => {
    const validate = vi.fn((value: unknown) =>
      (value as File[]).length ? null : 'Attach the contract.',
    );
    const { onFormSubmit, values } = setup(
      <Field label="Contract" name="contract" validate={validate}>
        <FileUpload />
      </Field>,
    );
    await send();
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(await screen.findByText('Attach the contract.')).toBeInTheDocument();
    const held = [file('a.txt')];
    drop(held);
    await waitFor(() =>
      expect(screen.queryByText('Attach the contract.')).not.toBeInTheDocument(),
    );
    expect(validate.mock.lastCall![0]).toEqual(held);
    await send();
    expect(values()).toEqual({ contract: held });
  });

  it('shows what a Form says about a name of its own', async () => {
    setup(<Dropzone name="files" />, { files: 'That file is already there.' });
    expect(screen.getByText('That file is already there.')).toBeInTheDocument();
    await waitFor(() => expect(zone()).toHaveAttribute('data-invalid'));
    await expectNoA11yViolations();
  });

  it('stops a Form without a required file, in its own words', async () => {
    const { onFormSubmit } = setup(
      <Dropzone name="files" required requiredMessage="Add a file" />,
    );
    await send();
    expect(onFormSubmit).not.toHaveBeenCalled();
    const shown = await screen.findByText('Add a file', { selector: '[data-field-error] *' });
    expect(shown).toBeVisible();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Browse file' })).toHaveFocus());
    drop([file('a.txt')]);
    // jsdom cannot put a dropped file in the input: the browser tests submit one.
    await waitFor(() => expect(input().validity.customError).toBe(false));
  });

  it('gives a Form nothing while disabled, or with no name', async () => {
    const { values } = setup(
      <>
        <Dropzone name="off" disabled defaultValue={[file('a.txt')]} />
        <Dropzone defaultValue={[file('b.txt')]} />
      </>,
    );
    await send();
    expect(values()).toEqual({});
  });
});

describe('files that change', () => {
  const drop = () =>
    fireEvent.drop(zone(), { dataTransfer: carrying([file('a.txt')]) });

  it('are judged again by a Field that validates on blur', async () => {
    render(
      <Field
        label="Contract"
        validationMode="onBlur"
        validate={(value) => ((value as File[]).length ? 'Not that one.' : null)}
      >
        <Dropzone />
      </Field>,
    );
    drop();
    expect(await screen.findByText('Not that one.')).toBeInTheDocument();
  });

  it('drop what a Form said of them', async () => {
    render(
      <Form errors={{ files: 'Missing.' }}>
        <Dropzone name="files" />
      </Form>,
    );
    expect(screen.getByText('Missing.')).toBeInTheDocument();
    drop();
    await waitFor(() => expect(screen.queryByText('Missing.')).not.toBeInTheDocument());
  });

  it('hold an AlertDialog while a required one is missing', async () => {
    const onConfirm = vi.fn();
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent
          title="Send?"
          confirmProps={{ type: 'submit', form: 'send' }}
          onConfirm={onConfirm}
        >
          <Form id="send">
            <Dropzone name="files" required requiredMessage="Add a file" />
          </Form>
        </AlertDialogContent>
      </AlertDialog>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    const shown = await screen.findByText('Add a file', { selector: '[data-field-error] *' });
    expect(shown).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });
});

describe('files in a shadow root', () => {
  it('moves the focus on when the second button of a row goes', () => {
    const row = (failed: boolean) => (
      <FileRow
        name="a.pdf"
        status={failed ? 'failed' : 'uploading'}
        onRetry={() => {}}
        onRemove={() => {}}
      />
    );
    const view = renderInShadow(row(true));
    view.getByRole('button', { name: 'Remove a.pdf' }).focus();
    view.rerender(row(false));
    expect(hasFocus(view.getByRole('button', { name: 'Cancel upload of a.pdf' }))).toBe(true);
  });

  it('hands the focus of a removed row to the next one', () => {
    const list = (names: string[]) => (
      <FileRowList>
        {names.map((name) => (
          <FileRow key={name} name={name} status="done" onRemove={() => {}} />
        ))}
      </FileRowList>
    );
    const view = renderInShadow(list(['a', 'b']));
    view.getByRole('button', { name: 'Remove a' }).focus();
    view.rerender(list(['b']));
    expect(hasFocus(view.getByRole('button', { name: 'Remove b' }))).toBe(true);
  });
});
