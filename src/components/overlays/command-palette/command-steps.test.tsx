import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations } from '../../../test/a11y';
import {
  CommandPalette,
  type CommandPaletteCommands,
  type CommandPaletteProps,
  type CommandPaletteStep,
} from './command-palette';
import { matchRanges } from './match-ranges';

const assign = vi.fn();

const commands: CommandPaletteCommands = [
  { value: 'assign', label: 'Assign to…', step: 'people' },
  { value: 'new', label: 'New issue', description: 'In the current team' },
  { value: 'archive', label: 'Archive issue', unavailable: 'Needs a connection' },
];

const steps: CommandPaletteStep[] = [
  {
    value: 'people',
    label: 'Assign',
    placeholder: 'Find a person…',
    commands: [
      { value: 'anna', label: 'Anna Kowalska', onSelect: assign },
      { value: 'jan', label: 'Jan Nowak', step: 'confirm' },
    ],
  },
  { value: 'confirm', label: 'Confirm', commands: [{ value: 'yes', label: 'Yes, assign' }] },
];

function Example(props: Partial<CommandPaletteProps>) {
  return <CommandPalette defaultOpen commands={commands} steps={steps} {...props} />;
}

const input = () => screen.getByRole<HTMLInputElement>('combobox');
const option = (name: string | RegExp) => screen.getByRole('option', { name });
const highlighted = () => document.querySelector('[role="option"][data-highlighted]');
const chip = () => screen.queryByRole('button', { name: /, back$/ });
const open = async () => {
  await screen.findByRole('dialog');
  await waitFor(() => expect(input()).toHaveFocus());
};

