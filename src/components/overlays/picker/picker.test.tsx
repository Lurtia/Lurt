import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations } from '../../../test/a11y';
import { Modal, ModalContent } from '../modal';
import { Picker, type PickerOptions, type PickerProps } from './picker';

const options: PickerOptions = [
  { value: 'anna', label: 'Anna Kowalska', keywords: ['anna@lurt.dev'], shortcut: 'I' },
  {
    label: 'Team',
    options: [
      { value: 'jan', label: 'Jan Nowak', description: 'Design' },
      { value: 'piotr', label: 'Piotr Zieliński', unavailable: 'On leave' },
      { value: 'ola', label: 'Ola Lis', disabled: true },
    ],
  },
];

function Example<Multiple extends boolean | undefined = false>(
  props: Partial<PickerProps<Multiple>>,
) {
  return (
    <Picker<Multiple>
      label="Assignee"
      options={options}
      trigger={<button type="button">Assign</button>}
      {...(props as object)}
    />
  );
}

const trigger = () => screen.getByRole('button', { name: 'Assign' });
const input = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'Assignee' });
const option = (name: string | RegExp) => screen.getByRole('option', { name });
const highlighted = () => document.querySelector('[role="option"][data-highlighted]');
const open = async () => {
  await userEvent.click(trigger());
  await screen.findByRole('dialog', { name: 'Assignee' });
  await waitFor(() => expect(input()).toHaveFocus());
};
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

