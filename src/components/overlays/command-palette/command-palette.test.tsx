// What jsdom cannot show (layout, colours, motion, scrolling, forced colours,
// direction, focus rings) is in command-palette.e2e.ts. The palette holds no
// form value, so names, reset and validation do not apply.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import {
  CommandPalette,
  type CommandPaletteCommands,
  type CommandPaletteProps,
} from './command-palette';
import * as stories from './command-palette.stories';

const commands: CommandPaletteCommands = [
  {
    label: 'Recent',
    commands: [
      { value: 'design', label: 'Design system' },
      { value: 'invite', label: 'Invite people' },
    ],
  },
  {
    label: 'Actions',
    commands: [
      { value: 'new', label: 'New project', shortcut: '⌘N', keywords: ['create'] },
      { value: 'delete', label: 'Delete workspace', disabled: true },
      { value: 'cafe', label: 'Zürich café' },
    ],
  },
];

function Palette(props: Partial<CommandPaletteProps>) {
  return (
    <CommandPalette
      commands={commands}
      trigger={<button type="button">Search</button>}
      {...props}
    />
  );
}

const dialog = () => screen.queryByRole('dialog');
const input = () => screen.getByRole('combobox');
const options = () => screen.queryAllByRole('option').map((option) => option.textContent);
const highlighted = () => {
  const id = input().getAttribute('aria-activedescendant');
  return id ? document.getElementById(id)!.textContent : null;
};
const announced = () => document.querySelector('[data-command-results]')!.textContent;