describe('CommandPalette steps', () => {
  it('highlights the first command of every list it comes to', async () => {
    render(
      <Example
        commands={[
          { value: 'new', label: 'New issue' },
          { value: 'assign', label: 'Assign to…', step: 'people' },
        ]}
      />,
    );
    await open();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(highlighted()).toHaveTextContent('Anna Kowalska'));
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(highlighted()).toHaveTextContent('Yes, assign'));
    // Back by each of the three ways.
    await userEvent.keyboard('{Backspace}');
    await waitFor(() => expect(highlighted()).toHaveTextContent('Anna Kowalska'));
    await userEvent.keyboard('{ArrowDown}{Escape}');
    await waitFor(() => expect(highlighted()).toHaveTextContent('New issue'));
    await userEvent.keyboard('{ArrowDown}{Enter}{ArrowDown}');
    await userEvent.click(chip()!);
    await waitFor(() => expect(highlighted()).toHaveTextContent('New issue'));
    expect(input()).toHaveAttribute('aria-activedescendant', highlighted()!.id);
  });

  it('highlights the first of a step the app moves to', async () => {
    const { rerender } = render(<Example path={[]} />);
    await open();
    await userEvent.keyboard('{ArrowDown}');
    rerender(<Example path={['people']} />);
    await waitFor(() => expect(highlighted()).toHaveTextContent('Anna Kowalska'));
  });

  it('stays in a step on the Backspace that ends a composition in Safari', async () => {
    const onPathChange = vi.fn();
    render(<Example onPathChange={onPathChange} />);
    await open();
    await userEvent.click(option('Assign to…'));
    // After compositionend, Safari sends the key with isComposing unset.
    fireEvent.keyDown(input(), { key: 'Backspace', keyCode: 229 });
    expect(onPathChange).toHaveBeenCalledTimes(1);
    expect(option('Anna Kowalska')).toBeInTheDocument();
  });

  it('goes to a step and back with Backspace and Escape', async () => {
    const onPathChange = vi.fn();
    const onOpenChange = vi.fn();
    render(<Example onPathChange={onPathChange} onOpenChange={onOpenChange} />);
    await open();
    expect(chip()).not.toBeInTheDocument();

    await userEvent.keyboard('ass');
    await userEvent.keyboard('{Enter}');
    expect(onPathChange).toHaveBeenLastCalledWith(['people']);
    expect(input()).toHaveValue('');
    expect(input()).toHaveAccessibleName('Assign, Find a person…');
    expect(input()).toHaveAttribute('placeholder', 'Find a person…');
    expect(screen.getByRole('listbox', { name: 'Assign' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Assign, back' })).toHaveTextContent('Assign');
    expect(screen.getByRole('status')).toHaveTextContent('Assign');
    await waitFor(() => expect(highlighted()).toHaveTextContent('Anna Kowalska'));

    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onPathChange).toHaveBeenLastCalledWith(['people', 'confirm']);
    await waitFor(() => expect(highlighted()).toHaveTextContent('Yes, assign'));
    await expectNoA11yViolations();

    // Text first: Backspace only leaves a step from an empty field.
    await userEvent.keyboard('a{Backspace}');
    expect(onPathChange).toHaveBeenLastCalledWith(['people', 'confirm']);
    await userEvent.keyboard('{Backspace}');
    expect(onPathChange).toHaveBeenLastCalledWith(['people']);
    await userEvent.keyboard('{Escape}');
    expect(onPathChange).toHaveBeenLastCalledWith([]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
    await waitFor(() => expect(chip()).not.toBeInTheDocument());

    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
  });

  it('goes back by its chip and keeps focus in the field', async () => {
    render(<Example />);
    await open();
    await userEvent.click(option('Assign to…'));
    await userEvent.click(screen.getByRole('button', { name: 'Assign, back' }));
    expect(option('Assign to…')).toBeInTheDocument();
    expect(input()).toHaveFocus();
  });

  it('runs a command of a step and closes, and opens at the start again', async () => {
    assign.mockClear();
    render(<Example defaultOpen={false} trigger={<button type="button">Search</button>} />);
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await open();
    await userEvent.keyboard('{Enter}{Enter}');
    expect(assign).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await open();
    expect(option('Assign to…')).toBeInTheDocument();
  });

  it('opens at a step, where Escape closes and there is nothing to go back to', async () => {
    const onOpenChange = vi.fn();
    render(<Example defaultPath={['people']} onOpenChange={onOpenChange} />);
    await open();
    expect(option('Anna Kowalska')).toBeInTheDocument();
    expect(chip()).not.toBeInTheDocument();
    await userEvent.keyboard('{Backspace}');
    expect(option('Anna Kowalska')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
  });

  it('stays put when the parent refuses the path', async () => {
    const onPathChange = vi.fn();
    render(<Example path={[]} onPathChange={onPathChange} />);
    await open();
    await userEvent.keyboard('{Enter}');
    expect(onPathChange).toHaveBeenLastCalledWith(['people']);
    expect(option('Assign to…')).toBeInTheDocument();
  });

  it('shows what a step holds now, and searches it its own way', async () => {
    const found: CommandPaletteStep = {
      value: 'search',
      label: 'Search',
      filter: null,
      commands: [{ value: 'a', label: 'WEB-1' }],
    };
    const { rerender } = render(<Example path={['search']} steps={[found]} />);
    await open();
    await userEvent.keyboard('zzz');
    expect(option('WEB-1')).toBeInTheDocument();
    rerender(
      <Example
        path={['search']}
        steps={[{ ...found, commands: [{ value: 'b', label: 'WEB-2' }] }]}
      />,
    );
    await waitFor(() => expect(option('WEB-2')).toBeInTheDocument());
  });
});

describe('CommandPalette rows', () => {
  it('describes a command, and says why one is blocked', async () => {
    const onSelect = vi.fn();
    const onOpenChange = vi.fn();
    render(<Example onSelect={onSelect} onOpenChange={onOpenChange} />);
    await open();
    expect(option('New issue')).toHaveAccessibleDescription('In the current team');
    const blocked = option('Archive issue');
    expect(blocked).toHaveAttribute('aria-disabled', 'true');
    expect(blocked).toHaveAccessibleDescription('Needs a connection');
    expect(blocked).toHaveTextContent('Needs a connection');

    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await waitFor(() => expect(highlighted()).toBe(blocked));
    expect(input()).toHaveAttribute('aria-activedescendant', blocked.id);
    await userEvent.keyboard('{Enter}');
    await userEvent.click(blocked);
    expect(onSelect).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    await expectNoA11yViolations();
  });

  it('becomes available and blocked again in place', async () => {
    const list = (unavailable?: string) => (
      <CommandPalette
        defaultOpen
        commands={[{ value: 'a', label: 'Invite', description: 'People', unavailable }]}
      />
    );
    const { rerender } = render(list());
    await open();
    const row = option('Invite');
    rerender(list('Needs a connection'));
    expect(option('Invite')).toBe(row);
    await waitFor(() => expect(row).toHaveAccessibleDescription('Needs a connection'));
    act(() => rerender(list()));
    expect(row).not.toHaveAttribute('aria-disabled');
  });

  it('marks what was typed, in the label and the description', async () => {
    render(<Example />);
    await open();
    const marks = () => [...document.querySelectorAll('mark')].map((mark) => mark.textContent);
    expect(marks()).toEqual([]);
    await userEvent.keyboard('ISS');
    await waitFor(() => expect(marks()).toEqual(['iss', 'iss']));
    expect(option('New issue')).toBeInTheDocument();
  });

  it('marks the ranges it is given, and nothing when told not to', async () => {
    const list = (highlightMatches: boolean) => (
      <CommandPalette
        defaultOpen
        highlightMatches={highlightMatches}
        filter={null}
        commands={[
          {
            value: 'a',
            label: 'Roadmap',
            description: 'Planning',
            labelMatches: [
              [0, 4],
              [2, 99],
            ],
          },
        ]}
      />
    );
    const { rerender } = render(list(true));
    await open();
    await userEvent.keyboard('x');
    const marks = () => [...document.querySelectorAll('mark')].map((mark) => mark.textContent);
    expect(marks()).toEqual(['Road', 'map']);
    expect(option('Roadmap')).toBeInTheDocument();
    rerender(list(false));
    expect(marks()).toEqual([]);
  });
});

describe('matchRanges', () => {
  it('ignores case and accents, and finds every place', () => {
    expect(matchRanges('Żółw and zolw', 'zol')).toEqual([
      [0, 3],
      [9, 12],
    ]);
    expect(matchRanges('Résumé', 'sume')).toEqual([[2, 6]]);
    expect(matchRanges('aaaa', 'aa')).toEqual([
      [0, 2],
      [2, 4],
    ]);
    expect(matchRanges('abc', '')).toEqual([]);
    expect(matchRanges('ab', 'abc')).toEqual([]);
  });
});