describe('Picker', () => {
  it('says why it opens, picks and closes', async () => {
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();
    render(<Example onValueChange={onValueChange} onOpenChange={onOpenChange} />);
    const reason = (name: string) => expect.objectContaining({ reason: name });
    await open();
    expect(onOpenChange).toHaveBeenLastCalledWith(true, reason('trigger-press'));
    await userEvent.click(option(/Anna/));
    expect(onValueChange).toHaveBeenLastCalledWith('anna', reason('item-press'));
    expect(onOpenChange).toHaveBeenLastCalledWith(false, reason('item-press'));
    await gone();
    await open();
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false, reason('escape-key'));
  });

  it('keeps its value and stays open when a pick is refused', async () => {
    const onOpenChange = vi.fn();
    render(<Example onValueChange={(_, details) => details.cancel()} onOpenChange={onOpenChange} />);
    await open();
    await userEvent.click(option(/Anna/));
    expect(option(/Anna/)).toHaveAttribute('aria-selected', 'false');
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it('stays shut, or open, when that change is cancelled', async () => {
    let refuse = true;
    render(<Example onOpenChange={(_, details) => refuse && details.cancel()} />);
    await userEvent.click(trigger());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    refuse = false;
    await open();
    refuse = true;
    await userEvent.click(option(/Anna/));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('opens from its trigger with the first row active, picks and gives focus back', async () => {
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    await open();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() => expect(highlighted()).toHaveTextContent('Anna'));
    expect(screen.getByRole('group', { name: 'Team' })).toBeInTheDocument();
    await expectNoA11yViolations();

    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith('jan', expect.anything());
    await gone();
    await waitFor(() => expect(trigger()).toHaveFocus());

    await open();
    expect(option('Jan Nowak')).toHaveAttribute('aria-selected', 'true');
    expect(option('Jan Nowak')).toHaveAttribute('data-selected');
    expect(option('Anna Kowalska')).toHaveAttribute('aria-selected', 'false');
    await userEvent.keyboard('{Escape}');
    await gone();
  });

  it('keeps the focus in its dialog through Tab and Shift+Tab', async () => {
    render(<Example footnote="Guests cannot be assigned." />);
    await open();
    await userEvent.tab();
    expect(input()).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(input()).toHaveFocus();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('closes from a button that Tab passes over, under the name it is given', async () => {
    render(<Example closeLabel="Zamknij" />);
    await open();
    const close = screen.getByRole('button', { name: 'Zamknij' });
    expect(close).toHaveAttribute('tabindex', '-1');
    await userEvent.click(close);
    await gone();
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('describes a row and says why one is blocked', async () => {
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();
    render(<Example onValueChange={onValueChange} onOpenChange={onOpenChange} />);
    await open();
    expect(option('Jan Nowak')).toHaveAccessibleDescription('Design');
    const blocked = option('Piotr Zieliński');
    expect(blocked).toHaveAttribute('aria-disabled', 'true');
    expect(blocked).toHaveAccessibleDescription('On leave');
    expect(option('Ola Lis')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await waitFor(() => expect(highlighted()).toBe(blocked));
    await userEvent.keyboard('{Enter}');
    await userEvent.click(blocked);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it('searches labels and keywords, and empties the search as it closes', async () => {
    const onQueryChange = vi.fn();
    render(<Example onQueryChange={onQueryChange} />);
    await open();
    await userEvent.keyboard('lurt.dev');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    expect(option('Anna Kowalska')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('1 result');
    await userEvent.clear(input());
    await userEvent.keyboard('zzz');
    await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(0));
    expect(screen.getByRole('status')).toHaveTextContent('No results');
    await userEvent.keyboard('{Escape}');
    await gone();
    expect(onQueryChange).toHaveBeenLastCalledWith('');
    await open();
    expect(input()).toHaveValue('');
  });

  it('keeps open and toggles with several picks', async () => {
    const onValueChange = vi.fn();
    render(<Example multiple defaultValue={['anna']} onValueChange={onValueChange} />);
    await open();
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
    await userEvent.click(option('Jan Nowak'));
    expect(onValueChange).toHaveBeenLastCalledWith(['anna', 'jan'], expect.anything());
    await userEvent.click(option('Anna Kowalska'));
    expect(onValueChange).toHaveBeenLastCalledWith(['jan'], expect.anything());
    expect(option('Anna Kowalska')).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(input()).toHaveFocus();
    await expectNoA11yViolations();
  });

  it('keeps a value the parent refuses to change', async () => {
    render(<Example value="anna" />);
    await open();
    await userEvent.click(option('Jan Nowak'));
    await gone();
    await open();
    expect(option('Anna Kowalska')).toHaveAttribute('aria-selected', 'true');
  });

  it('offers to create what it did not find', async () => {
    const onCreate = vi.fn();
    render(<Example onCreate={onCreate} />);
    await open();
    await userEvent.keyboard('Eve');
    const create = await screen.findByRole('option', { name: 'Create “Eve”' });
    await waitFor(() => expect(highlighted()).toBe(create));
    await userEvent.keyboard('{Enter}');
    expect(onCreate).toHaveBeenCalledWith('Eve');
    await gone();
  });

  it('says why it cannot create', async () => {
    const onCreate = vi.fn();
    render(<Example onCreate={onCreate} createUnavailable="Needs a connection" />);
    await open();
    await userEvent.keyboard('Eve');
    const create = await screen.findByRole('option', { name: 'Create “Eve”' });
    expect(create).toHaveAttribute('aria-disabled', 'true');
    expect(create).toHaveAccessibleDescription('Needs a connection');
    await userEvent.keyboard('{Enter}');
    await userEvent.click(create);
    expect(onCreate).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('leaves a server search alone and keeps the last results while loading', async () => {
    const list = (value: PickerOptions, loading: boolean) => (
      <Example filter={null} loading={loading} options={value} />
    );
    const { rerender } = render(list(options, false));
    await open();
    await userEvent.keyboard('qqq');
    expect(option('Anna Kowalska')).toBeInTheDocument();
    rerender(list([], true));
    expect(option('Anna Kowalska')).toBeInTheDocument();
    expect(input()).toHaveAttribute('aria-busy', 'true');
    rerender(list([{ value: 'new', label: 'Result' }], false));
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
  });

  it('opens without a trigger and returns focus where it was, or where it is told', async () => {
    function Rows({ elsewhere }: { elsewhere?: boolean }) {
      const [open, setOpen] = useState(false);
      const row = useRef<HTMLButtonElement>(null);
      const other = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button type="button" ref={row} onClick={() => setOpen(true)}>
            Row
          </button>
          <button type="button" ref={other}>
            Other
          </button>
          <Picker
            label="Assignee"
            options={options}
            open={open}
            onOpenChange={setOpen}
            anchor={row}
            {...(elsewhere && { finalFocus: other })}
          />
        </>
      );
    }
    const { unmount } = render(<Rows />);
    await userEvent.click(screen.getByRole('button', { name: 'Row' }));
    await waitFor(() => expect(input()).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await gone();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Row' })).toHaveFocus());
    unmount();

    render(<Rows elsewhere />);
    await userEvent.click(screen.getByRole('button', { name: 'Row' }));
    await waitFor(() => expect(input()).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await gone();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Other' })).toHaveFocus());
  });

  it('closes alone inside a dialog, and forwards to the popup', async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Modal defaultOpen>
        <ModalContent title="Issue">
          <Example ref={ref} className="extra" data-testid="popup" footnote="Only members" />
        </ModalContent>
      </Modal>,
    );
    await userEvent.click(trigger());
    await waitFor(() => expect(input()).toHaveFocus());
    expect(ref.current).toBe(screen.getByTestId('popup'));
    expect(ref.current).toHaveClass('extra');
    expect(ref.current).toHaveTextContent('Only members');
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Assignee' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('dialog', { name: 'Issue' })).toBeInTheDocument();
  });
});
