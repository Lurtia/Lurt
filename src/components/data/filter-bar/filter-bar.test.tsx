import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { FilterBar, type FilterBarProps, type FilterField } from './filter-bar';
import * as stories from './filter-bar.stories';
import { FilterChip } from './filter-chip';

const fields: FilterField[] = [
  {
    id: 'status',
    label: 'Status',
    options: [
      { value: 'todo', label: 'Todo', count: 4 },
      { value: 'doing', label: 'Doing' },
      { value: 'done', label: 'Done' },
      { value: 'dropped', label: 'Dropped', disabled: true },
    ],
  },
  {
    id: 'due',
    label: 'Due',
    multiple: false,
    options: [
      { value: 'today', label: 'Today' },
      { value: 'week', label: 'This week' },
    ],
  },
];

const example = (props: Partial<FilterBarProps> = {}) => <FilterBar fields={fields} {...props} />;

const chip = (name: string) => screen.getByRole('button', { name });
const clearAll = () => screen.queryByRole('button', { name: 'Clear all' });
const option = (name: RegExp) => screen.getByRole('menuitemcheckbox', { name });

describe('FilterBar', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a named group with a chip for every field and nothing to clear', () => {
    render(example());
    expect(screen.getByRole('group', { name: 'Filters' })).toBeInTheDocument();
    expect(chip('Status')).toHaveAttribute('aria-haspopup', 'menu');
    expect(chip('Due')).toBeInTheDocument();
    expect(clearAll()).not.toBeInTheDocument();
  });

  it('sets several options from the menu of a chip and says them on it', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(example({ onValueChange }));
    await user.click(chip('Status'));
    await user.click(await screen.findByRole('menuitemcheckbox', { name: /^Done/ }));
    expect(onValueChange).toHaveBeenLastCalledWith({ status: ['done'] }, 'status');
    await user.click(option(/^Todo/));
    await user.click(option(/^Doing/));
    // The menu stays open; the chip reads in the order of the options.
    await user.keyboard('{Escape}');
    await waitFor(() => expect(chip('Status Todo, Doing +1')).toHaveFocus());
    expect(clearAll()).toBeInTheDocument();
  });

  it('takes one option where only one may be set, and closes', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(example({ onValueChange }));
    await user.click(chip('Due'));
    await user.click(await screen.findByRole('menuitemradio', { name: 'Today' }));
    expect(onValueChange).toHaveBeenLastCalledWith({ due: ['today'] }, 'due');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(chip('Due Today')).toBeInTheDocument();
  });

  it('works from the keyboard', async () => {
    const user = userEvent.setup();
    render(example());
    await user.tab();
    expect(chip('Status')).toHaveFocus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(option(/^Todo/)).toHaveFocus());
    await user.keyboard('{ArrowDown} {Escape}');
    await waitFor(() => expect(chip('Status Doing')).toHaveFocus());
    await user.tab();
    expect(chip('Remove Status filter')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(chip('Status')).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Remove Status filter' })).not.toBeInTheDocument();
  });

  it('removes one filter with its X, or all of them at once', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(example({ defaultValue: { status: ['done'], due: ['week'] }, onValueChange }));
    await user.click(chip('Remove Status filter'));
    expect(onValueChange).toHaveBeenLastCalledWith({ due: ['week'] }, 'status');
    await user.click(clearAll()!);
    expect(onValueChange).toHaveBeenLastCalledWith({}, undefined);
    expect(chip('Due')).toBeInTheDocument();
    await waitFor(() => expect(clearAll()).not.toBeInTheDocument());
    expect(document.activeElement).not.toBe(document.body);
  });

  it('keeps what its owner holds', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(example({ value: { status: ['done'] }, onValueChange }));
    await user.click(chip('Remove Status filter'));
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(chip('Status Done')).toBeInTheDocument();
  });

  it('shows a value it has no option for, and follows fields that change', () => {
    const { rerender } = render(example({ value: { status: ['gone'] } }));
    expect(chip('Status gone')).toBeInTheDocument();
    rerender(<FilterBar fields={[]} />);
    expect(screen.queryByRole('button', { name: /Due/ })).not.toBeInTheDocument();
  });

  it('turns off', async () => {
    const user = userEvent.setup();
    render(example({ disabled: true, defaultValue: { status: ['done'] } }));
    expect(chip('Status Done')).toBeDisabled();
    expect(chip('Remove Status filter')).toBeDisabled();
    expect(clearAll()).not.toBeInTheDocument();
    await user.click(chip('Due'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('speaks other words and forwards to the row', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      example({
        ref,
        className: 'mt-4',
        'aria-label': 'Filtry',
        defaultValue: { status: ['todo', 'done'] },
        clearLabel: 'Wyczyść',
        removeLabel: (field) => `Usuń ${field}`,
        formatValue: (labels) => `${labels.length} wybrane`,
      }),
    );
    expect(screen.getByRole('group', { name: 'Filtry' })).toBe(ref.current);
    expect(ref.current).toHaveClass('mt-4');
    expect(chip('Status 2 wybrane')).toBeInTheDocument();
    expect(chip('Usuń Status')).toBeInTheDocument();
    expect(chip('Wyczyść')).toBeInTheDocument();
  });

  it('works in Strict Mode, and is accessible with a menu open', async () => {
    const user = userEvent.setup();
    render(<StrictMode>{example({ defaultValue: { status: ['done'] } })}</StrictMode>);
    await user.click(chip('Status Done'));
    await screen.findByRole('menu');
    await expectNoA11yViolations();
  });
});

describe('FilterChip', () => {
  it('gives its ref and props to its button, and its class to the chip', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    render(<FilterChip ref={ref} label="Label" className="mt-2" data-x="1" onClick={onClick} />);
    expect(ref.current).toBe(chip('Label'));
    expect(ref.current).toHaveAttribute('data-x', '1');
    expect(ref.current!.closest('[data-slot=filter-chip]')).toHaveClass('mt-2');
    await user.click(ref.current!);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('has an X only when it has a value and something to call', () => {
    const { rerender } = render(<FilterChip label="Status" onRemove={() => {}} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    rerender(<FilterChip label="Status" value="Done" />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});
