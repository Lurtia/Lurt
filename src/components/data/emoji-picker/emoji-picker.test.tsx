import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { EmojiPicker, type EmojiPickerProps } from './emoji-picker';
import * as stories from './emoji-picker.stories';
import { defaultEmojis } from './emojis';
import { isEmoji, search } from './search';

function setup(props: Partial<EmojiPickerProps> = {}) {
  const onSelect = vi.fn();
  const view = render(<EmojiPicker onSelect={onSelect} {...props} />, { wrapper: StrictMode });
  return { ...view, onSelect, user: userEvent.setup() };
}

const field = () => screen.getByRole('searchbox', { name: 'Search emoji' });
/** The grid on show: one that is fading out is inert. */
const grid = () =>
  screen.getAllByRole('grid', { name: 'Emoji' }).find((each) => !each.closest('[inert]'))!;
const names = () =>
  within(grid())
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label'));
const button = (name: string) => within(grid()).getByRole('button', { name });

describe('search', () => {
  it('knows one emoji from text', () => {
    for (const emoji of ['👍', '❤️', '🇵🇱', '1️⃣', '👩🏽‍💻']) expect(isEmoji(emoji)).toBe(true);
    for (const text of ['', 'a', '1', '👍👍', 'ok 👍']) expect(isEmoji(text)).toBe(false);
  });

  it('finds by the start of words of the name and the keywords', () => {
    const found = (query: string) => search(defaultEmojis, query).map((entry) => entry.emoji);
    expect(found('  Thumbs UP ')).toEqual(['👍']);
    expect(found('lol')).toEqual(['😂']);
    // Not from the middle of a word.
    expect(found('art')).not.toContain('❤️');
    expect(found('')).toHaveLength(defaultEmojis.length);
    expect(found('zzzz nothing')).toEqual([]);
  });

  it('gives each emoji once', () => {
    expect(new Set(defaultEmojis.map((entry) => entry.emoji)).size).toBe(defaultEmojis.length);
    expect(defaultEmojis).toHaveLength(63);
  });
});

describe('EmojiPicker', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a searched grid of named buttons', async () => {
    const { container } = setup();
    expect(field()).toBeInTheDocument();
    expect(within(grid()).getAllByRole('row')).toHaveLength(9);
    expect(button('thumbs up')).toHaveTextContent('👍');
    await expectNoA11yViolations(container);
  });

  it('gives the emoji that is pressed', async () => {
    const { user, onSelect } = setup();
    await user.click(button('rocket'));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('🚀');
  });

  it('narrows to what is typed, says how many, and picks the first on Enter', async () => {
    const { user, onSelect } = setup();
    await user.type(field(), 'celebrate');
    expect(names()).toEqual(['party popper', 'raising hands', 'partying face']);
    expect(screen.getByRole('status')).toHaveTextContent('3 emoji found');
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('🎉');
  });

  it('leaves the Enter that ends a composition to the input method', async () => {
    const { user, onSelect } = setup();
    await user.type(field(), 'celebrate');
    fireEvent.keyDown(field(), { key: 'Enter', isComposing: true });
    // As Safari tells it.
    fireEvent.keyDown(field(), { key: 'Enter', keyCode: 229 });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('says when nothing is found, and Enter picks nothing', async () => {
    const { user, onSelect } = setup();
    await user.keyboard('{Tab}{Enter}');
    await user.type(field(), 'qqq{Enter}');
    expect(screen.getByText('No emoji found')).toBeInTheDocument();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('takes any emoji typed or pasted in', async () => {
    const { user, onSelect } = setup();
    await user.click(field());
    await user.paste('🦄');
    expect(names()).toEqual(['🦄']);
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('🦄');
  });

  it('does not submit a form around it', async () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const user = userEvent.setup();
    render(
      <form onSubmit={onSubmit}>
        <EmojiPicker />
        <button type="submit">Send</button>
      </form>,
    );
    await user.type(field(), 'fire{Enter}');
    await user.click(button('fire'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('is one Tab stop, moved by the arrows', async () => {
    const { user, onSelect } = setup();
    await user.tab();
    expect(field()).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(button('thumbs up')).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowDown}');
    expect(button('check mark button')).toHaveFocus();
    await user.keyboard('{End}');
    expect(button('flexed biceps')).toHaveFocus();
    await user.keyboard('{Home}{ArrowLeft}');
    expect(button('rocket')).toHaveFocus();
    await user.keyboard('{Control>}{End}{/Control}');
    expect(button('pizza')).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowRight}');
    expect(button('pizza')).toHaveFocus();
    await user.keyboard(' ');
    expect(onSelect).toHaveBeenLastCalledWith('🍕');
    await user.keyboard('{Control>}{Home}{/Control}{ArrowLeft}');
    expect(button('thumbs up')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(field()).toHaveFocus();
    // Tab goes back to where the arrows left.
    await user.keyboard('{ArrowDown}{ArrowRight}');
    await user.tab({ shift: true });
    expect(field()).toHaveFocus();
    await user.tab();
    expect(button('thumbs down')).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it('turns its arrows round from right to left', async () => {
    const user = userEvent.setup();
    render(<EmojiPicker style={{ direction: 'rtl' }} />);
    button('thumbs up').focus();
    await user.keyboard('{ArrowLeft}');
    expect(button('thumbs down')).toHaveFocus();
  });

  it('offers its own set in other words', async () => {
    const ref = createRef<HTMLDivElement>();
    const user = userEvent.setup();
    render(
      <EmojiPicker
        ref={ref}
        className="mine"
        emojis={[{ emoji: '👍', name: 'tak' }]}
        labels={{ search: 'Szukaj', emptyMessage: 'Nic' }}
      />,
    );
    expect(ref.current).toHaveClass('mine');
    expect(button('tak')).toBeInTheDocument();
    await user.type(screen.getByRole('searchbox', { name: 'Szukaj' }), 'nie');
    expect(screen.getByText('Nic')).toBeInTheDocument();
  });
});
