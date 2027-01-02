import type { Editor } from '@tiptap/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import type { EditorUpload } from '../editor/types';
import {
  RichTextEditor,
  type RichTextEditorActions,
  type RichTextEditorProps,
} from './rich-text-editor';
import * as stories from './rich-text-editor.stories';

// jsdom lays nothing out, and ProseMirror asks where the caret is to scroll to it.
beforeAll(() => {
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
});

const text = () => screen.getByRole('textbox', { name: 'Text' });
const bold = () => screen.getByRole('button', { name: 'Bold' });

async function draw(props: Partial<RichTextEditorProps> = {}) {
  const user = userEvent.setup();
  const view = render(<RichTextEditor label="Text" name="body" {...props} />);
  await screen.findByRole('textbox', { name: 'Text' });
  const submitted = () => view.container.querySelector<HTMLInputElement>('input[name=body]')!.value;
  return { user, submitted, ...view };
}

describe('RichTextEditor', () => {
  it('adds no <style> element, which a Content Security Policy would refuse', async () => {
    render(<RichTextEditor label="Text" />);
    await screen.findByRole('textbox', { name: 'Text' });
    expect(document.querySelector('style[data-tiptap-style]')).toBeNull();
  });

  it('shows the Markdown formatted, under its label and helper', async () => {
    await draw({ defaultValue: '## Title\n\n**word**', helper: 'Help' });
    expect(text().querySelector('h2')).toHaveTextContent('Title');
    expect(text().querySelector('strong')).toHaveTextContent('word');
    expect(text()).toHaveAccessibleDescription('Help');
    expect(text()).toHaveAttribute('aria-multiline', 'true');
  });

  it('reports only what is edited, as Markdown', async () => {
    const onValueChange = vi.fn();
    const ref = createRef<HTMLElement>();
    const { user, submitted } = await draw({ defaultValue: '_word_', onValueChange, ref });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(submitted()).toBe('_word_');
    expect(ref.current).toBe(text());
    act(() => text().focus());
    await user.keyboard('{Control>}a{/Control}');
    await user.click(bold());
    await waitFor(() => expect(onValueChange).toHaveBeenLastCalledWith('***word***'));
    expect(submitted()).toBe('***word***');
    expect(bold()).toHaveAttribute('aria-pressed', 'true');
  });

  it('calls the drag handlers of the caller beside its own', async () => {
    const handlers = {
      onDragEnter: vi.fn(),
      onDragOver: vi.fn(),
      onDragLeave: vi.fn(),
      onDrop: vi.fn(),
    };
    const { container } = await draw(handlers);
    const card = container.querySelector('[data-rich-text-editor]')!;
    fireEvent.dragEnter(card);
    fireEvent.dragOver(card);
    fireEvent.dragLeave(card);
    fireEvent.drop(card);
    for (const handler of Object.values(handlers)) expect(handler).toHaveBeenCalledTimes(1);
  });

  it('names the box of a task without text from labels', async () => {
    await draw({ defaultValue: '- [ ] ', labels: { taskItem: 'Zadanie' } });
    expect(screen.getByRole('checkbox', { name: 'Zadanie' })).toBeInTheDocument();
  });

  it('puts what says the text is required or invalid on the text', async () => {
    const { container } = await draw({ 'aria-required': true, 'aria-invalid': true });
    const text = screen.getByRole('textbox');
    expect(text).toHaveAttribute('aria-required', 'true');
    expect(text).toHaveAttribute('aria-invalid', 'true');
    const card = container.querySelector('[data-rich-text-editor]')!;
    expect(card).not.toHaveAttribute('aria-required');
    expect(card).not.toHaveAttribute('aria-invalid');
  });

  it('takes a new value from outside without reporting it', async () => {
    const onValueChange = vi.fn();
    const { rerender } = await draw({ value: 'one', onValueChange });
    rerender(<RichTextEditor label="Text" value="**two**" onValueChange={onValueChange} />);
    await waitFor(() => expect(text()).toHaveTextContent('two'));
    expect(text().querySelector('strong')).toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps a value its parent refuses to change', async () => {
    const onValueChange = vi.fn();
    const { user, submitted } = await draw({ value: 'one', onValueChange });
    for (let time = 1; time <= 2; time++) {
      await user.click(screen.getByRole('button', { name: 'Numbered list' }));
      await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(time));
      await waitFor(() => expect(text().querySelector('ol')).toBeNull());
      expect(submitted()).toBe('one');
    }
    expect(onValueChange).toHaveBeenLastCalledWith('1. one');
  });

  it('shows the placeholder while empty', async () => {
    const { rerender, container } = await draw({ value: '', placeholder: 'Write' });
    expect(container.querySelector('[data-placeholder]')).toHaveTextContent('Write');
    rerender(<RichTextEditor label="Text" value="x" placeholder="Write" />);
    await waitFor(() => expect(container.querySelector('[data-placeholder]')).toBeNull());
  });

  it('is part of its form, and resets with it', async () => {
    const user = userEvent.setup();
    render(
      <form data-testid="form">
        <RichTextEditor label="Text" name="body" defaultValue="first" />
        <button type="reset">Reset</button>
      </form>,
    );
    await screen.findByRole('textbox', { name: 'Text' });
    const body = () => new FormData(screen.getByTestId<HTMLFormElement>('form')).get('body');
    await user.click(screen.getByRole('button', { name: 'Numbered list' }));
    await waitFor(() => expect(body()).toBe('1. first'));
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(body()).toBe('first'));
  });

  it('cannot be edited when read only', async () => {
    await draw({ readOnly: true, defaultValue: 'x' });
    expect(text()).toHaveAttribute('contenteditable', 'false');
    expect(text()).toHaveAttribute('aria-readonly', 'true');
    expect(text()).toHaveAttribute('tabindex', '0');
    expect(bold()).toHaveAttribute('data-disabled');
  });

  it('cannot be reached when disabled', async () => {
    await draw({ disabled: true });
    expect(text()).toHaveAttribute('aria-disabled', 'true');
    expect(text()).not.toHaveAttribute('tabindex');
  });

  it('marks an error', async () => {
    await draw({ error: 'Too short' });
    expect(text()).toHaveAttribute('aria-invalid', 'true');
    expect(text()).toHaveAccessibleDescription('Too short');
  });

  it('puts an uploaded image and file into the document', async () => {
    const onUpload: EditorUpload = async (file) => ({ url: `https://f.dev/${file.name}` });
    const { user, container, submitted } = await draw({ onUpload });
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    await user.upload(input, new File(['x'], 'a.png', { type: 'image/png' }));
    await waitFor(() => expect(submitted()).toContain('![a.png](https://f.dev/a.png)'));
    await user.upload(input, new File(['x'], 'b.pdf', { type: 'application/pdf' }));
    await waitFor(() => expect(submitted()).toContain('[b.pdf](https://f.dev/b.pdf)'));
    expect(submitted().indexOf('a.png')).toBeLessThan(submitted().indexOf('b.pdf'));
  });

  it('opens the picker and takes files from outside through actionsRef', async () => {
    const actions = createRef<RichTextEditorActions>();
    const onUpload = vi.fn<EditorUpload>(async (file) => ({ url: `https://f.dev/${file.name}` }));
    const { submitted, container } = await draw({ actionsRef: actions, onUpload });
    const click = vi.spyOn(container.querySelector<HTMLInputElement>('input[type=file]')!, 'click');
    actions.current!.openFilePicker();
    expect(click).toHaveBeenCalledOnce();
    act(() => actions.current!.addFiles([new File(['x'], 'a.png', { type: 'image/png' })]));
    await waitFor(() => expect(submitted()).toContain('![a.png](https://f.dev/a.png)'));
  });

  it('puts a file after the text of an editor nobody has been in', async () => {
    const actions = createRef<RichTextEditorActions>();
    const onUpload: EditorUpload = async (file) => ({ url: `https://f.dev/${file.name}` });
    const { submitted } = await draw({ actionsRef: actions, onUpload, defaultValue: 'Hi' });
    act(() =>
      actions.current!.addFiles([
        new File(['x'], 'a.pdf', { type: 'application/pdf' }),
        new File(['x'], 'b.pdf', { type: 'application/pdf' }),
      ]),
    );
    await waitFor(() =>
      expect(submitted()).toBe(
        'Hi\n\n[a.pdf](https://f.dev/a.pdf)\n\n[b.pdf](https://f.dev/b.pdf)',
      ),
    );
  });

  it('keeps the order of files put into the middle of typing', async () => {
    const actions = createRef<RichTextEditorActions>();
    const onUpload: EditorUpload = async (file) => ({ url: `https://f.dev/${file.name}` });
    const { submitted, container } = await draw({
      actionsRef: actions,
      onUpload,
      defaultValue: 'One two\n\nLast',
    });
    const { editor } = container.querySelector('.ProseMirror') as HTMLElement & { editor: Editor };
    act(() => void editor.chain().focus().setTextSelection(4).run());
    await waitFor(() => expect(editor.isFocused).toBe(true));
    const add = (...names: string[]) =>
      act(() => actions.current!.addFiles(names.map((name) => new File(['x'], name))));
    add('a.txt', 'b.txt');
    await waitFor(() => expect(submitted()).toContain('b.txt'));
    add('c.txt');
    await waitFor(() => expect(submitted()).toContain('c.txt'));
    const link = (name: string) => `[${name}](https://f.dev/${name})`;
    expect(submitted().split(/\n+/).filter((line) => line && line !== '&nbsp;')).toEqual([
      'One two',
      link('a.txt'),
      link('b.txt'),
      link('c.txt'),
      'Last',
    ]);
  });

  it('holds a file that arrives while it cannot be changed', async () => {
    let finish = () => {};
    const gate = new Promise<void>((resolve) => (finish = resolve));
    const onUpload: EditorUpload = async (file) => {
      await gate;
      return { url: `https://f.dev/${file.name}` };
    };
    const onValueChange = vi.fn();
    const props = { label: 'Text', name: 'body', onUpload, onValueChange };
    const { container, submitted, rerender } = await draw(props);
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    await userEvent.upload(input, new File(['x'], 'b.pdf', { type: 'application/pdf' }));
    rerender(<RichTextEditor {...props} readOnly />);
    await act(async () => finish());
    expect(submitted()).toBe('');
    expect(onValueChange).not.toHaveBeenCalled();
    rerender(<RichTextEditor {...props} />);
    await waitFor(() => expect(submitted()).toContain('[b.pdf](https://f.dev/b.pdf)'));
  });

  it.each(['disabled', 'readOnly'] as const)(
    'puts in every file it held while %s',
    async (state) => {
      let finish = () => {};
      const gate = new Promise<void>((resolve) => (finish = resolve));
      const onUpload: EditorUpload = async (file) => {
        await gate;
        return { url: `/${file.name}` };
      };
      const props = { label: 'Text', name: 'body', onUpload };
      const { container, submitted, rerender } = await draw({ ...props, defaultValue: 'Hi' });
      const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
      await userEvent.upload(
        input,
        ['a.pdf', 'b.pdf', 'c.pdf'].map((name) => new File(['x'], name)),
      );
      rerender(<RichTextEditor {...props} {...{ [state]: true }} />);
      await act(async () => finish());
      rerender(<RichTextEditor {...props} />);
      // In any order: that depends on where the caret is.
      await waitFor(() => {
        for (const name of ['a.pdf', 'b.pdf', 'c.pdf']) {
          expect(submitted()).toContain(`[${name}](/${name})`);
        }
      });
    },
  );

  it('takes no files through actionsRef while read only', async () => {
    const actions = createRef<RichTextEditorActions>();
    const onUpload = vi.fn<EditorUpload>(async () => null);
    await draw({ actionsRef: actions, onUpload, readOnly: true });
    act(() => actions.current!.addFiles([new File(['x'], 'a.txt')]));
    expect(onUpload).not.toHaveBeenCalled();
  });

  // Tiptap focuses at once there, in the middle of the command of the first tap.
  describe('on Android, before anybody has been in the text', () => {
    const android = () =>
      vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 14)');
    afterEach(() => vi.restoreAllMocks());

    it('ticks a task of a document that ends with a list', async () => {
      android();
      const { submitted } = await draw({ defaultValue: '- [ ] Ship it' });
      act(() => screen.getByRole('checkbox', { name: 'Ship it' }).click());
      await waitFor(() => expect(submitted()).toBe('- [x] Ship it'));
    });

    it.each([
      ['list', '- Ship it', '## Ship it'],
      ['table', '| a |\n| --- |\n| b |', '##'],
    ])('formats a document that ends with a %s', async (_, defaultValue, heading) => {
      android();
      const { user, submitted } = await draw({ defaultValue });
      await user.click(screen.getByRole('button', { name: 'Heading' }));
      await waitFor(() => expect(submitted()).toContain(heading));
    });
  });

  it('says nothing about a value until it is edited', async () => {
    const onValueChange = vi.fn();
    const { submitted } = await draw({ defaultValue: '* [ ] Ship it', onValueChange });
    act(() => text().focus());
    expect(onValueChange).not.toHaveBeenCalled();
    expect(submitted()).toBe('* [ ] Ship it');
  });

  describe('a document with a block and nothing typed in it', () => {
    const blocks = [
      ['Bulleted list', '-'],
      ['Numbered list', '1.'],
      ['Task list', '- [ ] '],
      ['Quote', '>'],
      ['Code block', '```\n\n```'],
    ] as const;

    it.each(blocks)('is not empty: %s', async (name, markdown) => {
      const onValueChange = vi.fn();
      const { user, submitted, container } = await draw({ placeholder: 'Say', onValueChange });
      expect(container.querySelector('[data-placeholder]')).not.toBeNull();
      await user.click(screen.getByRole('button', { name }));
      await waitFor(() => expect(submitted()).toBe(markdown));
      expect(onValueChange).toHaveBeenLastCalledWith(markdown);
      expect(container.querySelector('[data-placeholder]')).toBeNull();
      // Taken off again, the text is empty.
      await user.click(screen.getByRole('button', { name }));
      await waitFor(() => expect(submitted()).toBe(''));
      expect(container.querySelector('[data-placeholder]')).not.toBeNull();
    });

    it.each([
      ...blocks.map(([, markdown]) => markdown),
      '|     |     |\n| --- | --- |\n|     |     |',
      '- [ ] a\n- [ ] ',
    ])('is read back as it was written: %j', async (markdown) => {
      const onValueChange = vi.fn();
      const { submitted, container } = await draw({
        defaultValue: markdown,
        placeholder: 'Say',
        onValueChange,
      });
      expect(container.querySelector('[data-placeholder]')).toBeNull();
      const { editor } = text() as unknown as { editor: Editor };
      expect(() => editor.state.doc.check()).not.toThrow();
      // An edit and its undoing write the document anew.
      act(() => {
        editor.commands.insertContentAt(editor.state.doc.content.size, 'x');
      });
      await waitFor(() => expect(submitted()).not.toBe(markdown));
      act(() => {
        editor.commands.undo();
      });
      await waitFor(() => expect(submitted()).toBe(markdown));
    });
  });

  it('holds the buttons of the app inside the field', async () => {
    const { container } = await draw({ actions: <button type="button">Send</button> });
    expect(container.querySelector('[data-rich-text-editor]')).toContainElement(
      screen.getByRole('button', { name: 'Send' }),
    );
  });

  it('has accessible stories', () => expectStoriesAccessible(stories), 30_000);
});

describe('RichTextEditor toolbar="selection"', () => {
  const toolbar = () => screen.queryByRole('toolbar', { name: 'Formatting' });

  it('is there for selected text only, and formats it', async () => {
    const { user, submitted } = await draw({
      toolbar: 'selection',
      defaultValue: 'Some words',
      onUpload: async () => null,
    });
    expect(text()).toHaveAttribute('aria-keyshortcuts', 'Alt+F10');
    expect(toolbar()).toBeNull();
    // Not a click: ProseMirror asks jsdom where the pointer landed.
    act(() => text().focus());
    await user.keyboard('{Control>}a{/Control}');
    await screen.findByRole('toolbar', { name: 'Formatting' });
    expect(screen.queryByRole('button', { name: 'Attach file' })).toBeNull();
    await user.click(bold());
    await waitFor(() => expect(submitted()).toBe('**Some words**'));
    expect(toolbar()).not.toBeNull();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(toolbar()).toBeNull());
  });
});
