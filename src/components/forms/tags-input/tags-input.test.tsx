import { Dialog } from '@base-ui/react/dialog';
import { Form } from '@base-ui/react/form';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { renderInShadow } from '../../../test/shadow';
import { Field, Form as LurtForm } from '../field';
import { TagsInput, type TagsInputProps } from './tags-input';
import * as stories from './tags-input.stories';

const input = () => document.querySelector<HTMLInputElement>('[data-tags-field] input')!;
/** The tags that are there, not those on their way out. */
const tags = () =>
  [...document.querySelectorAll('[data-tag-value]:not([data-leaving]) [data-slot=tag]')].map(
    (tag) => tag.textContent,
  );
const x = (name: string) => screen.getByRole('button', { name: `Remove ${name}` });
const announcement = () => document.querySelector('[data-tags-announcement]')!.textContent;

function setup(props: TagsInputProps = {}) {
  const user = userEvent.setup();
  const view = render(<TagsInput label="Topics" {...props} />);
  return { user, ...view };
}

describe('TagsInput', () => {
  it('names the input and the group by the label, and each X by its tag', () => {
    setup({ helper: 'Press Enter to add a tag.', defaultValue: ['Design', 'Web'] });
    expect(screen.getByRole('group', { name: 'Topics' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Topics' })).toHaveAccessibleDescription(
      'Design, Web Press Enter to add a tag.',
    );
    expect(x('Design')).toBeInTheDocument();
    expect(x('Web')).toBeInTheDocument();
  });

  it('takes an aria-label where there is no label', () => {
    render(<TagsInput aria-label="Keywords" />);
    expect(screen.getByRole('textbox', { name: 'Keywords' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Keywords' })).toBeInTheDocument();
  });

  it('shows the placeholder of the design, and keeps it hidden behind tags', async () => {
    const { user } = setup();
    expect(input()).toHaveAttribute('placeholder', 'Add tags…');
    expect(input()).not.toHaveAttribute('data-has-tags');
    await user.type(input(), 'Web{Enter}');
    expect(input()).toHaveAttribute('data-has-tags');
  });

  it('adds what is typed on Enter, trimmed, and announces it', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ onValueChange });
    await user.type(input(), '  Design  {Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['Design']);
    expect(tags()).toEqual(['Design']);
    expect(input()).toHaveValue('');
    expect(announcement()).toBe('Design added');
  });

  it('keeps what is typed while another window has the focus, in a shadow root too', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { getByRole } = renderInShadow(
      <TagsInput label="Topics" addOnBlur onValueChange={onValueChange} />,
    );
    const field = getByRole('textbox', { name: 'Topics' });
    await user.type(field, 'hal');
    // Another window: the blur comes, and the input keeps the focus.
    fireEvent.blur(field);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(field).toHaveValue('hal');
    act(() => field.blur());
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(['hal']);
  });

  it('adds nothing for an empty or blank text', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ onValueChange });
    await user.type(input(), '{Enter}   {Enter},,;');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('ends a tag at a separator', async () => {
    const { user } = setup();
    await user.type(input(), 'Design,Web;Mob');
    expect(tags()).toEqual(['Design', 'Web']);
    expect(input()).toHaveValue('Mob');
  });

  it('takes another separator, and none of the usual ones then', async () => {
    const { user } = setup({ separator: / / });
    await user.type(input(), 'a,b c');
    expect(tags()).toEqual(['a,b']);
    expect(input()).toHaveValue('c');
  });

  it('splits what is pasted, together with what was typed', async () => {
    const { user } = setup();
    await user.type(input(), 'an');
    await user.paste('na@lurt.dev, marek@lurt.dev\njulia@lurt.dev');
    expect(tags()).toEqual(['anna@lurt.dev', 'marek@lurt.dev', 'julia@lurt.dev']);
    expect(input()).toHaveValue('');
    expect(announcement()).toBe('anna@lurt.dev, marek@lurt.dev, julia@lurt.dev added');
  });

  it('leaves a paste without a separator to the input', async () => {
    const { user } = setup();
    await user.click(input());
    await user.paste('Design systems');
    expect(input()).toHaveValue('Design systems');
    expect(tags()).toEqual([]);
  });

  it('waits for the IME to finish before it takes Enter', () => {
    setup({ defaultInputValue: 'にほん' });
    fireEvent.keyDown(input(), { key: 'Enter', isComposing: true });
    fireEvent.keyDown(input(), { key: 'Enter', keyCode: 229 });
    expect(tags()).toEqual([]);
  });

  it('refuses a tag that is there, keeps the text and says why', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ defaultValue: ['Spam'], helper: 'Words', onValueChange });
    await user.type(input(), 'spam{Enter}');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(input()).toHaveValue('spam');
    expect(screen.getByText('“spam” is already on the list.')).toBeInTheDocument();
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    // Until the text changes.
    await user.type(input(), 's');
    await waitFor(() => expect(screen.queryByText(/already on the list/)).not.toBeInTheDocument());
    expect(input()).not.toHaveAttribute('aria-invalid');
    expect(screen.getByText('Words')).toBeInTheDocument();
  });

  it('refuses what validate refuses, and takes the rest of a paste', async () => {
    const validate = vi.fn((tag: string) => (tag.includes('@') ? null : `${tag}: no address`));
    const { user } = setup({ validate });
    await user.click(input());
    await user.paste('a@x.dev,bob,c@x.dev,dan');
    expect(tags()).toEqual(['a@x.dev', 'c@x.dev']);
    expect(input()).toHaveValue('bob, dan');
    expect(screen.getByText('bob: no address')).toBeInTheDocument();
    expect(validate).toHaveBeenCalledWith('c@x.dev', expect.arrayContaining(['a@x.dev']));
  });

  it('takes the messages in another language', async () => {
    const { user } = setup({
      defaultValue: ['a'],
      removeLabel: 'Usuń',
      duplicateMessage: (tag) => `${tag} już jest`,
      addedMessage: (added) => `Dodano ${added.join()}`,
      removedMessage: (removed) => `Usunięto ${removed.join()}`,
    });
    await user.type(input(), 'a{Enter}');
    expect(screen.getByText('a już jest')).toBeInTheDocument();
    await user.clear(input());
    await user.type(input(), 'b{Enter}');
    expect(announcement()).toBe('Dodano b');
    await user.click(screen.getByRole('button', { name: 'Usuń a' }));
    expect(announcement()).toBe('Usunięto a');
  });

  it('removes with the X', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ defaultValue: ['Design', 'Web'], onValueChange });
    await user.click(x('Design'));
    expect(onValueChange).toHaveBeenLastCalledWith(['Web']);
    await waitFor(() => expect(tags()).toEqual(['Web']));
    expect(announcement()).toBe('Design removed');
  });

  it('removes the last tag with Backspace in the empty input, once for a held key', async () => {
    const { user } = setup({ defaultValue: ['a', 'b'] });
    await user.type(input(), 'c{Backspace}');
    expect(tags()).toEqual(['a', 'b']);
    fireEvent.keyDown(input(), { key: 'Backspace', repeat: true });
    expect(tags()).toEqual(['a', 'b']);
    await user.keyboard('{Backspace}');
    expect(tags()).toEqual(['a']);
  });

  it('is one Tab stop, walked with the arrows', async () => {
    const { user } = setup({ defaultValue: ['a', 'b'] });
    await user.tab();
    expect(input()).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(x('b')).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(x('a')).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(input()).toHaveFocus();
    await user.keyboard('{ArrowLeft}{Home}');
    expect(x('a')).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(input()).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it('keeps the arrows in the text while the caret is inside it', async () => {
    const { user } = setup({ defaultValue: ['a'] });
    await user.type(input(), 'xy{ArrowLeft}');
    expect(input()).toHaveFocus();
  });

  it.each(['{Delete}', '{Backspace}', '{Enter}', ' '])(
    'removes the tag in focus with %s and keeps focus off the body',
    async (key) => {
      const { user } = setup({ defaultValue: ['a', 'b'] });
      await user.tab();
      await user.keyboard('{ArrowLeft}{ArrowLeft}');
      await user.keyboard(key);
      expect(x('b')).toHaveFocus();
      await user.keyboard(key);
      expect(input()).toHaveFocus();
      await waitFor(() => expect(tags()).toEqual([]));
    },
  );

  it('takes what is left in the input when it loses focus', async () => {
    const { user } = setup({ defaultValue: ['a'] });
    await user.type(input(), 'b');
    await user.tab();
    expect(tags()).toEqual(['a', 'b']);
  });

  it('leaves it there on the way to a tag', async () => {
    const { user } = setup({ defaultValue: ['a'] });
    await user.type(input(), 'b{Home}{ArrowLeft}');
    expect(x('a')).toHaveFocus();
    expect(input()).toHaveValue('b');
  });

  it('does not take it with addOnBlur off', async () => {
    const { user } = setup({ addOnBlur: false });
    await user.type(input(), 'b');
    await user.tab();
    expect(tags()).toEqual([]);
    expect(input()).toHaveValue('b');
  });

  it('gives the input a press on the padding or a tag, and keeps focus on the X', async () => {
    const { user } = setup({ defaultValue: ['a'] });
    await user.click(document.querySelector('[data-slot=tag]')!);
    expect(input()).toHaveFocus();
    await user.click(x('a'));
    expect(input()).toHaveFocus();
  });

  it('follows a controlled value and stays put when the parent refuses', async () => {
    const onValueChange = vi.fn();
    const { user, rerender } = setup({ value: ['a'], onValueChange });
    await user.type(input(), 'b{Enter}');
    await user.click(x('a'));
    expect(onValueChange.mock.calls).toEqual([[['a', 'b']], [[]]]);
    expect(tags()).toEqual(['a']);
    expect(x('a')).toBeEnabled();
    expect(announcement()).toBe('');
    rerender(<TagsInput label="Topics" value={['c', 'd']} />);
    await waitFor(() => expect(tags()).toEqual(['c', 'd']));
    // Nobody here did that.
    expect(announcement()).toBe('');
  });

  it('announces a change the parent makes later', async () => {
    const { user, rerender } = setup({ value: ['a'] });
    await user.type(input(), 'b{Enter}');
    expect(announcement()).toBe('');
    rerender(<TagsInput label="Topics" value={['a', 'b']} />);
    expect(announcement()).toBe('b added');
  });

  it('shows a tag given twice as often', () => {
    setup({ value: ['a', 'a'] });
    expect(tags()).toEqual(['a', 'a']);
  });

  it('takes a controlled input value', async () => {
    const onInputValueChange = vi.fn();
    const { user } = setup({ inputValue: 'fix', onInputValueChange });
    await user.type(input(), 'x');
    expect(onInputValueChange).toHaveBeenLastCalledWith('fixx');
    expect(input()).toHaveValue('fix');
  });

  it('keeps up with a tag that is removed and added again before it has left', async () => {
    const { rerender } = setup({ value: ['a', 'b'] });
    rerender(<TagsInput label="Topics" value={['b']} />);
    rerender(<TagsInput label="Topics" value={['a', 'b']} />);
    await waitFor(() => expect(tags()).toEqual(['a', 'b']));
    expect(x('a')).toBeEnabled();
  });

  it('forwards the ref, attributes and handlers, and className to the outside', async () => {
    const ref = createRef<HTMLInputElement>();
    const handlers = {
      onKeyDown: vi.fn(),
      onFocus: vi.fn(),
      onBlur: vi.fn(),
      onPaste: vi.fn(),
      onChange: vi.fn(),
    };
    const { user, container } = setup({
      ref,
      id: 'topics',
      className: 'mine',
      style: { color: 'red' },
      'aria-describedby': 'hint',
      maxLength: 8,
      ...handlers,
    } as TagsInputProps);
    expect(ref.current).toBe(input());
    expect(input()).toHaveAttribute('id', 'topics');
    expect(input()).toHaveAttribute('maxlength', '8');
    expect(input()).toHaveStyle({ color: 'rgb(255, 0, 0)' });
    expect(input().getAttribute('aria-describedby')).toContain('hint');
    expect(container.firstElementChild).toHaveClass('mine');
    await user.type(input(), 'a{Enter}');
    await user.paste('b');
    await user.tab();
    for (const handler of Object.values(handlers)) expect(handler).toHaveBeenCalled();
    expect(tags()).toEqual(['a', 'b']);
  });

  it('lets a handler keep a key for itself', async () => {
    const { user } = setup({ onKeyDown: (event) => event.preventDefault() });
    await user.type(input(), 'a{Enter}');
    expect(tags()).toEqual([]);
  });

  it('is off as a whole', async () => {
    const { user } = setup({ disabled: true, defaultValue: ['a'], name: 'topics' });
    expect(input()).toBeDisabled();
    expect(x('a')).toBeDisabled();
    expect(document.querySelector('input[type=hidden]')).toBeNull();
    await user.click(x('a'));
    expect(tags()).toEqual(['a']);
  });

  it('is off inside a disabled fieldset', async () => {
    render(
      <fieldset disabled>
        <TagsInput label="Topics" defaultValue={['a']} />
      </fieldset>,
    );
    await waitFor(() => expect(x('a').closest('[data-slot=tag]')).toHaveAttribute('data-disabled'));
    expect(input()).toBeDisabled();
  });

  it('changes nothing while read only, and submits', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({
      readOnly: true,
      defaultValue: ['a'],
      name: 'topics',
      onValueChange,
    });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    await user.type(input(), 'b{Enter}{Backspace}');
    await user.paste('c,d');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.querySelector('input[type=hidden]')).toHaveValue('a');
  });

  it('submits one value for each tag, not the text being typed', async () => {
    let sent: FormDataEntryValue[] = [];
    const user = userEvent.setup();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          sent = new FormData(event.currentTarget).getAll('topics');
        }}
      >
        <TagsInput label="Topics" name="topics" defaultValue={['a', 'b']} />
        <button type="submit">Save</button>
      </form>,
    );
    // Enter with text adds it and does not submit.
    await user.type(input(), 'c{Enter}');
    expect(sent).toEqual([]);
    // Enter in the empty input submits, as in any field.
    await user.keyboard('{Enter}');
    expect(sent).toEqual(['a', 'b', 'c']);
    await user.type(input(), 'd');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(sent).toEqual(['a', 'b', 'c', 'd']);
  });

  it('goes back to the default tags and text when the form is reset', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(
      <form>
        <TagsInput label="Topics" defaultValue={['a']} onValueChange={onValueChange} />
        <button type="reset">Reset</button>
      </form>,
    );
    await user.type(input(), 'b{Enter}c,d{Enter}x{Enter}a{Enter}');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(tags()).toEqual(['a']));
    expect(input()).toHaveValue('');
    expect(screen.queryByText(/already on the list/)).not.toBeInTheDocument();
  });

  it('asks for at least one tag when required, and stops asking', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <TagsInput label="Topics" name="topics" required />
        <button type="submit">Save</button>
      </Form>,
    );
    expect(input()).toHaveAttribute('aria-required', 'true');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(input()).toHaveFocus();
    await user.type(input(), 'a{Enter}');
    expect(input().required).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('shows the error it is given in place of the helper', () => {
    setup({ helper: 'Words', error: 'Add at most five tags.' });
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(input()).toHaveAccessibleDescription('Add at most five tags.');
  });

  it('works in Strict Mode, and unmounts while a tag is leaving', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <StrictMode>
        <TagsInput label="Topics" defaultValue={['a']} />
      </StrictMode>,
    );
    await user.type(input(), 'b{Enter}');
    expect(tags()).toEqual(['a', 'b']);
    await user.click(x('a'));
    unmount();
  });

  it('holds hundreds of tags', async () => {
    const many = Array.from({ length: 200 }, (_, index) => `t${index}`);
    const { user } = setup({ defaultValue: many });
    await user.type(input(), 'last{Enter}');
    expect(tags()).toHaveLength(201);
  });
});

