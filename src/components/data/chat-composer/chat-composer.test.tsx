import { act, createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { ChatComposer, type ChatComposerAttachment } from './chat-composer';
import * as stories from './chat-composer.stories';
import { accepts } from './files';

const box = () => screen.getByRole('textbox', { name: 'Message' });
const send = () => screen.getByRole('button', { name: 'Send message' });
const attach = () => screen.getByRole('button', { name: 'Attach file' });
const picker = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;
const form = () => document.querySelector('form')!;
const pills = () => screen.queryAllByRole('listitem').map((item) => item.textContent);
const announced = () => document.querySelector('[data-composer-announcement]')!.textContent;
const file = (name: string, type = 'text/plain') => new File(['x'], name, { type });
const report: ChatComposerAttachment = { id: 'report', name: 'report.pdf' };

/** A promise the test settles. */
function deferred() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

describe('ChatComposer', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a text box named Message between two named buttons', async () => {
    render(<ChatComposer />);
    expect(box()).toHaveAttribute('placeholder', 'Message');
    expect(box()).toHaveAttribute('rows', '1');
    expect(box()).toHaveAttribute('enterkeyhint', 'send');
    expect(attach()).toHaveAttribute('type', 'button');
    expect(send()).toHaveAttribute('type', 'submit');
    expect(screen.queryByRole('list')).toBeNull();
    await expectNoA11yViolations();
  });

  it('takes another name, label or placeholder', () => {
    const { rerender } = render(<ChatComposer placeholder="Reply" />);
    expect(screen.getByRole('textbox')).toHaveAccessibleName('Reply');
    rerender(<ChatComposer aria-label="Comment" />);
    expect(screen.getByRole('textbox')).toHaveAccessibleName('Comment');
    rerender(
      <>
        <span id="title">Answer to Ola</span>
        <ChatComposer aria-labelledby="title" />
      </>,
    );
    expect(screen.getByRole('textbox')).toHaveAccessibleName('Answer to Ola');
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-label');
  });

  it('takes the built-in names in another language', () => {
    render(
      <ChatComposer
        attachLabel="Dołącz plik"
        sendLabel="Wyślij"
        removeLabel="Usuń"
        attachmentsLabel="Załączniki"
        defaultAttachments={[report]}
      />,
    );
    expect(screen.getByRole('button', { name: 'Dołącz plik' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Wyślij' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Usuń report.pdf' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Załączniki' })).toBeInTheDocument();
  });

  it('forwards the ref, props and handlers to the textarea, the class to the card', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLTextAreaElement>();
    const formRef = createRef<HTMLFormElement>();
    const onChange = vi.fn();
    const onKeyDown = vi.fn();
    const onFocus = vi.fn();
    const onClick = vi.fn();
    render(
      <ChatComposer
        ref={ref}
        className="w-96"
        style={{ marginTop: 4 }}
        id="reply"
        data-testid="text"
        maxLength={20}
        aria-describedby="hint"
        onChange={onChange}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        formProps={{ ref: formRef, onClick, 'aria-label': 'Reply form' }}
      />,
    );
    expect(ref.current).toBe(box());
    expect(box()).toHaveAttribute('id', 'reply');
    expect(box()).toHaveAttribute('data-testid', 'text');
    expect(box()).toHaveAttribute('maxlength', '20');
    expect(box()).toHaveAttribute('aria-describedby', 'hint');
    expect(formRef.current).toBe(form());
    expect(form()).toHaveClass('w-96');
    expect(form()).toHaveStyle({ marginTop: '4px' });
    expect(form()).toHaveAccessibleName('Reply form');
    await user.type(box(), 'a');
    expect(onChange).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(onFocus).toHaveBeenCalled();
    expect(onClick).toHaveBeenCalled();
  });

  describe('sending', () => {
    it('sends by Enter and by the button, empties and keeps the focus', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      const onValueChange = vi.fn();
      render(<ChatComposer onSend={onSend} onValueChange={onValueChange} />);

      await user.type(box(), 'Hello{Enter}');
      expect(onSend).toHaveBeenLastCalledWith({ text: 'Hello', attachments: [] });
      expect(onValueChange).toHaveBeenLastCalledWith('');
      expect(box()).toHaveValue('');
      expect(box()).toHaveFocus();

      await user.type(box(), 'Again');
      await user.click(send());
      expect(onSend).toHaveBeenLastCalledWith({ text: 'Again', attachments: [] });
      expect(onSend).toHaveBeenCalledTimes(2);
      expect(box()).toHaveFocus();
    });

    it('brings the focus back to the text from the send button', async () => {
      const user = userEvent.setup();
      render(<ChatComposer defaultValue="Hi" />);
      await user.tab();
      await user.tab();
      await user.tab();
      expect(send()).toHaveFocus();
      await user.keyboard('{Enter}');
      expect(box()).toHaveValue('');
      expect(box()).toHaveFocus();
    });

    it('does not send nothing, or only spaces and empty lines', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      const onSubmit = vi.fn();
      render(<ChatComposer onSend={onSend} formProps={{ onSubmit }} />);

      expect(send()).toHaveAttribute('aria-disabled', 'true');
      await user.type(box(), '{Enter}');
      expect(box()).toHaveValue('');
      await user.type(box(), '  {Shift>}{Enter}{/Shift} ');
      await user.keyboard('{Enter}');
      expect(send()).toHaveAttribute('aria-disabled', 'true');
      await user.click(send());
      expect(box()).toHaveFocus();
      expect(box()).toHaveValue('  \n ');
      expect(onSend).not.toHaveBeenCalled();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('sends attachments without any text', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      const onAttachmentsChange = vi.fn();
      render(
        <ChatComposer
          defaultAttachments={[report]}
          onSend={onSend}
          onAttachmentsChange={onAttachmentsChange}
        />,
      );
      expect(send()).not.toHaveAttribute('aria-disabled');
      await user.type(box(), '{Enter}');
      expect(onSend).toHaveBeenCalledWith({ text: '', attachments: [report] });
      expect(onAttachmentsChange).toHaveBeenLastCalledWith([]);
      await waitFor(() => expect(pills()).toEqual([]));
    });

    it('makes a new line with Shift+Enter', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      render(<ChatComposer onSend={onSend} />);
      await user.type(box(), 'a{Shift>}{Enter}{/Shift}b');
      expect(box()).toHaveValue('a\nb');
      expect(onSend).not.toHaveBeenCalled();
    });

    it('can leave Enter to the text, and then sends with Ctrl or Cmd', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      render(<ChatComposer sendOnEnter={false} onSend={onSend} />);
      expect(box()).toHaveAttribute('enterkeyhint', 'enter');
      await user.type(box(), 'a{Enter}b');
      expect(box()).toHaveValue('a\nb');
      expect(onSend).not.toHaveBeenCalled();
      await user.keyboard('{Control>}{Enter}{/Control}');
      expect(onSend).toHaveBeenLastCalledWith({ text: 'a\nb', attachments: [] });
      await user.type(box(), 'c{Meta>}{Enter}{/Meta}');
      expect(onSend).toHaveBeenLastCalledWith({ text: 'c', attachments: [] });
    });

    it('leaves the Enter of an input method alone', async () => {
      const onSend = vi.fn();
      render(<ChatComposer defaultValue="にほん" onSend={onSend} />);
      // While composing, and Safari's after it, which says 229.
      expect(fireEvent.keyDown(box(), { key: 'Enter', isComposing: true })).toBe(true);
      expect(fireEvent.keyDown(box(), { key: 'Enter', keyCode: 229 })).toBe(true);
      expect(onSend).not.toHaveBeenCalled();
      fireEvent.keyDown(box(), { key: 'Enter', keyCode: 13 });
      expect(onSend).toHaveBeenCalledOnce();
    });

    it('leaves Enter to a handler that takes it', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      render(<ChatComposer onSend={onSend} onKeyDown={(event) => event.preventDefault()} />);
      await user.type(box(), 'a{Enter}');
      expect(onSend).not.toHaveBeenCalled();
    });

    it('holds the message while the promise is pending, and cannot send it twice', async () => {
      const user = userEvent.setup();
      const request = deferred();
      const onSend = vi.fn(() => request.promise);
      render(<ChatComposer onSend={onSend} defaultAttachments={[report]} />);

      await user.type(box(), 'Here{Enter}');
      expect(box()).toHaveValue('Here');
      expect(box()).toHaveAttribute('readonly');
      expect(box()).toHaveAttribute('aria-busy', 'true');
      expect(document.querySelector('[data-field-loading]')).not.toBeNull();
      expect(send()).toHaveAttribute('aria-disabled', 'true');
      expect(attach()).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Remove report.pdf' })).toBeDisabled();
      await user.keyboard('{Enter}');
      await user.click(send());
      fireEvent.submit(form());
      expect(onSend).toHaveBeenCalledOnce();

      await act(async () => request.resolve());
      expect(box()).toHaveValue('');
      expect(box()).not.toHaveAttribute('readonly');
      expect(box()).toHaveFocus();
      expect(document.querySelector('[data-field-loading]')).toBeNull();
      await waitFor(() => expect(pills()).toEqual([]));
    });

    it('keeps the message when the promise rejects', async () => {
      const user = userEvent.setup();
      const request = deferred();
      const onSend = vi.fn(() => request.promise);
      render(<ChatComposer onSend={onSend} />);
      await user.type(box(), 'Here{Enter}');
      await act(async () => request.reject(new Error('offline')));
      expect(box()).toHaveValue('Here');
      expect(box()).not.toHaveAttribute('readonly');
      expect(send()).not.toHaveAttribute('aria-disabled');
      await user.keyboard('{Enter}');
      expect(onSend).toHaveBeenCalledTimes(2);
    });

    it('keeps what the parent put there while the message was on its way', async () => {
      const user = userEvent.setup();
      const request = deferred();
      const onValueChange = vi.fn();
      const later = { id: 'later', name: 'later.txt' };
      const onAttachmentsChange = vi.fn();
      const props = { onSend: () => request.promise, onValueChange, onAttachmentsChange };
      const { rerender } = render(<ChatComposer value="Sent" attachments={[report]} {...props} />);
      await user.click(send());
      rerender(<ChatComposer value="Another draft" attachments={[report, later]} {...props} />);
      await act(async () => request.resolve());
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onAttachmentsChange).toHaveBeenCalledWith([later]);
    });

    it('says nothing to the parent once it is gone', async () => {
      const user = userEvent.setup();
      const request = deferred();
      const onValueChange = vi.fn();
      const { unmount } = render(
        <ChatComposer value="a" onValueChange={onValueChange} onSend={() => request.promise} />,
      );
      await user.click(send());
      unmount();
      await act(async () => request.resolve());
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('sends nothing while loading, though the text can be edited', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      render(<ChatComposer loading onSend={onSend} />);
      await user.type(box(), 'next{Enter}');
      await user.click(send());
      expect(box()).toHaveValue('next');
      expect(box()).toHaveAttribute('aria-busy', 'true');
      expect(send()).toHaveAttribute('aria-disabled', 'true');
      expect(onSend).not.toHaveBeenCalled();
    });

    it('announces that loading started, once', async () => {
      // A label of its own: earlier announcements are still on the page.
      const { rerender } = render(<ChatComposer loadingLabel="On its way" />);
      rerender(<ChatComposer loading loadingLabel="On its way" />);
      rerender(<ChatComposer loading loadingLabel="On its way" />);
      await waitFor(() => expect(screen.getByText('On its way')).toHaveAttribute('role', 'status'));
      expect(screen.getAllByText('On its way')).toHaveLength(1);
    });

    it('sends once in Strict Mode', async () => {
      const user = userEvent.setup();
      const request = deferred();
      const onSend = vi.fn(() => request.promise);
      render(
        <StrictMode>
          <ChatComposer onSend={onSend} />
        </StrictMode>,
      );
      await user.type(box(), 'a{Enter}');
      await act(async () => request.resolve());
      expect(onSend).toHaveBeenCalledOnce();
      expect(box()).toHaveValue('');
    });
  });

  describe('controlled', () => {
    it('keeps the text and the files a parent does not change', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      const onAttachmentsChange = vi.fn();
      render(
        <ChatComposer
          value="Fixed"
          onValueChange={onValueChange}
          attachments={[report]}
          onAttachmentsChange={onAttachmentsChange}
          onSend={() => {}}
        />,
      );
      await user.type(box(), '!');
      expect(onValueChange).toHaveBeenLastCalledWith('Fixed!');
      await user.click(screen.getByRole('button', { name: 'Remove report.pdf' }));
      expect(onAttachmentsChange).toHaveBeenLastCalledWith([]);
      await user.click(send());
      expect(box()).toHaveValue('Fixed');
      expect(pills()).toEqual(['report.pdf']);
    });

    it('follows the parent', async () => {
      const user = userEvent.setup();
      function Parent() {
        const [value, setValue] = useState('');
        return (
          <>
            <ChatComposer value={value} onValueChange={(next) => setValue(next.toUpperCase())} />
            <button onClick={() => setValue('')}>Empty it</button>
          </>
        );
      }
      render(<Parent />);
      await user.type(box(), 'ab');
      expect(box()).toHaveValue('AB');
      await user.click(screen.getByRole('button', { name: 'Empty it' }));
      expect(box()).toHaveValue('');
    });
  });

  describe('attachments', () => {
    it('picks files with the paperclip, lists and announces them', async () => {
      const user = userEvent.setup();
      const onAttachmentsChange = vi.fn();
      render(<ChatComposer accept=".txt" onAttachmentsChange={onAttachmentsChange} />);
      const click = vi.spyOn(picker(), 'click');
      await user.click(attach());
      expect(click).toHaveBeenCalledOnce();
      expect(picker()).toHaveAttribute('accept', '.txt');
      expect(picker().multiple).toBe(true);

      const first = file('a.txt');
      await user.upload(picker(), [first, file('b.txt')]);
      expect(screen.getByRole('list', { name: 'Attachments' })).toBeInTheDocument();
      expect(pills()).toEqual(['a.txt', 'b.txt']);
      expect(announced()).toBe('a.txt, b.txt attached');
      expect(onAttachmentsChange.mock.lastCall![0][0]).toMatchObject({
        name: 'a.txt',
        file: first,
      });
      // The same file again is another attachment.
      await user.upload(picker(), first);
      expect(pills()).toEqual(['a.txt', 'b.txt', 'a.txt']);
      const ids = onAttachmentsChange.mock.lastCall![0].map(
        (attachment: ChatComposerAttachment) => attachment.id,
      );
      expect(new Set(ids).size).toBe(3);
      await expectNoA11yViolations();
    });

    it('takes one file at a time without multiple', async () => {
      const user = userEvent.setup();
      render(<ChatComposer multiple={false} defaultAttachments={[report]} />);
      expect(picker().multiple).toBe(false);
      await user.upload(picker(), file('a.txt'));
      await waitFor(() => expect(pills()).toEqual(['a.txt']));
    });

    it('removes one, announces it and returns the focus to the text', async () => {
      const user = userEvent.setup();
      render(
        <ChatComposer defaultAttachments={[report, { id: 'notes', name: 'notes.txt' }]} />,
      );
      await user.tab();
      expect(screen.getByRole('button', { name: 'Remove report.pdf' })).toHaveFocus();
      await user.keyboard('{Enter}');
      expect(box()).toHaveFocus();
      expect(announced()).toBe('report.pdf removed');
      await waitFor(() => expect(pills()).toEqual(['notes.txt']));
      await user.click(screen.getByRole('button', { name: 'Remove notes.txt' }));
      expect(box()).toHaveFocus();
      await waitFor(() => expect(screen.queryByRole('list')).toBeNull());
    });

    it('does not move the focus of a finger to the text', async () => {
      const user = userEvent.setup();
      render(<ChatComposer defaultAttachments={[report]} />);
      await user.pointer({
        keys: '[TouchA]',
        target: screen.getByRole('button', { name: 'Remove report.pdf' }),
      });
      await waitFor(() => expect(pills()).toEqual([]));
      expect(box()).not.toHaveFocus();
    });

    it('takes pasted files, but not a paste of text', async () => {
      render(<ChatComposer accept="image/*" />);
      const paste = (files: File[], text = '') => {
        const event = createEvent.paste(box(), {
          clipboardData: { files, getData: () => text },
        });
        fireEvent(box(), event);
        return event.defaultPrevented;
      };
      const image = file('shot.png', 'image/png');
      expect(paste([], 'words')).toBe(false);
      // A picture of copied text, next to the text.
      expect(paste([image], 'words')).toBe(false);
      expect(pills()).toEqual([]);
      expect(paste([image])).toBe(true);
      // A copied file comes with its name.
      expect(paste([file('other.png', 'image/png')], 'other.png')).toBe(true);
      expect(pills()).toEqual(['shot.png', 'other.png']);
    });

    it('takes dropped files, and shows where', () => {
      render(<ChatComposer />);
      const dataTransfer = { types: ['Files'], files: [file('a.txt')] };
      fireEvent.dragEnter(box(), { dataTransfer });
      expect(form()).toHaveAttribute('data-dragging');
      expect(fireEvent.dragOver(box(), { dataTransfer })).toBe(false);
      fireEvent.dragLeave(form(), { dataTransfer, relatedTarget: document.body });
      expect(form()).not.toHaveAttribute('data-dragging');
      fireEvent.dragEnter(box(), { dataTransfer });
      fireEvent.drop(box(), { dataTransfer });
      expect(form()).not.toHaveAttribute('data-dragging');
      expect(pills()).toEqual(['a.txt']);
      expect(box()).toHaveFocus();
    });

    it('leaves dragged text to the text box', () => {
      render(<ChatComposer />);
      const dataTransfer = { types: ['text/plain'], files: [] };
      expect(fireEvent.dragOver(box(), { dataTransfer })).toBe(true);
      expect(form()).not.toHaveAttribute('data-dragging');
    });

    it('can do without attaching', () => {
      render(<ChatComposer attachable={false} />);
      expect(screen.queryByRole('button', { name: 'Attach file' })).toBeNull();
      expect(picker()).toBeNull();
      const dataTransfer = { types: ['Files'], files: [file('a.txt')] };
      expect(fireEvent.drop(box(), { dataTransfer })).toBe(true);
      expect(pills()).toEqual([]);
    });

    it('reads accept as a file input does', () => {
      const pdf = file('A.PDF', 'application/pdf');
      expect(accepts(pdf, undefined)).toBe(true);
      expect(accepts(pdf, '.pdf')).toBe(true);
      expect(accepts(pdf, 'image/*, application/pdf')).toBe(true);
      expect(accepts(pdf, 'image/*,.txt')).toBe(false);
    });

    it('holds hundreds', () => {
      const all = Array.from({ length: 200 }, (_, index) => ({
        id: `${index}`,
        name: `file-${index}.txt`,
      }));
      render(<ChatComposer defaultAttachments={all} />);
      expect(screen.getAllByRole('listitem')).toHaveLength(200);
    });
  });

  describe('disabled and read-only', () => {
    it('does nothing while disabled', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      render(
        <ChatComposer
          disabled
          defaultValue="a"
          defaultAttachments={[report]}
          onSend={onSend}
        />,
      );
      expect(box()).toBeDisabled();
      expect(attach()).toBeDisabled();
      expect(send()).toHaveAttribute('aria-disabled', 'true');
      expect(send()).toHaveAttribute('data-disabled');
      expect(screen.getByRole('button', { name: 'Remove report.pdf' })).toBeDisabled();
      await user.click(send());
      fireEvent.submit(form());
      fireEvent.drop(box(), { dataTransfer: { types: ['Files'], files: [file('a.txt')] } });
      expect(onSend).not.toHaveBeenCalled();
      expect(pills()).toEqual(['report.pdf']);
      await expectNoA11yViolations();
    });

    it('is disabled by a fieldset around it', () => {
      const onSend = vi.fn();
      render(
        <fieldset disabled>
          <ChatComposer defaultValue="a" onSend={onSend} />
        </fieldset>,
      );
      expect(box()).toBeDisabled();
      expect(attach()).toBeDisabled();
      expect(send()).toBeDisabled();
      fireEvent.submit(form());
      fireEvent.drop(box(), { dataTransfer: { types: ['Files'], files: [file('a.txt')] } });
      expect(onSend).not.toHaveBeenCalled();
      expect(pills()).toEqual([]);
    });

    it('keeps a file off the browser while nothing can be attached', async () => {
      const user = userEvent.setup();
      const dataTransfer = { types: ['Files'], files: [file('a.txt')] };
      const { rerender } = render(<ChatComposer disabled />);
      expect(fireEvent.dragOver(box(), { dataTransfer })).toBe(false);
      expect(fireEvent.drop(box(), { dataTransfer })).toBe(false);

      rerender(<ChatComposer onSend={() => new Promise<void>(() => {})} />);
      await user.type(box(), 'a{Enter}');
      expect(fireEvent.dragOver(box(), { dataTransfer })).toBe(false);
      expect(fireEvent.drop(box(), { dataTransfer })).toBe(false);
      expect(form()).not.toHaveAttribute('data-dragging');
      expect(pills()).toEqual([]);
    });

    it('sends what it holds while read-only, but changes nothing', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn(() => new Promise<void>(() => {}));
      render(
        <ChatComposer readOnly defaultValue="a" defaultAttachments={[report]} onSend={onSend} />,
      );
      await user.type(box(), 'b');
      expect(box()).toHaveValue('a');
      expect(attach()).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Remove report.pdf' })).toBeDisabled();
      await user.keyboard('{Enter}');
      expect(onSend).toHaveBeenCalledWith({ text: 'a', attachments: [report] });
    });
  });

  describe('as a form', () => {
    const attached = { ...report, file: file('report.pdf') };

    /** jsdom fires no `formdata` of its own; the browser tests read a real one. */
    const dataOf = () => {
      const data = new FormData(form());
      fireEvent(form(), Object.assign(new Event('formdata'), { formData: data }));
      return data;
    };

    it('has its text and files under their names', () => {
      render(
        <ChatComposer
          name="message"
          attachmentsName="files"
          defaultValue="Hi"
          defaultAttachments={[attached, { id: 'link', name: 'no-file' }]}
        />,
      );
      const data = dataOf();
      expect([...data.keys()]).toEqual(['message', 'files']);
      expect(data.get('message')).toBe('Hi');
      expect((data.get('files') as File).name).toBe('report.pdf');
    });

    it('returns to its defaults on reset', async () => {
      const onReset = vi.fn();
      const user = userEvent.setup();
      render(
        <ChatComposer
          defaultValue="Draft"
          defaultAttachments={[report]}
          formProps={{ onReset }}
        />,
      );
      await user.clear(box());
      await user.type(box(), 'other');
      await user.click(screen.getByRole('button', { name: 'Remove report.pdf' }));
      await waitFor(() => expect(pills()).toEqual([]));
      act(() => form().reset());
      expect(onReset).toHaveBeenCalled();
      expect(box()).toHaveValue('Draft');
      expect(pills()).toEqual(['report.pdf']);
    });

    it('keeps everything when the reset is cancelled', async () => {
      const user = userEvent.setup();
      render(<ChatComposer formProps={{ onReset: (event) => event.preventDefault() }} />);
      await user.type(box(), 'kept');
      act(() => form().reset());
      expect(box()).toHaveValue('kept');
    });

    it('lets onSubmit take over', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      const onSubmit = vi.fn((event) => event.preventDefault());
      render(<ChatComposer name="message" onSend={onSend} formProps={{ onSubmit }} />);
      await user.type(box(), 'a{Enter}');
      expect(onSubmit).toHaveBeenCalledOnce();
      expect(onSend).not.toHaveBeenCalled();
      expect(box()).toHaveValue('a');
    });

    it('runs a form action with the data, after which React resets it', async () => {
      const user = userEvent.setup();
      const sent: unknown[] = [];
      const action = async (data: FormData) => {
        sent.push(data.get('message'));
      };
      const onSend = vi.fn();
      render(
        <ChatComposer
          name="message"
          onSend={onSend}
          formProps={{ action }}
        />,
      );
      await user.type(box(), 'Hi{Enter}');
      await waitFor(() => expect(sent).toEqual(['Hi']));
      expect(onSend).toHaveBeenCalledOnce();
      await waitFor(() => expect(box()).toHaveValue(''));
    });

    it('asks for text where it is required', async () => {
      const user = userEvent.setup();
      const onSend = vi.fn();
      render(<ChatComposer required defaultAttachments={[report]} onSend={onSend} />);
      expect(box()).toBeRequired();
      await user.click(send());
      expect(onSend).not.toHaveBeenCalled();
      await user.type(box(), 'a{Enter}');
      expect(onSend).toHaveBeenCalledOnce();
    });
  });

  it('fades out a text that is sent, but not one that is typed away', async () => {
    // jsdom has no animations: give the text one that does not end.
    const animate = vi.fn(() => ({ finished: new Promise(() => {}), cancel() {} }));
    Object.assign(Element.prototype, { animate });
    try {
      const user = userEvent.setup();
      render(<ChatComposer />);
      const sent = () => document.querySelector('[data-sent]');
      await user.type(box(), 'ab');
      await user.clear(box());
      expect(sent()).toBeNull();
      await user.type(box(), 'Bye{Enter}');
      expect(sent()).toHaveTextContent('Bye');
      expect(sent()).toHaveAttribute('aria-hidden', 'true');
      expect(box()).toHaveAttribute('data-clearing');
      // Typing on takes its place at once.
      await user.type(box(), 'x');
      expect(sent()).toBeNull();
      expect(box()).not.toHaveAttribute('data-clearing');
    } finally {
      delete (Element.prototype as { animate?: unknown }).animate;
    }
  });
});
