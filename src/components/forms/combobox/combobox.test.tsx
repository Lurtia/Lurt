import { Dialog } from '@base-ui/react/dialog';
import { Form } from '@base-ui/react/form';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { renderInShadow } from '../../../test/shadow';
import { Field, Form as LurtForm } from '../field';
import { Combobox, type ComboboxProps } from './combobox';
import * as stories from './combobox.stories';

const options = ['Anna', 'Marek', 'Ola', 'Olek', 'Jola'].map((label) => ({
  value: label.toLowerCase(),
  label,
}));

const input = () => screen.getByRole('combobox');
const listbox = () => screen.queryByRole('listbox');
const option = (name: string | RegExp) => screen.getByRole('option', { name });
/** The options that are there, not the pictures of those on their way out. */
const shown = () => screen.queryAllByRole('option').map((element) => element.textContent);
/** The chips that are there, not those on their way out. */
const chips = () =>
  [...document.querySelectorAll('[data-tag-value]:not([data-leaving]) [data-slot=tag]')].map(
    (chip) => chip.textContent,
  );
/** The open menu hides the rest of the page from screen readers, chips included. */
const x = (name: string) => screen.getByRole('button', { name: `Remove ${name}`, hidden: true });
const announced = () => document.querySelector('[data-combobox-announcement]')!.textContent;
const counted = () => document.querySelector('[data-combobox-results]')!.textContent;
const highlighted = () => document.querySelector('[role=option][data-highlighted]')?.textContent;
const closed = () => waitFor(() => expect(listbox()).not.toBeInTheDocument());

function setup(props: Partial<ComboboxProps> = {}) {
  const user = userEvent.setup();
  const view = render(<Combobox label="People" options={options} {...props} />);
  return { user, ...view };
}

