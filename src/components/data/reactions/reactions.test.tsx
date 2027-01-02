import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Reactions, type Reaction, type ReactionsProps } from './reactions';
import * as stories from './reactions.stories';

const some: Reaction[] = [
  { emoji: '👍', count: 2, reacted: true, users: ['Ada', 'You'] },
  { emoji: '🎉', count: 1, users: ['Alan'] },
  { emoji: '👀', count: 4 },
];

function setup(props: Partial<ReactionsProps> = {}) {
  const onValueChange = vi.fn();
  const view = render(<Reactions defaultValue={some} onValueChange={onValueChange} {...props} />, {
    wrapper: StrictMode,
  });
  return { ...view, onValueChange, user: userEvent.setup() };
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const names = () =>
  within(screen.getByRole('group', { name: 'Reactions' }))
    .getAllByRole('button')
    .map((each) => each.getAttribute('aria-label'));

describe('Reactions', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a named group of toggles, with who reacted in their names', async () => {
    const { container } = setup();
    expect(names()).toEqual(['👍 2: Ada and You', '🎉 1: Alan', '👀 4', 'Add reaction']);
    expect(button(/👍/)).toHaveAttribute('aria-pressed', 'true');
    expect(button(/🎉/)).toHaveAttribute('aria-pressed', 'false');
    await expectNoA11yViolations(container);
  });

  it('adds the user’s own on a press, and takes it back on the next', async () => {
    const { user, onValueChange } = setup();
    await user.click(button(/🎉/));
    expect(button(/🎉/)).toHaveAccessibleName('🎉 2: Alan and You');
    expect(button(/🎉/)).toHaveAttribute('aria-pressed', 'true');
    expect(onValueChange).toHaveBeenLastCalledWith(
      [some[0], { emoji: '🎉', count: 2, reacted: true, users: ['Alan', 'You'] }, some[2]],
      { emoji: '🎉', action: 'add' },
    );
    await user.click(button(/🎉/));
    expect(button(/🎉/)).toHaveAccessibleName('🎉 1: Alan');
    expect(onValueChange).toHaveBeenLastCalledWith(
      [some[0], { emoji: '🎉', count: 1, reacted: false, users: ['Alan'] }, some[2]],
      { emoji: '🎉', action: 'remove' },
    );
  });

  it('removes a reaction nobody is left on, and moves the focus on', async () => {
    const { user, onValueChange } = setup({
      defaultValue: [{ emoji: '🚀', count: 1, reacted: true }, some[1]!],
    });
    await user.click(button('🚀 1'));
    await waitFor(() => expect(screen.queryByRole('button', { name: /🚀/ })).toBeNull());
    expect(onValueChange).toHaveBeenCalledWith([some[1]], { emoji: '🚀', action: 'remove' });
    expect(button(/🎉/)).toHaveFocus();
  });

  it('keeps no names where there were none', async () => {
    const { user } = setup();
    await user.click(button('👀 4'));
    expect(button('👀 5')).toHaveAttribute('aria-pressed', 'true');
  });

  it('names the current user as it is told', async () => {
    const { user } = setup({ currentUser: 'Grace' });
    await user.click(button(/🎉/));
    expect(button(/🎉/)).toHaveAccessibleName('🎉 2: Alan and Grace');
  });

  it('adds an emoji from the picker, and gives the focus back', async () => {
    const { user, onValueChange } = setup();
    await user.click(button('Add reaction'));
    const dialog = await screen.findByRole('dialog', { name: 'Add reaction' });
    await user.click(within(dialog).getByRole('button', { name: 'rocket' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(button('🚀 1: You')).toHaveAttribute('aria-pressed', 'true');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(expect.any(Array), {
      emoji: '🚀',
      action: 'add',
    });
    expect(button('Add reaction')).toHaveFocus();
  });

  it('joins an emoji already there, and takes nothing back by picking it', async () => {
    const { user, onValueChange } = setup();
    for (const name of ['party popper', 'thumbs up']) {
      await user.click(button('Add reaction'));
      await user.click(await screen.findByRole('button', { name }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
    expect(names().slice(0, 2)).toEqual(['👍 2: Ada and You', '🎉 2: Alan and You']);
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it('shows a controlled value, whatever is pressed', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Reactions value={some} onValueChange={onValueChange} />);
    await user.click(button(/🎉/));
    expect(button(/🎉/)).toHaveAccessibleName('🎉 1: Alan');
    expect(onValueChange).toHaveBeenCalledOnce();
    // The parent has not answered yet: the same is asked again, not its undoing.
    await user.click(button(/🎉/));
    expect(onValueChange.mock.calls.map(([, change]) => change.action)).toEqual(['add', 'add']);
    expect(onValueChange.mock.lastCall![0][1]).toMatchObject({ count: 2, reacted: true });
  });

  it('only shows them when read-only', async () => {
    const { user, onValueChange } = setup({ readOnly: true });
    expect(screen.queryByRole('button', { name: 'Add reaction' })).toBeNull();
    await user.click(button(/🎉/));
    expect(button(/🎉/)).toHaveAttribute('aria-disabled', 'true');
    expect(button(/🎉/)).toHaveAccessibleName('🎉 1: Alan');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('is out of reach when disabled', () => {
    setup({ disabled: true });
    for (const each of screen.getAllByRole('button')) expect(each).toBeDisabled();
  });

  it.each(['disabled', 'readOnly'] as const)('closes the picker for good once %s', async (prop) => {
    const user = userEvent.setup();
    const { rerender } = render(<Reactions defaultValue={some} />);
    await user.click(button('Add reaction'));
    await screen.findByRole('dialog');
    rerender(<Reactions defaultValue={some} {...{ [prop]: true }} />);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    rerender(<Reactions defaultValue={some} />);
    expect(button('Add reaction')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('speaks other words and takes the row’s props', async () => {
    const ref = createRef<HTMLDivElement>();
    const user = userEvent.setup();
    render(
      <Reactions
        ref={ref}
        className="mine"
        defaultValue={some}
        emojis={[{ emoji: '🦄', name: 'jednorożec' }]}
        labels={{
          group: 'Reakcje',
          add: 'Dodaj reakcję',
          names: (users) => users.join(', '),
          reaction: (emoji, count) => `${emoji} razy ${count}`,
          picker: { search: 'Szukaj' },
        }}
      />,
    );
    expect(ref.current).toHaveClass('mine');
    expect(screen.getByRole('group', { name: 'Reakcje' })).toBe(ref.current);
    expect(button('👍 razy 2')).toBeInTheDocument();
    await user.click(button('Dodaj reakcję'));
    expect(await screen.findByRole('searchbox', { name: 'Szukaj' })).toBeInTheDocument();
    expect(button('jednorożec')).toBeInTheDocument();
  });
});
