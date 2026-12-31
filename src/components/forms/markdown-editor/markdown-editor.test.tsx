import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { renderInShadow } from '../../../test/shadow';
import type { EditorSuggestion, EditorTrigger, EditorUpload } from '../editor/types';
import {
  MarkdownEditor,
  type MarkdownEditorActions,
  type MarkdownEditorProps,
} from './markdown-editor';
import * as stories from './markdown-editor.stories';

const people = [
  { id: 'ada', label: 'Ada Lovelace' },
  { id: 'alan', label: 'Alan Turing' },
];

function draw(props: Partial<MarkdownEditorProps> = {}) {
  const user = userEvent.setup();
  const view = render(<MarkdownEditor label="Text" mentions={people} {...props} />);
  return { user, ...view };
}
const text = () => screen.getByRole('textbox', { name: 'Text' }) as HTMLTextAreaElement;
const list = () => screen.queryByRole('listbox');
const options = () => screen.queryAllByRole('option').map((option) => option.textContent);

describe('MarkdownEditor', () => {
  it('is a textarea that reports what is typed', async () => {
    const onValueChange = vi.fn();
    const ref = createRef<HTMLTextAreaElement>();
    const { user } = draw({ onValueChange, ref, placeholder: 'Write' });
    await user.type(text(), 'Hi');
    expect(onValueChange).toHaveBeenLastCalledWith('Hi');
    expect(ref.current).toBe(text());
    expect(text()).toHaveAttribute('placeholder', 'Write');
  });

  it('formats with the toolbar and the keys', async () => {
    const { user } = draw({ defaultValue: 'word' });
    text().setSelectionRange(0, 4);
    await user.click(screen.getByRole('button', { name: 'Bold' }));
    expect(text()).toHaveValue('**word**');
    await user.click(text());
    text().setSelectionRange(2, 6);
    await user.keyboard('{Control>}i{/Control}');
    expect(text()).toHaveValue('**_word_**');
  });

  it('continues a list on Enter', async () => {
    const { user } = draw();
    await user.type(text(), '- one{Enter}two');
    expect(text()).toHaveValue('- one\n- two');
  });

  it('submits on Cmd+Enter', async () => {
    const onSubmit = vi.fn();
    const { user } = draw({ onSubmit });
    await user.type(text(), 'done{Meta>}{Enter}{/Meta}');
    expect(onSubmit).toHaveBeenCalledWith('done');
    expect(text()).toHaveValue('done');
  });

  it('offers people after @ and writes the mention', async () => {
    const { user } = draw();
    await user.type(text(), 'Hi @al');
    expect(list()).toHaveAccessibleName('People');
    expect(options()).toEqual(['ATAlan Turing']);
    expect(text()).toHaveAttribute('aria-activedescendant', screen.getByRole('option').id);
    await user.keyboard('{Enter}');
    expect(text()).toHaveValue('Hi [@Alan Turing](mention:alan) ');
    await waitFor(() => expect(list()).not.toBeInTheDocument());
    expect(text()).not.toHaveAttribute('aria-controls');
  });

  it('moves through the list with the arrows', async () => {
    const { user } = draw();
    await user.type(text(), '@{ArrowDown}{Tab}');
    expect(text()).toHaveValue('[@Alan Turing](mention:alan) ');
  });

  it('closes the list on Escape and keeps the key from what is around', async () => {
    const around = vi.fn();
    const user = userEvent.setup();
    render(
      <div onKeyDown={(event) => event.key === 'Escape' && around()}>
        <MarkdownEditor label="Text" mentions={people} />
      </div>,
    );
    await user.type(text(), '@a{Escape}');
    await waitFor(() => expect(list()).not.toBeInTheDocument());
    expect(around).not.toHaveBeenCalled();
    await user.keyboard('d');
    expect(list()).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(around).toHaveBeenCalledOnce();
  });

  it('asks for mentions as they are typed, and shows that they are coming', async () => {
    const onMentionQueryChange = vi.fn();
    const user = userEvent.setup();
    const props = { label: 'Text', onMentionQueryChange, filterMentions: false };
    const { rerender } = render(<MarkdownEditor {...props} mentionsLoading />);
    await user.type(text(), '@zz');
    expect(onMentionQueryChange).toHaveBeenLastCalledWith('zz');
    expect(list()).toHaveTextContent('Searching…');
    rerender(<MarkdownEditor {...props} mentions={people} />);
    expect(options()).toEqual(['ALAda Lovelace', 'ATAlan Turing']);
    await user.keyboard('{Escape}');
    expect(onMentionQueryChange).toHaveBeenLastCalledWith(null);
  });

  it('runs a command of the / menu', async () => {
    const { user } = draw();
    await user.type(text(), 'Title /head');
    expect(list()).toHaveAccessibleName('Commands');
    await user.keyboard('{Enter}');
    expect(text()).toHaveValue('# Title ');
  });

  it('takes your own commands', async () => {
    const onSelect = vi.fn();
    const { user } = draw({
      commands: [{ id: 'sign', label: 'Signature', insert: 'Regards', onSelect }],
    });
    await user.type(text(), '/sign{Enter}');
    expect(text()).toHaveValue('Regards');
    expect(onSelect).toHaveBeenCalled();
  });

  it('can be without the / menu', async () => {
    const { user } = draw({ commands: false });
    await user.type(text(), '/head');
    expect(list()).not.toBeInTheDocument();
  });

  it('does not open a list for a caret that only arrives', async () => {
    draw({ defaultValue: 'see /table' });
    text().focus();
    fireEvent.select(text(), { target: { selectionStart: 10, selectionEnd: 10 } });
    expect(list()).not.toBeInTheDocument();
  });

  it('uploads files and puts their links into the text', async () => {
    const onUploadingChange = vi.fn();
    const onUpload = vi.fn<EditorUpload>(async (file) => ({ url: `https://f.dev/${file.name}` }));
    const { user, container } = draw({ onUpload, onUploadingChange });
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    await user.upload(input, new File(['x'], 'a (1).png', { type: 'image/png' }));
    await waitFor(() =>
      expect(text().value).toContain('![a (1).png](https://f.dev/a%20%281%29.png)'),
    );
    expect(onUploadingChange.mock.calls).toEqual([[true], [false]]);
    await waitFor(() => expect(screen.queryByRole('list', { name: 'Uploads' })).toBeNull(), {
      timeout: 3000,
    });
  });

  it('keeps every file of uploads that end together while the focus is elsewhere', async () => {
    let finish = () => {};
    const gate = new Promise<void>((resolve) => (finish = resolve));
    const onUpload: EditorUpload = async (file) => {
      await gate;
      return { url: `/${file.name}` };
    };
    const onValueChange = vi.fn();
    const { user, container } = draw({ onUpload, onValueChange, defaultValue: 'Hi' });
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    await user.upload(input, [new File(['x'], 'a.txt'), new File(['x'], 'b.txt')]);
    text().setSelectionRange(2, 2);
    act(() => text().blur());
    await act(async () => finish());
    expect(text().value).toMatch(/^Hi\n\n\[a\.txt\]\(\/a\.txt\)\n\n\[b\.txt\]\(\/b\.txt\)\s*$/);
    expect(onValueChange).toHaveBeenLastCalledWith(text().value);
    expect(text()).not.toHaveFocus();
  });

  it('offers a retry when an upload fails', async () => {
    let fail = true;
    const onUpload: EditorUpload = async (file) => {
      if (fail) throw new Error('no');
      return { url: `https://f.dev/${file.name}`, name: 'Report' };
    };
    const { user, container } = draw({ onUpload });
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    await user.upload(input, new File(['x'], 'r.pdf', { type: 'application/pdf' }));
    fail = false;
    await user.click(await screen.findByRole('button', { name: 'Retry r.pdf' }));
    await waitFor(() => expect(text().value).toContain('[Report](https://f.dev/r.pdf)'));
  });

  it('cancels an upload, and aborts what is left when it goes away', async () => {
    const signals: AbortSignal[] = [];
    const onUpload: EditorUpload = (_file, { signal }) => {
      signals.push(signal);
      return new Promise(() => {});
    };
    const { user, container, unmount } = draw({ onUpload });
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    await user.upload(input, [new File(['x'], 'a.txt'), new File(['x'], 'b.txt')]);
    await user.click(screen.getByRole('button', { name: 'Cancel upload of a.txt' }));
    expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
    unmount();
    expect(signals[1]!.aborted).toBe(true);
  });

  it('offers no retry while it cannot be changed', async () => {
    const onUploadingChange = vi.fn();
    const onUpload: EditorUpload = async () => {
      throw new Error('no');
    };
    const props = { label: 'Text', onUpload, onUploadingChange };
    const { container, rerender } = render(<MarkdownEditor {...props} />);
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    await userEvent.upload(input, new File(['x'], 'r.pdf', { type: 'application/pdf' }));
    await screen.findByRole('button', { name: 'Retry r.pdf' });
    rerender(<MarkdownEditor {...props} readOnly />);
    expect(screen.queryByRole('button', { name: 'Retry r.pdf' })).not.toBeInTheDocument();
    // It can still be taken away.
    expect(screen.getByRole('button', { name: 'Remove r.pdf' })).toBeEnabled();
    expect(onUploadingChange).toHaveBeenLastCalledWith(false);
  });

  it('says that nothing is uploading any more when it goes away', async () => {
    const onUploadingChange = vi.fn();
    const onUpload: EditorUpload = () => new Promise(() => {});
    const { user, container, unmount } = draw({ onUpload, onUploadingChange });
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    await user.upload(input, new File(['x'], 'a.txt'));
    expect(onUploadingChange.mock.calls).toEqual([[true]]);
    unmount();
    expect(onUploadingChange.mock.calls).toEqual([[true], [false]]);
  });

  it.each(['disabled', 'readOnly'] as const)(
    'holds a file that arrives while it is %s until it can be changed',
    async (state) => {
      let finish = () => {};
      const gate = new Promise<void>((resolve) => (finish = resolve));
      const onUpload: EditorUpload = async (file) => {
        await gate;
        return { url: `/${file.name}` };
      };
      const onValueChange = vi.fn();
      const onUploadingChange = vi.fn();
      const props = { label: 'Text', onUpload, onValueChange, onUploadingChange };
      const { container, rerender } = render(<MarkdownEditor {...props} defaultValue="Hi" />);
      const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
      await userEvent.upload(input, new File(['x'], 'a.txt'));
      rerender(<MarkdownEditor {...props} {...{ [state]: true }} />);
      await act(async () => finish());
      expect(text()).toHaveValue('Hi');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onUploadingChange).toHaveBeenLastCalledWith(true);
      rerender(<MarkdownEditor {...props} />);
      await waitFor(() => expect(text().value).toContain('[a.txt](/a.txt)'));
      expect(onValueChange).toHaveBeenCalledOnce();
      expect(onUploadingChange).toHaveBeenLastCalledWith(false);
    },
  );

  /** Sends `names` at once, and lets them all arrive while the editor cannot be changed. */
  async function held(
    names: string[],
    state: 'disabled' | 'readOnly',
    props: Partial<MarkdownEditorProps> = {},
  ) {
    let finish = () => {};
    const gate = new Promise<void>((resolve) => (finish = resolve));
    const onUpload: EditorUpload = async (file) => {
      await gate;
      return { url: `/${file.name}` };
    };
    const given = { label: 'Text', onUpload, ...props };
    const view = render(<MarkdownEditor {...given} />);
    const input = view.container.querySelector<HTMLInputElement>('input[type=file]')!;
    await userEvent.upload(
      input,
      names.map((name) => new File(['x'], name)),
    );
    view.rerender(<MarkdownEditor {...given} {...{ [state]: true }} />);
    await act(async () => finish());
    return { unlock: () => view.rerender(<MarkdownEditor {...given} />) };
  }
  const links = (names: string[]) => names.map((name) => `[${name}](/${name})`).join('\n\n');

  it.each([
    ['disabled', ['a.txt', 'b.txt']],
    ['readOnly', ['a.txt', 'b.txt']],
    ['disabled', ['a.txt', 'b.txt', 'c.txt']],
    ['readOnly', ['a.txt', 'b.txt', 'c.txt']],
  ] as const)('puts in every file it held while %s: %j', async (state, names) => {
    const onValueChange = vi.fn();
    const { unlock } = await held([...names], state, { defaultValue: 'Hi', onValueChange });
    unlock();
    await waitFor(() => expect(text()).toHaveValue(`Hi\n\n${links([...names])}\n`));
    expect(onValueChange).toHaveBeenLastCalledWith(text().value);
  });

  it('shows a file it holds as sent in full', async () => {
    await held(['a.txt'], 'readOnly');
    expect(screen.getByRole('progressbar', { name: 'a.txt' })).toHaveAttribute(
      'aria-valuenow',
      '100',
    );
  });

  it('puts in every held file of a controlled value', async () => {
    const names = ['a.txt', 'b.txt', 'c.txt'];
    let finish = () => {};
    const gate = new Promise<void>((resolve) => (finish = resolve));
    const onUpload: EditorUpload = async (file) => {
      await gate;
      return { url: `/${file.name}` };
    };
    function Controlled({ readOnly }: { readOnly?: boolean }) {
      const [value, setValue] = useState('Hi');
      return (
        <MarkdownEditor
          label="Text"
          value={value}
          onValueChange={setValue}
          onUpload={onUpload}
          readOnly={readOnly}
        />
      );
    }
    const { container, rerender } = render(<Controlled />);
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    await userEvent.upload(
      input,
      names.map((name) => new File(['x'], name)),
    );
    rerender(<Controlled readOnly />);
    await act(async () => finish());
    rerender(<Controlled />);
    await waitFor(() => expect(text()).toHaveValue(`Hi\n\n${links(names)}\n`));
  });

  it('puts in every held file once while the focus is in the text', async () => {
    const names = ['a.txt', 'b.txt'];
    const { unlock } = await held(names, 'readOnly', { defaultValue: 'Hi' });
    act(() => text().focus());
    text().setSelectionRange(2, 2);
    unlock();
    await waitFor(() => expect(text()).toHaveValue(`Hi\n\n${links(names)}\n`));
    await act(async () => {});
    expect(text()).toHaveValue(`Hi\n\n${links(names)}\n`);
  });

  it('does not put in a held file that was taken away', async () => {
    const { unlock } = await held(['a.txt', 'b.txt'], 'readOnly', { defaultValue: 'Hi' });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel upload of a.txt' }));
    unlock();
    await waitFor(() => expect(text()).toHaveValue(`Hi\n\n${links(['b.txt'])}\n`));
  });

  it('says everything about its uploads with its labels', async () => {
    const labels = {
      uploads: 'Pliki',
      uploading: 'Wysyłanie',
      uploadFailed: 'Nie udało się',
      uploadProgress: (percent: number, sent: string, total: string) =>
        `${percent}%: ${sent} z ${total}`,
      cancelUpload: (name: string) => `Przerwij ${name}`,
      removeUpload: (name: string) => `Usuń ${name}`,
      retryUpload: (name: string) => `Ponów ${name}`,
      uploaded: 'Wysłano',
      filesAdded: (names: string[]) => `Dodano ${names.join(', ')}`,
      filesRemoved: (names: string[]) => `Usunięto ${names.join(', ')}`,
      filesUploaded: (names: string[]) => `Gotowe ${names.join(', ')}`,
      filesFailed: (names: string[]) => `Błąd ${names.join(', ')}`,
    };
    const sending = new Map<string, Parameters<EditorUpload>[1]>();
    const ends = new Map<string, { done: () => void; fail: () => void }>();
    const onUpload: EditorUpload = (file, options) =>
      new Promise((resolve, reject) => {
        sending.set(file.name, options);
        ends.set(file.name, {
          done: () => resolve({ url: `/${file.name}` }),
          fail: () => reject(new Error('no')),
        });
      });
    const { user, container } = draw({ labels, onUpload });
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    const said = () => screen.getByRole('list', { name: 'Pliki' }).nextElementSibling;
    const files = ['a.txt', 'b.txt', 'c.txt'].map((name) => new File(['x'.repeat(100)], name));
    await user.upload(input, files);
    await waitFor(() => expect(said()).toHaveTextContent('Dodano a.txt, b.txt, c.txt'));
    act(() => sending.get('a.txt')!.onProgress(50));
    expect(await screen.findByText('50%: 50 B z 100 B')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Przerwij a.txt' }));
    await waitFor(() => expect(said()).toHaveTextContent('Usunięto a.txt'));
    await act(async () => ends.get('b.txt')!.fail());
    await waitFor(() => expect(said()).toHaveTextContent('Błąd b.txt'));
    expect(screen.getByRole('button', { name: 'Ponów b.txt' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Usuń b.txt' })).toBeInTheDocument();
    await act(async () => ends.get('c.txt')!.done());
    await waitFor(() => expect(said()).toHaveTextContent('Gotowe c.txt'));
    expect(screen.getByRole('img', { name: 'Wysłano' })).toBeInTheDocument();
  });

  it('switches to a preview and back', async () => {
    const { user } = draw({ defaultValue: 'x', renderPreview: (value) => <b>{value}!</b> });
    await user.click(screen.getByRole('tab', { name: 'Preview' }));
    expect(screen.getByRole('group', { name: 'Preview' })).toHaveTextContent('x!');
    await user.click(screen.getByRole('tab', { name: 'Write' }));
    expect(text()).toHaveValue('x');
  });

  it('is part of its form, and resets with it', async () => {
    const user = userEvent.setup();
    render(
      <form data-testid="form">
        <MarkdownEditor label="Text" name="body" defaultValue="first" />
        <button type="reset">Reset</button>
      </form>,
    );
    await user.type(text(), ' more');
    const form = screen.getByTestId<HTMLFormElement>('form');
    expect(new FormData(form).get('body')).toBe('first more');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await act(async () => {});
    expect(text()).toHaveValue('first');
  });

  it('cannot be changed when read only or disabled', async () => {
    const { user, rerender } = draw({ readOnly: true, defaultValue: 'x' });
    await user.type(text(), 'y');
    expect(text()).toHaveValue('x');
    expect(screen.getByRole('button', { name: 'Bold' })).toHaveAttribute('data-disabled');
    rerender(<MarkdownEditor label="Text" disabled />);
    expect(text()).toBeDisabled();
  });

  it('shows the error and marks the text', () => {
    draw({ error: 'Too short' });
    expect(text()).toHaveAttribute('aria-invalid', 'true');
    expect(text()).toHaveAccessibleDescription('Too short');
  });

  it('has accessible stories', () => expectStoriesAccessible(stories), 30_000);
});

const emoji: EditorTrigger = {
  character: ':',
  label: 'Emoji',
  minQuery: 1,
  items: [
    { id: 'smile', label: 'smile', icon: '😄', insert: '😄' },
    { id: 'rocket', label: 'rocket', keywords: ['ship'], insert: '🚀' },
  ],
};

const issue = (id: string, label: string): EditorSuggestion => ({
  id,
  label,
  insert: `[#${id}](/issues/${id})`,
});

/** A search that answers when the test says so. */
function slowSearch() {
  const asked: { query: string; signal: AbortSignal; answer: (ids: string[]) => Promise<void> }[] =
    [];
  const items = vi.fn(
    (query: string, { signal }: { signal: AbortSignal }) =>
      new Promise<EditorSuggestion[]>((resolve) => {
        asked.push({
          query,
          signal,
          answer: (ids) => act(async () => resolve(ids.map((id) => issue(id, `Issue ${id}`)))),
        });
      }),
  );
  const trigger: EditorTrigger = { character: '#', label: 'Issues', items };
  return { asked, trigger, items };
}

describe('MarkdownEditor lists of your own', () => {
  it('matches an array and puts in what the row says', async () => {
    const { user } = draw({ triggers: [emoji] });
    await user.type(text(), 'Go :');
    expect(list()).not.toBeInTheDocument();
    await user.keyboard('shi');
    expect(list()).toHaveAccessibleName('Emoji');
    expect(options()).toEqual(['rocket']);
    await expectNoA11yViolations();
    await user.keyboard('{Enter}');
    expect(text()).toHaveValue('Go 🚀 ');
    await waitFor(() => expect(list()).not.toBeInTheDocument());
  });

  it('asks a function, says it is searching and drops answers that are late', async () => {
    const { asked, trigger } = slowSearch();
    const { user } = draw({ triggers: [trigger] });
    await user.type(text(), '#1');
    expect(asked.map((one) => one.query)).toEqual(['', '1']);
    expect(asked[0]!.signal.aborted).toBe(true);
    expect(list()).toHaveTextContent('Searching…');
    await asked[1]!.answer(['12', '13']);
    await asked[0]!.answer(['99']);
    expect(options()).toEqual(['Issue 12', 'Issue 13']);
    // The rows of the last answer stay while the next one is looked for.
    await user.keyboard('3');
    expect(options()).toEqual(['Issue 12', 'Issue 13']);
    await asked[2]!.answer(['13']);
    await waitFor(() => expect(options()).toEqual(['Issue 13']));
    await user.keyboard('{Tab}');
    expect(text()).toHaveValue('[#13](/issues/13) ');
    await waitFor(() => expect(list()).not.toBeInTheDocument());
  });

  it('closes when nothing is found, and stays closed until something is', async () => {
    const { asked, trigger } = slowSearch();
    const { user } = draw({ triggers: [trigger] });
    await user.type(text(), '#x');
    await asked.at(-1)!.answer([]);
    await waitFor(() => expect(list()).not.toBeInTheDocument());
    await user.keyboard('y');
    expect(list()).not.toBeInTheDocument();
    await asked.at(-1)!.answer(['1']);
    expect(options()).toEqual(['Issue 1']);
  });

  it('takes an answer at once, and survives a search that fails', async () => {
    const items = vi.fn((query: string) => {
      if (query === 'x') return Promise.reject(new Error('offline'));
      return [issue('1', 'One')];
    });
    const { user } = draw({ triggers: [{ character: '#', label: 'Issues', items }] });
    await user.type(text(), '#');
    expect(options()).toEqual(['One']);
    await user.keyboard('x');
    await waitFor(() => expect(list()).not.toBeInTheDocument());
    expect(text()).toHaveValue('#x');
  });

  it('does not ask again after Escape, or once the caret has left', async () => {
    const { asked, trigger, items } = slowSearch();
    const { user } = draw({ triggers: [trigger] });
    await user.type(text(), '#{Escape}');
    expect(asked[0]!.signal.aborted).toBe(true);
    await user.keyboard('1');
    expect(items).toHaveBeenCalledTimes(1);
    await user.keyboard(' x');
    expect(items).toHaveBeenCalledTimes(1);
  });

  it('lets an array of triggers be new with every render', async () => {
    const { asked, items } = slowSearch();
    const props = () => ({
      label: 'Text',
      triggers: [{ character: '#', label: 'Issues', items: items.bind(null) }],
    });
    const user = userEvent.setup();
    const { rerender } = render(<MarkdownEditor {...props()} />);
    await user.type(text(), '#');
    rerender(<MarkdownEditor {...props()} />);
    expect(asked).toHaveLength(1);
    expect(asked[0]!.signal.aborted).toBe(false);
  });

  it('stops the search when the editor goes away', async () => {
    const { asked, trigger } = slowSearch();
    const { user, unmount } = draw({ triggers: [trigger] });
    await user.type(text(), '#');
    unmount();
    expect(asked[0]!.signal.aborted).toBe(true);
  });
});

describe('MarkdownEditor actionsRef', () => {
  const picker = () => document.querySelector<HTMLInputElement>('input[type=file]')!;

  it('opens the file picker from outside', () => {
    const actions = createRef<MarkdownEditorActions>();
    draw({ actionsRef: actions, onUpload: async () => null });
    const click = vi.spyOn(picker(), 'click');
    actions.current!.openFilePicker();
    expect(click).toHaveBeenCalledOnce();
  });

  it.each([{ disabled: true }, { readOnly: true }])('opens none while %o', (props) => {
    const actions = createRef<MarkdownEditorActions>();
    draw({ actionsRef: actions, onUpload: async () => null, ...props });
    const click = vi.spyOn(picker(), 'click');
    actions.current!.openFilePicker();
    expect(click).not.toHaveBeenCalled();
  });

  it('does nothing in an editor that takes no files', () => {
    const actions = createRef<MarkdownEditorActions>();
    draw({ actionsRef: actions });
    expect(() => actions.current!.openFilePicker()).not.toThrow();
    expect(() => actions.current!.addFiles([new File(['x'], 'a.txt')])).not.toThrow();
  });

  it('takes files from outside as it takes pasted ones, `accept` included', async () => {
    const actions = createRef<MarkdownEditorActions>();
    const onUpload = vi.fn<EditorUpload>(async (file) => ({ url: `/${file.name}` }));
    draw({ actionsRef: actions, onUpload, accept: 'image/*', defaultValue: 'Hi' });
    act(() =>
      actions.current!.addFiles([
        new File(['x'], 'a.png', { type: 'image/png' }),
        new File(['x'], 'b.pdf', { type: 'application/pdf' }),
      ]),
    );
    // After the text, though nobody has been in the field.
    await waitFor(() => expect(text().value.trimEnd()).toBe('Hi\n\n![a.png](/a.png)'));
    expect(onUpload).toHaveBeenCalledOnce();
  });

  it.each([{ disabled: true }, { readOnly: true }])('takes no files while %o', (props) => {
    const actions = createRef<MarkdownEditorActions>();
    const onUpload = vi.fn<EditorUpload>(async () => null);
    draw({ actionsRef: actions, onUpload, ...props });
    act(() => actions.current!.addFiles([new File(['x'], 'a.txt')]));
    expect(onUpload).not.toHaveBeenCalled();
  });
});

describe('MarkdownEditor actions', () => {
  const row = () => document.querySelector('[data-editor-actions]');

  it('holds the buttons of the app inside the field, after the text', async () => {
    const send = vi.fn();
    const { user, container } = draw({ actions: <button onClick={send}>Send</button> });
    const button = screen.getByRole('button', { name: 'Send' });
    expect(container.querySelector('[data-markdown-editor]')).toContainElement(button);
    expect(text().compareDocumentPosition(button)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    await user.click(button);
    expect(send).toHaveBeenCalledOnce();
  });

  it.each([undefined, null, false, ''])('makes no row for %o', (actions) => {
    draw({ actions });
    expect(row()).toBeNull();
  });

  it('keeps them while previewing', async () => {
    const { user } = draw({
      actions: <button>Send</button>,
      renderPreview: (value) => <p>{value}</p>,
    });
    await user.click(screen.getByRole('tab', { name: 'Preview' }));
    expect(screen.getByRole('button', { name: 'Send' })).toBeVisible();
  });

  it('removes the row with the last of them', async () => {
    const view = render(<MarkdownEditor aria-label="Text" actions={<button>Send</button>} />);
    view.rerender(<MarkdownEditor aria-label="Text" actions={null} />);
    await waitFor(() => expect(row()).toBeNull());
  });
});

describe('MarkdownEditor toolbar="selection"', () => {
  const toolbar = () => screen.queryByRole('toolbar', { name: 'Formatting' });
  const field = () => text();

  /** Selects as a user would: jsdom has no pointer selection of its own. */
  function select(start: number, end: number) {
    const element = field();
    act(() => element.focus());
    element.setSelectionRange(start, end);
    fireEvent.select(element);
  }

  const selection = (props: Partial<MarkdownEditorProps> = {}) =>
    draw({ toolbar: 'selection', defaultValue: 'Some words here', ...props });

  it('is there for selected text only', async () => {
    selection();
    expect(toolbar()).toBeNull();
    select(2, 2);
    expect(toolbar()).toBeNull();
    select(0, 4);
    expect(await screen.findByRole('toolbar', { name: 'Formatting' })).toHaveAttribute(
      'aria-controls',
      field().id,
    );
    expect(field()).toHaveFocus();
    select(4, 4);
    await waitFor(() => expect(toolbar()).toBeNull());
  });

  it('formats the selection and leaves it selected', async () => {
    const onValueChange = vi.fn();
    const { user } = selection({ onValueChange });
    select(0, 4);
    await user.click(await screen.findByRole('button', { name: 'Bold' }));
    expect(onValueChange).toHaveBeenLastCalledWith('**Some** words here');
    expect(field()).toHaveFocus();
    expect(toolbar()).not.toBeNull();
  });

  it('leaves out what would take the place of the selection', async () => {
    selection({ mentions: [{ id: 'ada', label: 'Ada' }], onUpload: async () => null });
    select(0, 4);
    await screen.findByRole('toolbar');
    expect(screen.queryByRole('button', { name: 'Attach file' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mention a person' })).toBeNull();
  });

  it('is reached with Alt+F10 and left with Escape, which then puts it away', async () => {
    const outside = vi.fn();
    const user = userEvent.setup();
    render(
      <div onKeyDown={outside}>
        <MarkdownEditor aria-label="Text" toolbar="selection" defaultValue="Some words here" />
      </div>,
    );
    expect(field()).toHaveAttribute('aria-keyshortcuts', 'Alt+F10');
    select(0, 4);
    await screen.findByRole('toolbar');
    await user.keyboard('{Alt>}{F10}{/Alt}');
    expect(screen.getByRole('button', { name: 'Heading' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Bold' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(field()).toHaveFocus();
    expect(toolbar()).not.toBeNull();

    outside.mockClear();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(toolbar()).toBeNull());
    // Not the dialog around it as well.
    expect(outside).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(outside).toHaveBeenCalled();
    // Alt+F10 asks for it again.
    await user.keyboard('{Alt>}{F10}{/Alt}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Heading' })).toHaveFocus());
  });

  it('goes back to the text on Tab, and away when focus leaves the editor', async () => {
    const user = userEvent.setup();
    render(
      <>
        <MarkdownEditor aria-label="Text" toolbar="selection" defaultValue="Some words here" />
        <button type="button">Elsewhere</button>
      </>,
    );
    select(0, 4);
    await screen.findByRole('toolbar');
    await user.keyboard('{Alt>}{F10}{/Alt}');
    await user.tab();
    expect(field()).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
    await waitFor(() => expect(toolbar()).toBeNull());
  });

  it('keeps out of the way while the pointer is down', async () => {
    selection();
    select(0, 4);
    await screen.findByRole('toolbar');
    fireEvent.pointerDown(field(), { button: 0 });
    await waitFor(() => expect(toolbar()).toBeNull());
    fireEvent.pointerUp(window);
    expect(await screen.findByRole('toolbar')).toBeInTheDocument();
  });

  it.each([{ readOnly: true }, { disabled: true }])('is not there while %o', async (props) => {
    selection(props);
    fireEvent.focus(field());
    fireEvent.select(field(), { target: { selectionStart: 0, selectionEnd: 4 } });
    expect(toolbar()).toBeNull();
  });

  it('is accessible while it is there', async () => {
    selection();
    select(0, 4);
    await screen.findByRole('toolbar');
    await expectNoA11yViolations();
  });
});

describe('MarkdownEditor in a shadow root', () => {
  it('shows the toolbar by a selection made there', async () => {
    const view = renderInShadow(
      <MarkdownEditor aria-label="Text" toolbar="selection" defaultValue="Some words here" />,
    );
    const field = view.getByRole<HTMLTextAreaElement>('textbox');
    act(() => field.focus());
    field.setSelectionRange(0, 4);
    act(() => void document.dispatchEvent(new Event('selectionchange')));
    expect(await screen.findByRole('toolbar', { name: 'Formatting' })).toBeInTheDocument();
  });

  it('keeps the place of the caret when its text is replaced', async () => {
    const editor = (value: string, onValueChange: (value: string) => void = () => {}) => (
      <MarkdownEditor label="Text" value={value} onValueChange={onValueChange} />
    );
    function Held({ replaced }: { replaced?: string }) {
      const [value, setValue] = useState('hello world');
      return editor(replaced ?? value, setValue);
    }
    const view = renderInShadow(<Held />);
    const field = view.getByRole('textbox', { name: 'Text' }) as HTMLTextAreaElement;
    await userEvent.type(field, ',', { initialSelectionStart: 5, initialSelectionEnd: 5 });
    expect(field).toHaveValue('hello, world');
    view.rerender(<Held replaced="XX hello, world" />);
    expect(field.selectionStart).toBe(9);
  });

  it('keeps the selection of someone in the text when an upload ends', async () => {
    let finish = () => {};
    const gate = new Promise<void>((resolve) => (finish = resolve));
    const onUpload: EditorUpload = async (file) => {
      await gate;
      return { url: `/${file.name}` };
    };
    const view = renderInShadow(
      <MarkdownEditor label="Text" defaultValue="Hello" onUpload={onUpload} />,
    );
    const field = view.getByRole('textbox', { name: 'Text' }) as HTMLTextAreaElement;
    const root = field.getRootNode() as ShadowRoot;
    await userEvent.upload(
      root.querySelector<HTMLInputElement>('input[type=file]')!,
      new File(['x'], 'a.txt'),
    );
    act(() => field.focus());
    field.setSelectionRange(1, 4);
    await act(async () => finish());
    await waitFor(() => expect(field.value).toContain('[a.txt](/a.txt)'));
    expect(field.selectionStart).toBe(1);
  });
});