describe('TagsInput with suggestions', () => {
  const suggestions = ['Accessibility', 'Accounts', 'Design', 'Web'];
  const options = () => screen.queryAllByRole('option').map((option) => option.textContent);

  it('is a combobox that offers what is not added yet, narrowed by the text', async () => {
    const { user } = setup({ suggestions, defaultValue: ['design'] });
    const box = screen.getByRole('combobox', { name: 'Topics' });
    expect(box).toHaveAttribute('aria-expanded', 'false');
    await user.click(box);
    expect(await screen.findByRole('listbox', { name: 'Suggestions' })).toBeInTheDocument();
    expect(box).toHaveAttribute('aria-expanded', 'true');
    expect(options()).toEqual(['Accessibility', 'Accounts', 'Web']);
    await user.type(box, 'acc');
    await waitFor(() => expect(options()).toEqual(['Accessibility', 'Accounts']));
    expect(screen.getByText('2 suggestions')).toHaveAttribute('role', 'status');
  });

  it('adds the highlighted one on Enter, and a clicked one', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ suggestions, onValueChange });
    await user.click(input());
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    if (!input().getAttribute('aria-activedescendant')) await user.keyboard('{ArrowDown}');
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['Accessibility']);
    expect(input()).toHaveValue('');
    await user.click(input());
    await user.click(await screen.findByRole('option', { name: 'Web' }));
    expect(tags()).toEqual(['Accessibility', 'Web']);
  });

  it('takes what is typed when nothing is highlighted', async () => {
    const { user } = setup({ suggestions });
    await user.type(input(), 'Acc{Enter}');
    expect(tags()).toEqual(['Acc']);
  });

  it('has no menu when there is nothing to offer', async () => {
    const { user } = setup({ suggestions: [] });
    await user.type(input(), 'x{ArrowDown}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes on Escape before it clears', async () => {
    const { user } = setup({ suggestions });
    await user.type(input(), 'We');
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
    expect(input()).toHaveValue('We');
  });

  it('adds only the suggestion that is picked over typed text', async () => {
    const { user } = setup({ suggestions });
    await user.type(input(), 'Acc');
    await user.click(await screen.findByRole('option', { name: 'Accounts' }));
    expect(tags()).toEqual(['Accounts']);
  });

  it.each([
    ['with', suggestions],
    ['without', undefined],
  ])('lets Escape close one layer at a time in a dialog, %s suggestions', async (_, entries) => {
    const user = userEvent.setup();
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Portal>
          <Dialog.Popup aria-label="Filter">
            <TagsInput
              label="Topics"
              defaultValue={['x']}
              {...(entries && { suggestions: entries })}
            />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>,
    );
    await user.click(input());
    if (entries) {
      await screen.findByRole('listbox');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    }
    // From a tag, Escape only goes back to the input.
    await user.keyboard('{ArrowLeft}');
    expect(x('x')).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(input()).toHaveFocus();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    if (entries) {
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
    }
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('can be controlled and refuse to open or close', async () => {
    const onOpenChange = vi.fn();
    const { user, rerender } = setup({ suggestions, open: false, onOpenChange });
    await user.click(input());
    expect(onOpenChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: 'input-press' }),
    );
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    rerender(<TagsInput label="Topics" suggestions={suggestions} open />);
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('stays shut when the opening of the suggestions is cancelled', async () => {
    const { user } = setup({ suggestions, onOpenChange: (_, details) => details.cancel() });
    await user.click(input());
    await user.type(input(), 'a');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('follows suggestions that arrive later', async () => {
    function Example() {
      const [entries, setEntries] = useState<string[]>([]);
      return (
        <>
          <TagsInput label="Topics" suggestions={entries} />
          <button onClick={() => setEntries(suggestions)}>Load</button>
        </>
      );
    }
    const user = userEvent.setup();
    render(<Example />);
    const box = input();
    await user.click(screen.getByRole('button', { name: 'Load' }));
    await user.click(input());
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    expect(input()).toBe(box);
  });

  it('is accessible when open', async () => {
    render(<TagsInput label="Topics" suggestions={suggestions} defaultOpen />);
    await screen.findByRole('listbox');
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    await expectNoA11yViolations();
  });
});

describe('TagsInput in a Field', () => {
  it('takes its name and description from the field', () => {
    render(
      <Field label="Topics" description="What it is about.">
        <TagsInput defaultValue={['a']} />
      </Field>,
    );
    expect(screen.getByRole('textbox', { name: 'Topics' })).toHaveAccessibleDescription(
      'a What it is about.',
    );
    expect(screen.getByRole('group', { name: 'Topics' })).toBeInTheDocument();
  });

  it('is off as a whole with the field, also when that changes later', async () => {
    const view = render(
      <Field label="Topics">
        <TagsInput name="topics" defaultValue={['a']} />
      </Field>,
    );
    expect(x('a')).toBeEnabled();
    view.rerender(
      <Field label="Topics" disabled>
        <TagsInput name="topics" defaultValue={['a']} />
      </Field>,
    );
    await waitFor(() => expect(x('a')).toBeDisabled());
    expect(input()).toBeDisabled();
    expect(document.querySelector('input[type=hidden]')).toBeNull();
    view.rerender(
      <Field label="Topics">
        <TagsInput name="topics" defaultValue={['a']} />
      </Field>,
    );
    await waitFor(() => expect(x('a')).toBeEnabled());
    expect(input()).toBeEnabled();
  });

  it('submits the tags under the name of the field, and shows what the form says', async () => {
    let sent: FormDataEntryValue[] = [];
    const user = userEvent.setup();
    const example = (errors?: Record<string, string>) => (
      <LurtForm
        {...(errors && { errors })}
        onSubmit={(event) => {
          event.preventDefault();
          sent = new FormData(event.currentTarget).getAll('topics');
        }}
      >
        <Field label="Topics" name="topics">
          <TagsInput defaultValue={['a']} />
        </Field>
        <button type="submit">Save</button>
      </LurtForm>
    );
    const view = render(example());
    await user.type(input(), 'b{Enter}');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(sent).toEqual(['a', 'b']);
    view.rerender(example({ topics: 'Too many.' }));
    expect(await screen.findByText('Too many.')).toBeInTheDocument();
    expect(input()).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('TagsInput turned off for a while', () => {
  it.each([
    ['by its prop', false],
    ['by its prop, with suggestions', true],
  ])('comes back when it is turned on again %s', async (_, suggests) => {
    const view = (disabled: boolean) => (
      <TagsInput
        label="Topics"
        name="topics"
        defaultValue={['a']}
        disabled={disabled}
        {...(suggests && { suggestions: ['zed'] })}
      />
    );
    const { rerender } = render(view(false));
    rerender(view(true));
    await waitFor(() => expect(input()).toBeDisabled());
    rerender(view(false));
    await waitFor(() => expect(input()).toBeEnabled());
    expect(x('a')).toBeEnabled();
    expect(document.querySelector('input[type=hidden][name=topics]')).toHaveValue('a');
  });

  it('comes back when the fieldset around it does', async () => {
    const view = (disabled: boolean) => (
      <fieldset disabled={disabled}>
        <TagsInput label="Topics" name="topics" defaultValue={['a']} />
      </fieldset>
    );
    const { rerender } = render(view(false));
    rerender(view(true));
    await waitFor(() => expect(document.querySelector('input[type=hidden]')).toBeNull());
    rerender(view(false));
    await waitFor(() => expect(input()).toBeEnabled());
    await waitFor(() => expect(x('a')).toBeEnabled());
  });
});

describe('TagsInput in a Form', () => {
  const save = () => screen.getByRole('button', { name: 'Save' });

  it('gives onFormSubmit and validate the tags, not the text in the input', async () => {
    const onFormSubmit = vi.fn();
    const validate = vi.fn(() => null);
    const user = userEvent.setup();
    render(
      <LurtForm onFormSubmit={onFormSubmit}>
        <Field label="Topics" name="topics" validate={validate}>
          <TagsInput defaultValue={['a']} />
        </Field>
        <TagsInput label="Own" name="own" defaultValue={['x']} />
        <Field label="Reviewers">
          <TagsInput name="reviewers" defaultValue={['y']} suggestions={['z']} />
        </Field>
        <button type="submit">Save</button>
      </LurtForm>,
    );
    await user.type(screen.getByRole('textbox', { name: 'Topics' }), 'b{Enter}');
    await user.click(save());
    expect(onFormSubmit.mock.lastCall![0]).toEqual({
      topics: ['a', 'b'],
      own: ['x'],
      reviewers: ['y'],
    });
    expect(validate).toHaveBeenLastCalledWith(['a', 'b'], expect.objectContaining({ own: ['x'] }));
  });

  it('shows what the server says of its own name, or of one inside a nameless Field', () => {
    render(
      <LurtForm errors={{ own: 'Too few.', reviewers: 'No such person.' }}>
        <TagsInput label="Own" name="own" />
        <Field label="Reviewers">
          <TagsInput name="reviewers" />
        </Field>
      </LurtForm>,
    );
    expect(screen.getByText('Too few.')).toBeInTheDocument();
    expect(screen.getByText('No such person.')).toBeInTheDocument();
    for (const input of screen.getAllByRole('textbox')) {
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).not.toHaveAttribute('name');
    }
  });

  it('shows a refused tag in a Field, and does not submit without it', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <LurtForm onFormSubmit={onSubmit}>
        <Field label="Emails" message="Who to invite.">
          <TagsInput validate={(tag) => (tag.includes('@') ? null : 'Not an email')} />
        </Field>
        <button type="submit">Save</button>
      </LurtForm>,
    );
    await user.type(input(), 'bob{Enter}');
    expect(await screen.findByText('Not an email')).toBeInTheDocument();
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    await user.click(save());
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(input(), '@lurt.dev{Enter}');
    expect(input()).not.toHaveAttribute('aria-invalid');
    await waitFor(() => expect(screen.queryByText('Not an email')).not.toBeInTheDocument());
    expect(screen.getByText('Who to invite.')).toBeInTheDocument();
  });

  it.each([
    ['', 'empty'],
    ['bo', 'with text in it'],
  ])('asks a required one with suggestions for a tag, %s (%s)', async (typed) => {
    const onFormSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <LurtForm onFormSubmit={onFormSubmit}>
        <TagsInput label="Own" name="own" required addOnBlur={false} suggestions={['zed']} />
        <Field label="Topics" name="topics">
          <TagsInput required addOnBlur={false} suggestions={['zed']} defaultValue={['a']} />
        </Field>
        <button type="submit">Save</button>
      </LurtForm>,
    );
    const own = screen.getByRole('combobox', { name: 'Own' });
    if (typed) await user.type(own, typed);
    await user.click(save());
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(own).toHaveAttribute('aria-invalid', 'true');

    await user.type(own, '{Enter}');
    await user.clear(own);
    await user.type(own, 'design{Enter}');
    await user.keyboard('{Escape}');
    await user.click(save());
    expect(onFormSubmit).toHaveBeenCalledOnce();
  });

  it.each(['onChange', 'onBlur'] as const)(
    'judges the tags again as they change, validating %s',
    async (validationMode) => {
      const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
      const user = userEvent.setup();
      render(
        <form onSubmit={onSubmit}>
          <Field
            label="Topics"
            validationMode={validationMode}
            validate={(tags) => ((tags as string[]).length > 2 ? 'At most 2.' : null)}
          >
            <TagsInput defaultValue={['a', 'b']} />
          </Field>
          <button type="submit">Save</button>
        </form>,
      );
      await user.type(input(), 'c{Enter}');
      expect(await screen.findByText('At most 2.')).toBeInTheDocument();

      await user.click(x('c'));
      await waitFor(() => expect(screen.queryByText('At most 2.')).not.toBeInTheDocument());
      await user.click(save());
      expect(onSubmit).toHaveBeenCalledOnce();
    },
  );

  it('drops the error of a failed send as soon as the tags are right', async () => {
    const actionsRef = { current: null as { validate: () => void } | null };
    const user = userEvent.setup();
    render(
      <LurtForm onFormSubmit={() => {}}>
        <Field
          label="Topics"
          actionsRef={actionsRef}
          validate={(tags) => ((tags as string[]).length ? null : 'Pick one.')}
        >
          <TagsInput suggestions={['zed']} />
        </Field>
        <button type="submit">Save</button>
      </LurtForm>,
    );
    expect(actionsRef.current).not.toBeNull();
    await user.click(save());
    expect(await screen.findByText('Pick one.')).toBeInTheDocument();
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'zed' }));
    await waitFor(() => expect(screen.queryByText('Pick one.')).not.toBeInTheDocument());
  });

  describe('after the server refused the tags', () => {
    function Server({ inField, onSubmit }: { inField: boolean; onSubmit: () => void }) {
      const [errors, setErrors] = useState<Record<string, string>>({});
      const [sends, setSends] = useState(0);
      const tagsInput = <TagsInput defaultValue={['a', 'b']} suggestions={['zed']} />;
      return (
        <LurtForm
          errors={errors}
          onFormSubmit={() => {
            onSubmit();
            if (!sends) setErrors({ topics: 'Not those.' });
            setSends(sends + 1);
          }}
        >
          {inField ? (
            <Field label="Topics" name="topics">
              {tagsInput}
            </Field>
          ) : (
            <TagsInput
              label="Topics"
              name="topics"
              defaultValue={['a', 'b']}
              suggestions={['zed']}
            />
          )}
          <button type="submit">Save</button>
        </LurtForm>
      );
    }

    it.each([
      ['on its own, after the X', false, 'x'],
      ['on its own, after Backspace', false, 'backspace'],
      ['on its own, after a suggestion', false, 'suggestion'],
      ['in a Field, after the X', true, 'x'],
      ['in a Field, after a suggestion', true, 'suggestion'],
    ])('takes them again once they change: %s', async (_, inField, how) => {
      const onSubmit = vi.fn();
      const user = userEvent.setup();
      render(<Server inField={inField} onSubmit={onSubmit} />);
      await user.click(save());
      expect(await screen.findByText('Not those.')).toBeInTheDocument();
      // A label of a list that is closed names the input all the same.
      const combobox = screen.getByRole('combobox', { name: 'Topics' });

      if (how === 'x') await user.click(x('b'));
      if (how === 'backspace') await user.type(combobox, '{Backspace}{Backspace}');
      if (how === 'suggestion') {
        await user.click(combobox);
        await user.click(await screen.findByRole('option', { name: 'zed' }));
      }
      await user.keyboard('{Escape}');

      await waitFor(() => expect(screen.queryByText('Not those.')).not.toBeInTheDocument());
      expect(combobox).not.toHaveAttribute('aria-invalid');
      await user.click(save());
      expect(onSubmit).toHaveBeenCalledTimes(2);
    });
  });

  it.each(['onSubmit', 'onBlur'] as const)(
    'drops an error that was there before any send, validating %s',
    async (validationMode) => {
      const errors = { topics: 'Not those.' };
      const user = userEvent.setup();
      render(
        <LurtForm errors={errors} validationMode={validationMode}>
          <TagsInput label="Topics" name="topics" defaultValue={['a', 'b']} />
        </LurtForm>,
      );
      expect(screen.getByText('Not those.')).toBeInTheDocument();
      await user.click(x('b'));
      await waitFor(() => expect(screen.queryByText('Not those.')).not.toBeInTheDocument());
    },
  );

  it('is not satisfied, when required, by text that is not a tag', async () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const user = userEvent.setup();
    render(
      <form onSubmit={onSubmit}>
        <TagsInput label="Topics" required addOnBlur={false} />
        <button type="submit">Save</button>
      </form>,
    );
    await user.type(input(), 'bob');
    await user.click(save());
    expect(onSubmit).not.toHaveBeenCalled();
    await user.type(input(), '{Enter}');
    await user.click(save());
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});

describe('TagsInput stories', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible while refusing', async () => {
    const { user } = setup({ defaultValue: ['a'] });
    await user.type(input(), 'a{Enter}');
    await expectNoA11yViolations();
  });
});