describe('Combobox', () => {
  it('stays open while another window has the focus, in a shadow root too', async () => {
    const user = userEvent.setup();
    const { getByRole } = renderInShadow(<Combobox label="People" options={options} />);
    const field = getByRole('combobox', { name: 'People' });
    await user.type(field, 'o');
    expect(field).toHaveAttribute('aria-expanded', 'true');
    // Another window: the blur comes, and the input keeps the focus.
    fireEvent.blur(field);
    expect(field).toHaveAttribute('aria-expanded', 'true');
    act(() => field.blur());
    await waitFor(() => expect(field).toHaveAttribute('aria-expanded', 'false'));
  });

  describe('event details', () => {
    const reason = (name: string) => expect.objectContaining({ reason: name });

    it('says why the menu opens or closes and why the value changes', async () => {
      const onOpenChange = vi.fn();
      const onValueChange = vi.fn();
      const { user } = setup({ onOpenChange, onValueChange });
      await user.click(input());
      expect(onOpenChange).toHaveBeenLastCalledWith(true, reason('input-press'));
      await user.click(option('Marek'));
      expect(onValueChange).toHaveBeenLastCalledWith(['marek'], reason('item-press'));
      await user.keyboard('{Escape}');
      expect(onOpenChange).toHaveBeenLastCalledWith(false, reason('escape-key'));
      await user.keyboard('{Backspace}');
      expect(onValueChange).toHaveBeenLastCalledWith([], reason('chip-remove-press'));
    });

    it('says why the text changes', async () => {
      const onInputValueChange = vi.fn();
      const { user } = setup({ onInputValueChange });
      await user.type(input(), 'ol');
      expect(onInputValueChange).toHaveBeenLastCalledWith('ol', reason('input-change'));
      await user.keyboard('{Escape}{Escape}');
      expect(input()).toHaveValue('');
      expect(onInputValueChange).toHaveBeenLastCalledWith('', reason('input-clear'));
    });

    it('says why it empties the text itself', async () => {
      const onInputValueChange = vi.fn();
      const { user } = setup({ onInputValueChange, onCreate: () => {} });
      await user.type(input(), 'Zed');
      await user.click(option('Create “Zed”'));
      expect(onInputValueChange).toHaveBeenLastCalledWith('', reason('item-press'));
    });

    it('says that Escape emptied the text of a closed field', async () => {
      const onInputValueChange = vi.fn();
      const { user } = setup({ onInputValueChange, defaultInputValue: 'ol' });
      await user.tab();
      await user.keyboard('{Escape}');
      expect(onInputValueChange).toHaveBeenLastCalledWith('', reason('escape-key'));
    });

    it('keeps the text where the change of it is cancelled', async () => {
      const { user } = setup({
        defaultInputValue: 'ol',
        onInputValueChange: (_, details) => details.cancel(),
      });
      await user.tab();
      await user.keyboard('{Escape}');
      expect(input()).toHaveValue('ol');
      await user.type(input(), 'x');
      expect(input()).toHaveValue('ol');
    });

    it('gives them for the changes it makes itself', async () => {
      const onOpenChange = vi.fn();
      const onValueChange = vi.fn();
      const onCreate = vi.fn();
      const { user } = setup({ onOpenChange, onValueChange, onCreate, defaultValue: ['anna'] });
      await user.click(x('Anna'));
      expect(onValueChange).toHaveBeenLastCalledWith([], reason('chip-remove-press'));
      await user.type(input(), 'Zed');
      await user.click(option(/Create/));
      expect(onCreate).toHaveBeenCalledWith('Zed');
      expect(onOpenChange).toHaveBeenLastCalledWith(false, reason('item-press'));
      await user.type(input(), 'o');
      await user.tab();
      expect(onOpenChange).toHaveBeenLastCalledWith(false, reason('focus-out'));
    });

    it('stays shut when the opening is cancelled', async () => {
      const { user } = setup({
        onOpenChange: (open, details) => {
          if (open) details.cancel();
        },
      });
      await user.type(input(), 'a');
      expect(input()).toHaveAttribute('aria-expanded', 'false');
      expect(listbox()).not.toBeInTheDocument();
    });

    it('stays open when the closing is cancelled', async () => {
      const { user } = setup({
        onOpenChange: (open, details) => {
          if (!open) details.cancel();
        },
      });
      await user.click(input());
      await user.keyboard('{Escape}');
      await user.tab();
      expect(input()).toHaveAttribute('aria-expanded', 'true');
    });

    it('keeps the value when its change is cancelled', async () => {
      const { user } = setup({
        defaultValue: ['anna'],
        onValueChange: (_value, details) => details.cancel(),
      });
      await user.click(x('Anna'));
      await user.click(input());
      await user.click(option('Marek'));
      expect(chips()).toEqual(['Anna']);
      expect(announced()).toBe('');
    });
  });

  describe('semantics', () => {
    it('names the input, the group and the list by the label', async () => {
      const { user } = setup({ helper: 'Who can see it.' });
      expect(screen.getByRole('combobox', { name: 'People' })).toBe(input());
      expect(screen.getByRole('group', { name: 'People' })).toBeInTheDocument();
      expect(input()).toHaveAccessibleDescription('Who can see it.');
      expect(input()).toHaveAttribute('aria-expanded', 'false');
      await user.click(input());
      expect(input()).toHaveAttribute('aria-expanded', 'true');
      const list = screen.getByRole('listbox', { name: 'People' });
      expect(list).toHaveAttribute('aria-multiselectable', 'true');
      expect(input()).toHaveAttribute('aria-controls', list.id);
    });

    it('takes an aria-label where there is no label', async () => {
      const user = userEvent.setup();
      render(<Combobox aria-label="Reviewers" options={options} />);
      expect(screen.getByRole('group', { name: 'Reviewers' })).toBeInTheDocument();
      await user.click(screen.getByRole('combobox', { name: 'Reviewers' }));
      expect(screen.getByRole('listbox', { name: 'Reviewers' })).toBeInTheDocument();
    });

    it('names each X by its chip and describes the input by the picks', () => {
      setup({ defaultValue: ['anna', 'marek'], removeLabel: 'Take out' });
      expect(screen.getByRole('button', { name: 'Take out Anna' })).toHaveAttribute(
        'tabindex',
        '-1',
      );
      expect(screen.getByRole('button', { name: 'Take out Marek' })).toBeInTheDocument();
      expect(input()).toHaveAccessibleDescription('Anna, Marek');
    });

    it('shows the placeholder beside the chips', () => {
      setup({ defaultValue: ['anna'] });
      expect(input()).toHaveAttribute('placeholder', 'Search…');
    });

    it('is accessible open, with a selection and in the empty state', async () => {
      const { user } = setup({ defaultValue: ['anna'], onCreate: () => {} });
      await user.click(input());
      await expectNoA11yViolations();
      await user.type(input(), 'zzz');
      await waitFor(() => expect(shown()).toEqual(['Create “zzz”']));
      await expectNoA11yViolations();
    });

    it('has accessible stories', () => expectStoriesAccessible(stories));
  });

  describe('search', () => {
    it('keeps the options that contain the text, highlights the first and counts them', async () => {
      const onInputValueChange = vi.fn();
      const { user } = setup({ onInputValueChange });
      await user.type(input(), 'OL');
      expect(shown()).toEqual(['Ola', 'Olek', 'Jola']);
      expect(onInputValueChange).toHaveBeenLastCalledWith('OL', expect.anything());
      await waitFor(() => expect(highlighted()).toBe('Ola'));
      expect(input()).toHaveAttribute('aria-activedescendant', option('Ola').id);
      expect(counted()).toBe('3 results');
    });

    it('takes another filter, and none where the options are results already', async () => {
      const startsWith = setup({
        filter: (entry, query) => entry.label.toLowerCase().startsWith(query),
      });
      await startsWith.user.type(input(), 'ol');
      expect(shown()).toEqual(['Ola', 'Olek']);
      startsWith.unmount();

      const { user } = setup({ filter: null });
      await user.type(input(), 'zzz');
      expect(shown()).toHaveLength(options.length);
    });

    it('says that nothing matches', async () => {
      const { user } = setup({ emptyMessage: 'No people found' });
      await user.type(input(), 'zzz');
      expect(shown()).toEqual([]);
      expect(screen.getAllByText('No people found').length).toBeGreaterThan(0);
      expect(counted()).toBe('No people found');
    });

    it('takes the words of the count', async () => {
      const { user } = setup({ resultsMessage: (count) => `${count} hits` });
      await user.type(input(), 'jo');
      expect(counted()).toBe('1 hits');
    });

    it('keeps what it showed while it closes', async () => {
      const { user } = setup();
      await user.type(input(), 'mar');
      expect(shown()).toEqual(['Marek']);
      await user.keyboard('{Escape}');
      await closed();
      // The text was only a search.
      expect(input()).toHaveValue('');
      await user.click(input());
      expect(shown()).toHaveLength(options.length);
    });

    it('takes groups, with a heading only over those that have a match', async () => {
      const { user } = setup({
        options: [
          { label: 'Design', options: options.slice(0, 2) },
          { label: 'Code', options: options.slice(2) },
        ],
      });
      await user.click(input());
      expect(screen.getByRole('group', { name: 'Code' })).toBeInTheDocument();
      await user.type(input(), 'ann');
      await waitFor(() =>
        expect(screen.queryByRole('group', { name: 'Code' })).not.toBeInTheDocument(),
      );
      expect(screen.getByRole('group', { name: 'Design' })).toBeInTheDocument();
    });

    it('shows hundreds of options', async () => {
      const many = Array.from({ length: 300 }, (_, index) => ({
        value: String(index),
        label: `Person ${index}`,
      }));
      const { user } = setup({ options: many });
      await user.click(input());
      expect(shown()).toHaveLength(300);
    });
  });

  describe('picking', () => {
    it('picks with Enter and a click, marks the option and announces it', async () => {
      const onValueChange = vi.fn();
      const { user } = setup({ onValueChange });
      await user.click(input());
      await user.click(option('Marek'));
      expect(onValueChange).toHaveBeenLastCalledWith(['marek'], expect.anything());
      expect(chips()).toEqual(['Marek']);
      expect(announced()).toBe('Marek added');
      // Without a search the menu stays for the next one.
      expect(option('Marek')).toHaveAttribute('aria-selected', 'true');
      await user.keyboard('{ArrowDown}{Enter}');
      expect(chips()).toHaveLength(2);
    });

    it('closes and clears after a pick from a search', async () => {
      const { user } = setup();
      await user.type(input(), 'mar');
      await waitFor(() => expect(highlighted()).toBe('Marek'));
      await user.keyboard('{Enter}');
      await closed();
      expect(chips()).toEqual(['Marek']);
      expect(input()).toHaveValue('');
      expect(input()).toHaveFocus();
    });

    it('opens on the picked option, also right after a search', async () => {
      const { user } = setup();
      await user.type(input(), 'ole');
      await waitFor(() => expect(highlighted()).toBe('Olek'));
      await user.keyboard('{Enter}');
      await closed();
      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(highlighted()).toBe('Olek'));
    });

    it('unpicks an option that is picked again', async () => {
      const { user } = setup({ defaultValue: ['anna'] });
      await user.click(input());
      await user.click(option('Anna'));
      expect(chips()).toEqual([]);
      expect(announced()).toBe('Anna removed');
    });

    it('does not pick a disabled option', async () => {
      const onValueChange = vi.fn();
      const { user } = setup({
        options: [{ value: 'a', label: 'Anna', disabled: true }],
        onValueChange,
      });
      await user.click(input());
      expect(option('Anna')).toHaveAttribute('aria-disabled', 'true');
      await user.click(option('Anna'));
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('keeps the labels of picks whose options have gone', () => {
      const { rerender } = setup({ defaultValue: ['anna'] });
      rerender(<Combobox label="People" options={[]} />);
      expect(chips()).toEqual(['Anna']);
    });

    it('shows the value of a pick it has no option for', () => {
      setup({ options: [], defaultValue: ['ghost'] });
      expect(chips()).toEqual(['ghost']);
    });
  });

  describe('chips', () => {
    it('removes a chip with its X and keeps focus in the input', async () => {
      const onValueChange = vi.fn();
      const { user } = setup({ defaultValue: ['anna', 'marek'], onValueChange });
      await user.click(input());
      await user.click(x('Anna'));
      expect(onValueChange).toHaveBeenLastCalledWith(['marek'], expect.anything());
      await waitFor(() => expect(chips()).toEqual(['Marek']));
      expect(input()).toHaveFocus();
      expect(announced()).toBe('Anna removed');
    });

    it('walks the chips with the arrows, from the start of the input and back', async () => {
      const { user } = setup({ defaultValue: ['anna', 'marek'] });
      await user.tab();
      expect(input()).toHaveFocus();
      await user.keyboard('{ArrowLeft}');
      expect(x('Marek')).toHaveFocus();
      await user.keyboard('{ArrowLeft}{ArrowLeft}');
      expect(x('Anna')).toHaveFocus();
      await user.keyboard('{End}');
      expect(input()).toHaveFocus();
      await user.keyboard('{ArrowLeft}{ArrowRight}');
      expect(input()).toHaveFocus();
    });

    it('turns the arrows round in a right-to-left field', async () => {
      const user = userEvent.setup();
      render(
        <div style={{ direction: 'rtl' }}>
          <Combobox label="People" options={options} defaultValue={['anna', 'marek']} />
        </div>,
      );
      await user.tab();
      await user.keyboard('{ArrowRight}');
      expect(x('Marek')).toHaveFocus();
      await user.keyboard('{ArrowRight}');
      expect(x('Anna')).toHaveFocus();
      await user.keyboard('{ArrowLeft}{ArrowLeft}');
      expect(input()).toHaveFocus();
    });

    it('closes the menu as focus goes to the chips', async () => {
      const { user } = setup({ defaultValue: ['anna'] });
      await user.click(input());
      await user.keyboard('{ArrowLeft}');
      await closed();
      expect(x('Anna')).toHaveFocus();
    });

    it.each(['{Backspace}', '{Delete}'])(
      'removes the chip in focus with %s and never loses focus',
      async (key) => {
        const { user } = setup({ defaultValue: ['anna', 'marek'] });
        await user.tab();
        await user.keyboard('{ArrowLeft}{ArrowLeft}');
        await user.keyboard(key);
        await waitFor(() => expect(chips()).toEqual(['Marek']));
        expect(x('Marek')).toHaveFocus();
        await user.keyboard(key);
        await waitFor(() => expect(chips()).toEqual([]));
        expect(input()).toHaveFocus();
      },
    );

    it('removes the last chip with Backspace in the empty input, one press at a time', async () => {
      const { user } = setup({ defaultValue: ['anna', 'marek'] });
      await user.tab();
      await user.keyboard('a{Backspace}');
      expect(chips()).toEqual(['Anna', 'Marek']);
      await user.keyboard('{Backspace}');
      await waitFor(() => expect(chips()).toEqual(['Anna']));
    });

    it('opens from a chip with ArrowDown, and takes typing to the input', async () => {
      const { user } = setup({ defaultValue: ['anna'] });
      await user.tab();
      await user.keyboard('{ArrowLeft}{ArrowDown}');
      expect(input()).toHaveFocus();
      expect(listbox()).toBeInTheDocument();
      await user.keyboard('{Escape}{ArrowLeft}');
      await closed();
      await user.keyboard('j');
      expect(input()).toHaveFocus();
      expect(input()).toHaveValue('j');
    });

    it('takes the words of the announcements', async () => {
      const { user } = setup({
        addedMessage: (labels) => `Dodano ${labels.join()}`,
        removedMessage: (labels) => `Usunięto ${labels.join()}`,
      });
      await user.click(input());
      await user.click(option('Anna'));
      expect(announced()).toBe('Dodano Anna');
      await user.click(x('Anna'));
      expect(announced()).toBe('Usunięto Anna');
    });
  });

  describe('Escape', () => {
    it('closes the menu, then leaves the picks alone', async () => {
      const onValueChange = vi.fn();
      const { user } = setup({ defaultValue: ['anna'], onValueChange });
      await user.click(input());
      await user.keyboard('{Escape}');
      await closed();
      await user.keyboard('{Escape}');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(chips()).toEqual(['Anna']);
    });

    it('closes the menu first and the dialog around it next', async () => {
      const user = userEvent.setup();
      render(
        <Dialog.Root defaultOpen>
          <Dialog.Portal>
            <Dialog.Popup>
              <Dialog.Title>Share</Dialog.Title>
              <Combobox label="People" options={options} defaultValue={['anna']} />
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>,
      );
      await user.click(input());
      await user.keyboard('{Escape}');
      await closed();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      // A chip in focus: Escape goes back to the input, not out of the dialog.
      await user.keyboard('{ArrowLeft}{Escape}');
      expect(input()).toHaveFocus();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });
  });

  describe('create', () => {
    function People({ onCreate }: { onCreate?: (text: string) => void }) {
      const [list, setList] = useState(options);
      const [value, setValue] = useState<readonly string[]>([]);
      return (
        <Combobox
          label="People"
          options={list}
          value={value}
          onValueChange={setValue}
          createLabel={(text) => `Invite “${text}”`}
          onCreate={(text) => {
            onCreate?.(text);
            setList((current) => [...current, { value: text, label: text }]);
            setValue((current) => [...current, text]);
          }}
        />
      );
    }

    it('offers what was typed when nothing matches, highlighted', async () => {
      const onCreate = vi.fn();
      const user = userEvent.setup();
      render(<People onCreate={onCreate} />);
      await user.type(input(), '  Zuza ');
      await waitFor(() => expect(highlighted()).toBe('Invite “Zuza”'));
      await user.keyboard('{Enter}');
      expect(onCreate).toHaveBeenCalledExactlyOnceWith('Zuza');
      await closed();
      expect(chips()).toEqual(['Zuza']);
      expect(input()).toHaveValue('');
      expect(announced()).toBe('Zuza added');
    });

    it('is not offered while something matches, or for no text', async () => {
      const user = userEvent.setup();
      render(<People />);
      await user.click(input());
      expect(screen.queryByRole('option', { name: /Invite/ })).not.toBeInTheDocument();
      await user.type(input(), 'ann');
      expect(screen.queryByRole('option', { name: /Invite/ })).not.toBeInTheDocument();
    });

    it('never gets into the value', async () => {
      const onValueChange = vi.fn();
      const onCreate = vi.fn();
      const { user } = setup({ onCreate, onValueChange });
      await user.type(input(), 'zz');
      await user.click(option('Create “zz”'));
      expect(onCreate).toHaveBeenCalledWith('zz');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(chips()).toEqual([]);
    });
  });

  describe('loading', () => {
    it('keeps the old results and marks the input busy', async () => {
      const { user, rerender } = setup({ filter: null });
      await user.type(input(), 'z');
      rerender(<Combobox label="People" options={options} filter={null} loading />);
      expect(input()).toHaveAttribute('aria-busy', 'true');
      expect(shown()).toHaveLength(options.length);
      expect(document.querySelector('[data-field-loading]')).toBeInTheDocument();
    });

    it('says that it is searching, not that there is nothing', async () => {
      const onCreate = () => {};
      const { user, rerender } = setup({ options: [], loading: true, onCreate });
      await user.type(input(), 'z');
      expect(screen.getAllByText('Searching…').length).toBeGreaterThan(0);
      expect(screen.queryByText('No results')).not.toBeInTheDocument();
      expect(shown()).toEqual([]);
      expect(counted()).toBe('');

      rerender(<Combobox label="People" options={[]} onCreate={onCreate} />);
      await waitFor(() => expect(screen.getAllByText('No results').length).toBeGreaterThan(0));
      expect(shown()).toEqual(['Create “z”']);
    });

    it('takes the loading of a Field', () => {
      render(
        <Field label="People" status="validating">
          <Combobox options={options} />
        </Field>,
      );
      expect(input()).toHaveAttribute('aria-busy', 'true');
    });
  });

  describe('single', () => {
    const single = (props: Partial<ComboboxProps<false>> = {}) => {
      const user = userEvent.setup();
      const view = render(
        <Combobox multiple={false} label="Owner" options={options} {...props} />,
      );
      return { user, ...view };
    };

    it('puts the label of the pick in the input', async () => {
      const onValueChange = vi.fn();
      const { user } = single({ onValueChange });
      await user.type(input(), 'mar');
      await user.click(option('Marek'));
      expect(onValueChange).toHaveBeenLastCalledWith('marek', expect.anything());
      await closed();
      expect(input()).toHaveValue('Marek');
      expect(chips()).toEqual([]);
      expect(announced()).toBe('');
    });

    it('shows every option when it opens on a pick', async () => {
      const { user } = single({ defaultValue: 'anna' });
      expect(input()).toHaveValue('Anna');
      await user.click(input());
      expect(shown()).toHaveLength(options.length);
      expect(option('Anna')).toHaveAttribute('aria-selected', 'true');
      expect(listbox()).not.toHaveAttribute('aria-multiselectable');
    });

    it('goes back to the pick after a search that picked nothing', async () => {
      const { user } = single({ defaultValue: 'anna' });
      await user.click(input());
      await user.keyboard('x');
      await user.tab();
      await waitFor(() => expect(input()).toHaveValue('Anna'));
    });

    it('drops the pick when the text is deleted', async () => {
      const onValueChange = vi.fn();
      const { user } = single({ defaultValue: 'anna', onValueChange });
      await user.clear(input());
      expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
    });

    it('follows a value set from outside', () => {
      const { rerender } = render(
        <Combobox multiple={false} label="Owner" options={options} value="anna" />,
      );
      rerender(<Combobox multiple={false} label="Owner" options={options} value="ola" />);
      expect(input()).toHaveValue('Ola');
      rerender(<Combobox multiple={false} label="Owner" options={options} value={null} />);
      expect(input()).toHaveValue('');
    });
  });

  describe('control', () => {
    it('keeps a value its parent refuses to change', async () => {
      const onValueChange = vi.fn();
      const { user } = setup({ value: ['anna'], onValueChange });
      await user.click(input());
      await user.click(option('Marek'));
      expect(onValueChange).toHaveBeenCalledWith(['anna', 'marek'], expect.anything());
      expect(chips()).toEqual(['Anna']);
      expect(announced()).toBe('');
      await user.click(x('Anna'));
      expect(chips()).toEqual(['Anna']);
    });

    it('keeps a text its parent refuses to change', async () => {
      const onInputValueChange = vi.fn();
      const { user } = setup({ inputValue: 'ol', onInputValueChange });
      await user.type(input(), 'x');
      expect(onInputValueChange).toHaveBeenCalledWith('olx', expect.anything());
      expect(input()).toHaveValue('ol');
    });

    it('opens and closes as its parent says', async () => {
      const onOpenChange = vi.fn();
      const { user, rerender } = setup({ open: false, onOpenChange });
      await user.click(input());
      expect(onOpenChange).toHaveBeenLastCalledWith(true, expect.anything());
      expect(listbox()).not.toBeInTheDocument();
      rerender(<Combobox label="People" options={options} open onOpenChange={onOpenChange} />);
      expect(listbox()).toBeInTheDocument();
      await user.keyboard('{Escape}');
      expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
      expect(listbox()).toBeInTheDocument();
    });

    it('can be open at first', () => {
      setup({ defaultOpen: true });
      expect(listbox()).toBeInTheDocument();
    });

    it('closes when Tab takes focus away', async () => {
      const user = userEvent.setup();
      render(
        <>
          <Combobox label="People" options={options} />
          <button type="button">Next</button>
        </>,
      );
      await user.click(input());
      await user.tab();
      await closed();
    });
  });

  describe('forms', () => {
    function InForm({ onSubmit }: { onSubmit: (data: FormData) => void }) {
      return (
        <Form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit(new FormData(event.currentTarget));
          }}
        >
          <Combobox label="People" name="people" options={options} defaultValue={['anna']} />
          <Combobox
            multiple={false}
            label="Owner"
            name="owner"
            options={options}
            defaultValue="marek"
          />
          <button type="submit">Save</button>
          <button type="reset">Reset</button>
        </Form>
      );
    }

    it('submits one value for each pick, and resets', async () => {
      const onSubmit = vi.fn<(data: FormData) => void>();
      const user = userEvent.setup();
      render(<InForm onSubmit={onSubmit} />);
      const [people, owner] = screen.getAllByRole('combobox') as [HTMLElement, HTMLElement];
      await user.type(people, 'ole');
      await user.click(option('Olek'));
      await user.clear(owner);
      await user.type(owner, 'jo');
      await user.click(option('Jola'));
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSubmit.mock.lastCall![0].getAll('people')).toEqual(['anna', 'olek']);
      expect(onSubmit.mock.lastCall![0].getAll('owner')).toEqual(['jola']);

      await user.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(chips()).toEqual(['Anna']));
      expect(owner).toHaveValue('Marek');
      expect(people).toHaveValue('');
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSubmit.mock.lastCall![0].getAll('people')).toEqual(['anna']);
      expect(onSubmit.mock.lastCall![0].getAll('owner')).toEqual(['marek']);
    });

    it('asks for at least one pick when required', async () => {
      const onSubmit = vi.fn();
      const user = userEvent.setup();
      render(
        <Form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <Combobox label="People" name="people" required options={options} />
          <button type="submit">Save</button>
        </Form>,
      );
      expect(input()).toHaveAttribute('aria-required', 'true');
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSubmit).not.toHaveBeenCalled();
      await waitFor(() => expect(input()).toHaveAttribute('aria-invalid', 'true'));
      expect(input()).toHaveFocus();

      await user.click(input());
      await user.click(option('Anna'));
      await user.keyboard('{Escape}');
      await closed();
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSubmit).toHaveBeenCalledOnce();
    });

    it('shows an error and marks the input invalid', () => {
      setup({ error: 'Pick at least one person.' });
      expect(input()).toHaveAttribute('aria-invalid', 'true');
      expect(input()).toHaveAccessibleDescription('Pick at least one person.');
    });

    it('joins a Field, taking its label, description, name and error', async () => {
      const onSubmit = vi.fn<(data: FormData) => void>();
      const user = userEvent.setup();
      render(
        <LurtForm
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit(new FormData(event.currentTarget));
          }}
        >
          <Field name="team" label="Team" description="Who works on it.">
            <Combobox options={options} defaultValue={['ola']} />
          </Field>
          <button type="submit">Save</button>
        </LurtForm>,
      );
      expect(screen.getByRole('combobox', { name: 'Team' })).toHaveAccessibleDescription(
        'Ola Who works on it.',
      );
      expect(screen.getByRole('group', { name: 'Team' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSubmit.mock.lastCall![0].getAll('team')).toEqual(['ola']);
    });

    it('focuses the input from its label', async () => {
      const { user } = setup();
      await user.click(screen.getByText('People'));
      expect(input()).toHaveFocus();
    });
  });

  describe('disabled and read-only', () => {
    it('is off as a whole, chips too', async () => {
      const onValueChange = vi.fn();
      const { user } = setup({ disabled: true, defaultValue: ['anna'], onValueChange });
      expect(input()).toBeDisabled();
      expect(x('Anna')).toHaveAttribute('data-disabled');
      await user.click(input());
      expect(listbox()).not.toBeInTheDocument();
    });

    it.each([
      ['a disabled fieldset', 'fieldset'],
      ['a disabled Field', 'field'],
    ])('is off inside %s', (_, around) => {
      const combobox = <Combobox options={options} defaultValue={['anna']} aria-label="People" />;
      render(
        around === 'fieldset' ? (
          <fieldset disabled>{combobox}</fieldset>
        ) : (
          <Field label="People" disabled>
            {combobox}
          </Field>
        ),
      );
      expect(input()).toBeDisabled();
      expect(x('Anna')).toHaveAttribute('data-disabled');
    });

    it('takes no changes when read-only, and offers none', async () => {
      const onValueChange = vi.fn();
      const { user } = setup({
        readOnly: true,
        defaultValue: ['anna'],
        onValueChange,
        onCreate: () => {},
      });
      expect(screen.queryByRole('button', { name: 'Remove Anna' })).not.toBeInTheDocument();
      await user.tab();
      await user.keyboard('{Backspace}{ArrowDown}{ArrowDown}{Enter}');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(input()).toHaveAttribute('aria-readonly', 'true');
    });
  });

  describe('forwarding', () => {
    it('gives the ref, the attributes and the handlers to the input', async () => {
      const ref = createRef<HTMLInputElement>();
      const onKeyDown = vi.fn();
      const onBlur = vi.fn();
      const onFocus = vi.fn();
      const { user, container } = setup({
        ref,
        id: 'people',
        className: 'w-80',
        popupClassName: 'z-10',
        'aria-describedby': 'note',
        onKeyDown,
        onBlur,
        onFocus,
        autoFocus: false,
        // @ts-expect-error data attributes go through
        'data-testid': 'people',
      });
      expect(ref.current).toBe(input());
      expect(input()).toHaveAttribute('id', 'people');
      expect(input()).toHaveAttribute('data-testid', 'people');
      expect(input()).toHaveAttribute('aria-describedby', 'note');
      expect(container.firstElementChild).toHaveClass('w-80');
      await user.click(input());
      expect(onFocus).toHaveBeenCalled();
      expect(document.querySelector('[data-combobox-menu]')).toHaveClass('z-10');
      await user.keyboard('a');
      expect(onKeyDown).toHaveBeenCalled();
      await user.tab();
      expect(onBlur).toHaveBeenCalled();
    });

    it('lets the caller keep a key from the chips', async () => {
      const { user } = setup({
        defaultValue: ['anna'],
        onKeyDown: (event) => event.preventDefault(),
      });
      await user.tab();
      await user.keyboard('{Backspace}');
      expect(chips()).toEqual(['Anna']);
    });
  });

  it('works in Strict Mode, adding and removing', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <StrictMode>
        <Combobox label="People" options={options} />
      </StrictMode>,
    );
    await user.click(input());
    await user.click(option('Anna'));
    await user.click(option('Marek'));
    await user.click(x('Anna'));
    await waitFor(() => expect(chips()).toEqual(['Marek']));
    expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(5);
    unmount();
  });
});