/** Ctrl+K, which is what jsdom, on no Apple device, takes. */
const press = (target: Element | Window = document.body, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(target, { key: 'k', code: 'KeyK', ctrlKey: true, ...init });

async function open(props: Partial<CommandPaletteProps> = {}) {
  const user = userEvent.setup();
  const view = render(<Palette {...props} />);
  await user.click(screen.getByRole('button', { name: 'Search' }));
  await screen.findByRole('dialog');
  await waitFor(() => expect(input()).toHaveFocus());
  await waitFor(() => expect(highlighted()).not.toBeNull());
  return { user, ...view };
}

afterEach(() => vi.restoreAllMocks());

describe('CommandPalette', () => {
  it('says why it opens and closes, and can refuse either', async () => {
    let refuse = false;
    const onOpenChange = vi.fn((_: boolean, details: { cancel: () => void }) => {
      if (refuse) details.cancel();
    });
    const reason = (name: string) => expect.objectContaining({ reason: name });
    const { user } = await open({ onOpenChange });
    expect(onOpenChange).toHaveBeenLastCalledWith(true, reason('trigger-press'));
    await user.keyboard('{Enter}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false, reason('item-press'));
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());

    refuse = true;
    press();
    expect(onOpenChange).toHaveBeenLastCalledWith(true, reason('none'));
    expect(dialog()).not.toBeInTheDocument();
    refuse = false;
    press();
    await screen.findByRole('dialog');
    refuse = true;
    await waitFor(() => expect(input()).toHaveFocus());
    await user.keyboard('{Enter}');
    expect(dialog()).toBeInTheDocument();
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('restyles the headings of groups and divides them', () => {
    render(
      <CommandPalette
        defaultOpen
        groupLabelVariant="title"
        groupLabelClassName="italic"
        dividers
        commands={[
          { label: 'Recent', commands: [{ value: 'a', label: 'Alpha' }] },
          { label: 'Actions', commands: [{ value: 'b', label: 'Beta' }] },
        ]}
      />,
    );
    const heading = screen.getByText('Actions');
    expect(heading).toHaveClass('text-body-sm-semibold', 'text-text', 'italic', 'border-t');
    expect(heading).not.toHaveClass('text-text-muted');
  });

  describe('semantics', () => {
    it('is a named dialog with a combobox that controls a grouped listbox', async () => {
      await open();
      expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeInTheDocument();
      const field = screen.getByRole('combobox', { name: 'Type a command or search…' });
      const list = screen.getByRole('listbox', { name: 'Command palette' });
      expect(field).toHaveAttribute('aria-expanded', 'true');
      expect(field).toHaveAttribute('aria-controls', list.id);
      expect(within(list).getByRole('group', { name: 'Recent' })).toBeInTheDocument();
      expect(within(list).getByRole('group', { name: 'Actions' })).toBeInTheDocument();
      expect(options()).toEqual([
        'Design system↵',
        'Invite people↵',
        'New project⌘N↵',
        'Delete workspace↵',
        'Zürich café↵',
      ]);
      // ↵ is a picture; the shortcut is said as the keys of the option.
      expect(screen.getByRole('option', { name: 'New project' })).toHaveAttribute(
        'aria-keyshortcuts',
        'Meta+N',
      );
      expect(screen.getByRole('option', { name: 'Delete workspace' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(screen.getByRole('button', { name: 'Close, esc' })).toBeInTheDocument();
    });

    it('is accessible open, with no results and while loading', async () => {
      const { user, rerender } = await open();
      await expectNoA11yViolations();
      await user.type(input(), 'qqq');
      await expectNoA11yViolations();
      rerender(<Palette loading />);
      await expectNoA11yViolations();
    });
  });

  describe('keyboard', () => {
    it('moves the highlight with the arrows, Home and End, keeping focus', async () => {
      const { user } = await open();
      expect(highlighted()).toBe('Design system↵');
      await user.keyboard('{ArrowDown}');
      expect(highlighted()).toBe('Invite people↵');
      await user.keyboard('{ArrowUp}{ArrowUp}');
      expect(highlighted()).toBe('Zürich café↵');
      await user.keyboard('{ArrowDown}');
      expect(highlighted()).toBe('Design system↵');
      await user.keyboard('{End}');
      expect(highlighted()).toBe('Zürich café↵');
      await user.keyboard('{Home}');
      expect(highlighted()).toBe('Design system↵');
      await user.keyboard('{ArrowDown}');
      expect(highlighted()).toBe('Invite people↵');
      expect(input()).toHaveFocus();
    });

    it('leaves Home and End with Shift to the text', async () => {
      const { user } = await open();
      await user.type(input(), 'e');
      await user.keyboard('{ArrowDown}');
      expect(fireEvent.keyDown(input(), { key: 'Home', shiftKey: true })).toBe(true);
      expect(highlighted()).toBe('Invite people↵');
    });

    it('runs the highlighted command with Enter, then closes and returns focus', async () => {
      const run = vi.fn();
      const onSelect = vi.fn();
      const { user } = await open({
        onSelect,
        commands: [
          { value: 'a', label: 'Alpha' },
          { value: 'b', label: 'Beta', onSelect: run },
        ],
      });
      await user.keyboard('{ArrowDown}{Enter}');
      expect(run).toHaveBeenCalledTimes(1);
      expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ value: 'b' }));
      await waitFor(() => expect(dialog()).toBeNull());
      expect(screen.getByRole('button', { name: 'Search' })).toHaveFocus();
    });

    it('runs a command by a press', async () => {
      const onSelect = vi.fn();
      const { user } = await open({ onSelect });
      await user.click(screen.getByRole('option', { name: 'Invite people' }));
      expect(onSelect).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(dialog()).toBeNull());
    });

    it('does not run a disabled command', async () => {
      const onSelect = vi.fn();
      const { user } = await open({ onSelect });
      await user.click(screen.getByRole('option', { name: 'Delete workspace' }));
      await user.keyboard('{Home}{ArrowDown}{ArrowDown}{ArrowDown}');
      expect(highlighted()).toBe('Delete workspace↵');
      await user.keyboard('{Enter}');
      expect(onSelect).not.toHaveBeenCalled();
      expect(dialog()).not.toBeNull();
    });

    it('types a space into the empty field, and runs nothing with it', async () => {
      const onSelect = vi.fn();
      const { user } = await open({ onSelect });
      await user.keyboard(' ');
      expect(input()).toHaveValue(' ');
      expect(onSelect).not.toHaveBeenCalled();
      expect(dialog()).not.toBeNull();
    });

    it('keeps the keys in the field after a press beside the commands', async () => {
      const onFocus = vi.fn();
      const { user } = await open({ onFocus });
      for (const part of ['to move', 'Actions']) {
        await user.click(screen.getByText(part));
        expect(input()).toHaveFocus();
      }
      await user.keyboard('{ArrowDown}');
      expect(highlighted()).toBe('Invite people↵');
      expect(onFocus).toHaveBeenCalled();
    });

    it('runs nothing with an Enter that is held down', async () => {
      const onSelect = vi.fn();
      await open({ onSelect });
      fireEvent.keyDown(input(), { key: 'Enter', repeat: true });
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('stays open for a command that asks to', async () => {
      const onSelect = vi.fn();
      const { user } = await open({
        onSelect,
        commands: [{ value: 'a', label: 'Alpha', closeOnSelect: false }],
      });
      await user.keyboard('{Enter}{Enter}');
      expect(onSelect).toHaveBeenCalledTimes(2);
      expect(dialog()).not.toBeNull();
    });

    it('closes with Escape, text typed or not, and with the esc button', async () => {
      const { user } = await open();
      await user.type(input(), 'new');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(dialog()).toBeNull());
      expect(screen.getByRole('button', { name: 'Search' })).toHaveFocus();

      await user.click(screen.getByRole('button', { name: 'Search' }));
      await user.click(screen.getByRole('button', { name: 'Close, esc' }));
      await waitFor(() => expect(dialog()).toBeNull());
    });

    it('closes with Escape when nothing matches', async () => {
      const { user } = await open();
      await user.type(input(), 'qqq');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(dialog()).toBeNull());
    });
  });

  describe('search', () => {
    it('keeps what contains the text, whatever the case and accents, or a keyword', async () => {
      const { user } = await open();
      await user.type(input(), 'ZURICH CAFE');
      await waitFor(() => expect(options()).toEqual(['Zürich café↵']));
      expect(screen.queryByRole('group', { name: 'Recent' })).toBeNull();
      await user.clear(input());
      await user.type(input(), '  create ');
      await waitFor(() => expect(options()).toEqual(['New project⌘N↵']));
      expect(highlighted()).toBe('New project⌘N↵');
    });

    it('highlights the first result of each search', async () => {
      const { user } = await open();
      await user.keyboard('{ArrowDown}{ArrowDown}');
      await user.type(input(), 'e');
      await waitFor(() => expect(highlighted()).toBe('Design system↵'));
    });

    it('takes a filter of your own', async () => {
      const { user } = await open({ filter: (command, query) => command.value === query });
      await user.type(input(), 'cafe');
      await waitFor(() => expect(options()).toEqual(['Zürich café↵']));
    });

    it('filters nothing with filter={null}', async () => {
      const { user } = await open({ filter: null });
      await user.type(input(), 'qqq');
      expect(options()).toHaveLength(5);
    });

    it('says when nothing matches, and announces how many do', async () => {
      const { user } = await open();
      expect(announced()).toBe('');
      await user.type(input(), 'in');
      expect(announced()).toBe('1 result');
      await user.clear(input());
      await user.type(input(), 'd');
      expect(announced()).toBe('2 results');
      await user.type(input(), 'qq');
      expect(announced()).toBe('No results for “dqq”');
      expect(screen.getByText('Try a shorter word.')).toBeInTheDocument();
      expect(highlighted()).toBeNull();
      await user.keyboard('{Enter}');
      expect(dialog()).not.toBeNull();
    });

    it('says that there is nothing when there are no commands', async () => {
      const user = userEvent.setup();
      render(<Palette commands={[]} />);
      await user.click(screen.getByRole('button', { name: 'Search' }));
      expect(await screen.findByText('No results', { selector: '[data-command-message] *' }));
      expect(screen.queryByText('Try a shorter word.')).toBeNull();
    });

    it('keeps the last results while the next ones are on the way', async () => {
      const { rerender } = await open({ filter: null });
      rerender(<Palette filter={null} loading commands={[]} />);
      expect(options()).toHaveLength(5);
      expect(input()).toHaveAttribute('aria-busy', 'true');
      expect(document.querySelector('[data-field-loading]')).not.toBeNull();
      expect(announced()).toBe('');
      rerender(<Palette filter={null} commands={[{ value: 'x', label: 'Found' }]} />);
      await waitFor(() => expect(options()).toEqual(['Found↵']));
      expect(input()).not.toHaveAttribute('aria-busy');
    });

    it('says that it searches while loading with nothing to show', async () => {
      const user = userEvent.setup();
      render(<Palette commands={[]} loading />);
      await user.click(screen.getByRole('button', { name: 'Search' }));
      expect(await screen.findByText('Searching…')).toBeInTheDocument();
    });

    it('announces that loading has started', async () => {
      const { rerender } = await open();
      rerender(<Palette loading loadingLabel="Ładowanie" />);
      await waitFor(() =>
        expect(within(dialog()!).getByText('Ładowanie')).toHaveAttribute('role', 'status'),
      );
    });
  });

  describe('state', () => {
    it('reports opening and closing, and stays as a controlled open says', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      const { rerender } = render(<Palette open={false} onOpenChange={onOpenChange} />);
      press();
      expect(onOpenChange).toHaveBeenLastCalledWith(true, expect.anything());
      expect(dialog()).toBeNull();
      rerender(<Palette open onOpenChange={onOpenChange} />);
      await screen.findByRole('dialog');
      await user.keyboard('{Escape}');
      expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
      expect(dialog()).not.toBeNull();
    });

    it('reports the text, and stays as a controlled query says', async () => {
      const onQueryChange = vi.fn();
      const { user } = await open({ query: 'new', onQueryChange });
      expect(input()).toHaveValue('new');
      expect(options()).toEqual(['New project⌘N↵']);
      await user.type(input(), 'x');
      expect(onQueryChange).toHaveBeenLastCalledWith('newx');
      expect(input()).toHaveValue('new');
    });

    it('says when it has finished opening and closing, however it was closed', async () => {
      const onOpenChangeComplete = vi.fn();
      const onQueryChange = vi.fn();
      const { user } = await open({ onOpenChangeComplete, onQueryChange });
      await waitFor(() => expect(onOpenChangeComplete).toHaveBeenLastCalledWith(true));
      await user.type(input(), 'inv');
      await user.keyboard('{Enter}');
      await waitFor(() => expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false));
      // The palette is gone and back to where it starts by then.
      expect(dialog()).toBeNull();
      expect(onQueryChange).toHaveBeenLastCalledWith('');
      expect(onOpenChangeComplete).toHaveBeenCalledTimes(2);
    });

    it('says it too when a controlled open closes it', async () => {
      const onOpenChangeComplete = vi.fn();
      const { rerender } = render(<Palette open onOpenChangeComplete={onOpenChangeComplete} />);
      await screen.findByRole('dialog');
      rerender(<Palette open={false} onOpenChangeComplete={onOpenChangeComplete} />);
      await waitFor(() => expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false));
    });

    it('starts each time from the default query', async () => {
      const onQueryChange = vi.fn();
      const { user } = await open({ defaultQuery: 'ne', onQueryChange });
      expect(input()).toHaveValue('ne');
      await user.type(input(), 'w');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(dialog()).toBeNull());
      expect(onQueryChange).toHaveBeenLastCalledWith('ne');
      await user.click(screen.getByRole('button', { name: 'Search' }));
      expect(await screen.findByRole('combobox')).toHaveValue('ne');
    });
  });

  describe('hotkey', () => {
    it('opens and closes with Ctrl+K, and gives focus back where it was', async () => {
      render(
        <>
          <input aria-label="Note" />
          <Palette />
        </>,
      );
      const note = screen.getByRole('textbox', { name: 'Note' });
      note.focus();
      expect(press(note)).toBe(false);
      await screen.findByRole('dialog');
      await waitFor(() => expect(input()).toHaveFocus());
      expect(press(input())).toBe(false);
      await waitFor(() => expect(dialog()).toBeNull());
      await waitFor(() => expect(note).toHaveFocus());
    });

    it('takes ⌘ and not Ctrl on an Apple device', async () => {
      vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
      render(<Palette />);
      expect(press()).toBe(true);
      expect(dialog()).toBeNull();
      press(document.body, { ctrlKey: false, metaKey: true });
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
    });

    it('goes by the key on the keyboard in another alphabet', async () => {
      render(<Palette />);
      press(document.body, { key: 'л' });
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
    });

    it.each([
      ['with Shift too', { shiftKey: true }],
      ['with Alt too, as AltGr sends', { altKey: true }],
      ['without Ctrl', { ctrlKey: false }],
      ['while composing', { isComposing: true }],
      ['held down', { repeat: true }],
    ])('does not open %s', (_, init) => {
      render(<Palette />);
      press(document.body, init);
      expect(dialog()).toBeNull();
    });

    it('leaves the keys to what has handled them', () => {
      render(
        <>
          <input aria-label="Editor" onKeyDown={(event) => event.preventDefault()} />
          <Palette />
        </>,
      );
      press(screen.getByRole('textbox'));
      expect(dialog()).toBeNull();
    });

    it('leaves a dialog that has focus on top', () => {
      render(
        <>
          <div role="alertdialog" aria-label="Sure?">
            <button type="button">Yes</button>
          </div>
          <Palette />
        </>,
      );
      expect(press(screen.getByRole('button', { name: 'Yes' }))).toBe(true);
      expect(dialog()).toBeNull();
    });

    it('takes other keys, or none', async () => {
      const { rerender } = render(<Palette hotkey="mod+shift+p" />);
      press();
      expect(dialog()).toBeNull();
      fireEvent.keyDown(document.body, { key: 'P', ctrlKey: true, shiftKey: true });
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
      rerender(<Palette hotkey={false} open={false} />);
      await waitFor(() => expect(dialog()).toBeNull());
      expect(press()).toBe(true);
    });

    it('takes a plain key only outside text fields', async () => {
      render(
        <>
          <input aria-label="Note" />
          <Palette hotkey="/" />
        </>,
      );
      fireEvent.keyDown(screen.getByRole('textbox'), { key: '/' });
      expect(dialog()).toBeNull();
      fireEvent.keyDown(document.body, { key: '/' });
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
      // And typed in its own field, it is text.
      expect(fireEvent.keyDown(input(), { key: '/' })).toBe(true);
      expect(dialog()).not.toBeNull();
    });

    it('opens one of two', async () => {
      render(
        <>
          <CommandPalette commands={commands} />
          <CommandPalette commands={commands} />
        </>,
      );
      press();
      await screen.findByRole('dialog');
      expect(screen.getAllByRole('dialog')).toHaveLength(1);
    });

    it('stops listening once unmounted', () => {
      const onOpenChange = vi.fn();
      const view = render(<Palette onOpenChange={onOpenChange} />);
      view.unmount();
      expect(press()).toBe(true);
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('listens once in Strict Mode', async () => {
      const onOpenChange = vi.fn();
      render(
        <StrictMode>
          <Palette onOpenChange={onOpenChange} />
        </StrictMode>,
      );
      press();
      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
    });
  });

  describe('rows', () => {
    it('keeps icons out of what screen readers hear', async () => {
      await open({
        commands: [{ value: 'new', label: 'New', icon: <svg aria-label="a picture" /> }],
      });
      expect(screen.getByRole('option', { name: 'New' })).toBeInTheDocument();
    });

    it('shows an identifier before the label, and finds the command by it', async () => {
      const { user } = await open({
        commands: [
          { value: 'login', label: 'Fix the login', identifier: 'WEB-42' },
          { value: 'send', label: 'Send a toast', identifier: 'API-7' },
        ],
      });
      expect(options()).toEqual(['WEB-42 Fix the login↵', 'API-7 Send a toast↵']);
      expect(screen.getByRole('option', { name: /^WEB-42 ?Fix the login$/ })).toBeInTheDocument();
      await user.type(input(), 'web-4');
      await waitFor(() => expect(options()).toEqual(['WEB-42 Fix the login↵']));
      expect(document.querySelector('[data-identifier] mark')).toHaveTextContent('WEB-4');
    });

    it('takes the keys of a hint it cannot read, and leaves the rest in the name', async () => {
      await open({
        commands: [
          { value: 'a', label: 'Alpha', shortcut: <b>⌘A</b>, keyShortcuts: 'Meta+A' },
          { value: 'b', label: 'Beta', shortcut: 'G B' },
          { value: 'c', label: 'Gamma', keyShortcuts: 'Meta+G' },
        ],
      });
      expect(screen.getByRole('option', { name: 'Alpha' })).toHaveAttribute(
        'aria-keyshortcuts',
        'Meta+A',
      );
      expect(screen.getByRole('option', { name: /^Beta ?G B$/ })).not.toHaveAttribute(
        'aria-keyshortcuts',
      );
      // Nothing is shown, so nothing is promised.
      expect(screen.getByRole('option', { name: 'Gamma' })).not.toHaveAttribute(
        'aria-keyshortcuts',
      );
    });

    it('closes with an X, named without the key, on a touch screen', async () => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query === '(pointer: coarse)',
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      const { user } = await open();
      const close = screen.getByRole('button', { name: 'Close' });
      expect(close).not.toHaveTextContent('esc');
      expect(close.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      await user.click(close);
      await waitFor(() => expect(dialog()).toBeNull());
      vi.unstubAllGlobals();
    });
  });

  it('takes strings in another language', async () => {
    const { user } = await open({
      label: 'Paleta poleceń',
      placeholder: 'Szukaj…',
      closeLabel: 'Zamknij',
      escapeKeyLabel: 'Esc',
      moveHint: 'przesuń',
      openHint: 'otwórz',
      closeHint: 'zamknij',
      emptyTitle: (query) => `Nic dla „${query}”`,
      emptyDescription: 'Spróbuj krócej.',
      resultsMessage: (count) => `Wyniki: ${count}`,
    });
    expect(screen.getByRole('dialog', { name: 'Paleta poleceń' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Szukaj…' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zamknij, Esc' })).toBeInTheDocument();
    expect(document.querySelector('[data-command-footer]')).toHaveTextContent(
      '↑↓przesuń↵otwórzEsczamknij',
    );
    await user.type(input(), 'in');
    expect(announced()).toBe('Wyniki: 1');
    await user.type(input(), 'qq');
    expect(announced()).toBe('Nic dla „inqq”');
    expect(screen.getByText('Spróbuj krócej.')).toBeInTheDocument();
  });

  it('forwards the ref, class, attributes and handlers to the panel', async () => {
    const ref = createRef<HTMLDivElement>();
    const onKeyDown = vi.fn();
    const { user } = await open({
      ref,
      id: 'palette',
      className: 'w-130',
      onKeyDown,
      'aria-label': 'Jump to',
      ...{ 'data-testid': 'panel' },
    });
    const panel = screen.getByRole('dialog', { name: 'Jump to' });
    expect(ref.current).toBe(panel);
    expect(panel).toHaveAttribute('id', 'palette');
    expect(panel).toHaveAttribute('data-testid', 'panel');
    expect(panel).toHaveClass('w-130');
    expect(panel).not.toHaveClass('w-110');
    await user.keyboard('a');
    expect(onKeyDown).toHaveBeenCalled();
  });

  it('follows commands that are added and removed while open', async () => {
    function Changing() {
      const [list, setList] = useState(['Alpha', 'Beta']);
      return (
        <Palette
          commands={list.map((label) => ({
            value: label,
            label,
            closeOnSelect: false,
            onSelect: () =>
              setList((old) => [...old.filter((other) => other !== label), `${label}!`]),
          }))}
        />
      );
    }
    const user = userEvent.setup();
    render(<Changing />);
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(input()).toHaveFocus());
    await user.keyboard('{Enter}');
    await waitFor(() => expect(options()).toEqual(['Beta↵', 'Alpha!↵']));
    expect(input()).toHaveFocus();
    await waitFor(() => expect(highlighted()).not.toBeNull());
  });

  it('takes hundreds of commands', async () => {
    const many = Array.from({ length: 300 }, (_, index) => ({
      value: `${index}`,
      label: `Command ${index}`,
    }));
    const { user } = await open({ commands: many });
    expect(options()).toHaveLength(300);
    await user.keyboard('{End}');
    expect(highlighted()).toBe('Command 299↵');
    await user.type(input(), '299');
    await waitFor(() => expect(options()).toEqual(['Command 299↵']));
  });
});