describe('Combobox turned off for a while', () => {
  it('comes back when it is turned on again', async () => {
    const view = (disabled: boolean) => (
      <Combobox
        label="Fruit"
        options={[{ value: 'a', label: 'Apple' }]}
        defaultValue={['a']}
        disabled={disabled}
      />
    );
    const { rerender } = render(view(false));
    rerender(view(true));
    await waitFor(() => expect(screen.getByRole('combobox')).toBeDisabled());
    rerender(view(false));
    await waitFor(() => expect(screen.getByRole('combobox')).toBeEnabled());
    expect(screen.getByRole('button', { name: 'Remove Apple' })).toBeEnabled();
  });
});

describe('Combobox with something before its labels', () => {
  const mark = (name: string) => <span data-testid={`mark-${name}`}>{name[0]}</span>;
  const people = ['Anna', 'Marek', 'Ola'].map((label) => ({
    value: label.toLowerCase(),
    label,
    leading: mark(label.toLowerCase()),
  }));
  /** What leads the chips that are there, in their order. */
  const inChips = () =>
    [...document.querySelectorAll('[data-tag-value]:not([data-leaving]) [data-slot=tag]')].map(
      (chip) => chip.querySelector('[data-testid]')?.getAttribute('data-testid') ?? null,
    );
  /** What leads the text of the input. */
  const inInput = () =>
    document
      .querySelector('[data-combobox-leading]:not([data-ending-style]) [data-testid]')
      ?.getAttribute('data-testid') ?? null;

  it('shows it in the menu, hidden from the name of the option', async () => {
    const { user } = setup({ options: people, onCreate: () => {} });
    await user.click(input());
    expect(
      within(option('Marek')).getByTestId('mark-marek').closest('[data-leading]'),
    ).toHaveAttribute('aria-hidden', 'true');
    await expectNoA11yViolations();
  });

  it('shows it in the chips, which keep their names', async () => {
    const { user } = setup({ options: people, defaultValue: ['anna'] });
    expect(inChips()).toEqual(['mark-anna']);
    expect(screen.getByRole('button', { name: 'Remove Anna' })).toBeInTheDocument();
    expect(input()).toHaveAccessibleDescription('Anna');
    await user.click(input());
    await user.click(option('Ola'));
    expect(inChips()).toEqual(['mark-anna', 'mark-ola']);
  });

  it('follows a change of it, and keeps it for a pick whose option has gone', () => {
    const view = (options: typeof people) => (
      <Combobox label="People" options={options} value={['anna']} />
    );
    const { rerender } = render(view(people));
    rerender(view([{ ...people[0]!, leading: mark('other') }]));
    expect(inChips()).toEqual(['mark-other']);
    rerender(view([]));
    // As first seen: what is gone cannot change.
    expect(inChips()).toEqual(['mark-anna']);
  });

  it('gives a chip the room once its option arrives', () => {
    const view = (options: typeof people) => (
      <Combobox label="People" options={options} value={['anna']} />
    );
    const { rerender } = render(view([]));
    expect(inChips()).toEqual([null]);
    rerender(view(people));
    expect(inChips()).toEqual(['mark-anna']);
  });

  it('shows that of a single pick before the text, but not before a search', async () => {
    const user = userEvent.setup();
    render(<Combobox label="Assignee" options={people} multiple={false} defaultValue="anna" />);
    expect(inInput()).toBe('mark-anna');
    expect(input()).toHaveValue('Anna');
    await user.clear(input());
    await user.type(input(), 'Ol');
    await waitFor(() => expect(inInput()).toBeNull());
    await user.click(option('Ola'));
    expect(input()).toHaveValue('Ola');
    await waitFor(() => expect(inInput()).toBe('mark-ola'));
  });

  it('leaves the row as it was for options without any', () => {
    const { container } = render(<Combobox label="People" options={options} multiple={false} />);
    expect(container.querySelector('[data-combobox-leading]')).not.toBeInTheDocument();
    expect(container.querySelector('[data-leading]')).not.toBeInTheDocument();
  });
});
