import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Bell, BellRing, Star } from 'lucide-react';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Toggle } from './toggle';
import * as stories from './toggle.stories';

// A Toggle is a button, not a form control: it has no name to submit and nothing
// to reset, so the checklist's forms point does not apply.

const icons = (element: HTMLElement) =>
  [...element.querySelectorAll('svg')].map(
    (svg) => svg.getAttribute('class')?.match(/lucide-([a-z-]+)/)?.[1],
  );

describe('Toggle', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a button that says whether it is pressed and does not submit', () => {
    render(<Toggle icon={<Star />}>Favorite</Toggle>);
    const toggle = screen.getByRole('button', { name: 'Favorite' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(toggle).toHaveAttribute('type', 'button');
  });

  it('defaults to the ghost XS variant', () => {
    render(<Toggle>Favorite</Toggle>);
    const toggle = screen.getByRole('button');
    expect(toggle).toHaveClass('min-h-6', 'text-label-xs');
    expect(toggle).not.toHaveClass('border');
  });

  it('takes the outline variant and every size', () => {
    render(
      <Toggle variant="outline" size="lg">
        Favorite
      </Toggle>,
    );
    expect(screen.getByRole('button')).toHaveClass('border', 'min-h-12', 'text-label-lg');
  });

  it('is named by aria-label when it holds an icon alone', async () => {
    render(<Toggle aria-label="Favorite" icon={<Star />} />);
    expect(screen.getByRole('button', { name: 'Favorite' })).not.toHaveAttribute('data-label');
    await expectNoA11yViolations();
  });

  it('presses and releases by click, Space and Enter', async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    render(<Toggle onPressedChange={onPressedChange}>Favorite</Toggle>);
    const toggle = screen.getByRole('button');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard(' ');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await user.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(onPressedChange.mock.calls.map(([pressed]) => pressed)).toEqual([true, false, true]);
  });

  it('starts from defaultPressed', () => {
    render(<Toggle defaultPressed>Favorite</Toggle>);
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('stays at a controlled value the parent does not change', async () => {
    const onPressedChange = vi.fn();
    render(
      <Toggle pressed={false} onPressedChange={onPressedChange}>
        Favorite
      </Toggle>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onPressedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
  });

  it('follows a controlled value', async () => {
    function Controlled() {
      const [pressed, setPressed] = useState(false);
      return (
        <Toggle pressed={pressed} onPressedChange={setPressed}>
          Favorite
        </Toggle>
      );
    }
    render(<Controlled />);
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('can have a change canceled', async () => {
    render(<Toggle onPressedChange={(_, details) => details.cancel()}>Favorite</Toggle>);
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
  });

  it('does nothing when disabled', async () => {
    const onPressedChange = vi.fn();
    const onClick = vi.fn();
    render(
      <Toggle disabled onPressedChange={onPressedChange} onClick={onClick}>
        Favorite
      </Toggle>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toBeDisabled();
    expect(onPressedChange).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('passes the ref, classes, attributes and handlers to the button', async () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    render(
      <Toggle
        ref={ref}
        className="min-h-14"
        style={{ order: 2 }}
        id="favorite"
        data-testid="toggle"
        aria-describedby="hint"
        onClick={onClick}
      >
        Favorite
      </Toggle>,
    );
    const toggle = screen.getByTestId('toggle');
    expect(ref.current).toBe(toggle);
    expect(toggle).toHaveClass('min-h-14');
    expect(toggle).not.toHaveClass('min-h-6');
    expect(toggle).toHaveStyle({ order: '2' });
    expect(toggle).toHaveAttribute('id', 'favorite');
    expect(toggle).toHaveAttribute('aria-describedby', 'hint');
    await userEvent.click(toggle);
    expect(onClick).toHaveBeenCalledOnce();
    // The caller's handler does not replace the toggle's.
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });

  it('reads text and numbers as one label', () => {
    render(<Toggle>Likes {3}</Toggle>);
    expect(screen.getByRole('button', { name: 'Likes 3' })).toBeInTheDocument();
  });

  it('keeps a label of elements as it is', () => {
    render(
      <Toggle>
        <em>Very</em> good
      </Toggle>,
    );
    expect(screen.getByRole('button', { name: 'Very good' }).querySelector('em')).not.toBeNull();
  });

  it('gives a letter or two no padding of its own, so that it is a circle', () => {
    render(
      <>
        <Toggle>M</Toggle>
        <Toggle>Mon</Toggle>
        <Toggle icon={<Star />}>M</Toggle>
      </>,
    );
    const [letter, word, withIcon] = screen.getAllByText(/^M/);
    expect(letter).not.toHaveClass('ps-1');
    expect(word).toHaveClass('ps-1');
    expect(withIcon).toHaveClass('ps-1');
  });

  it('lets a very long word break', () => {
    render(<Toggle>Donaudampfschifffahrtsgesellschaft</Toggle>);
    expect(screen.getByRole('button')).toHaveClass('wrap-anywhere');
  });

  it('takes an empty label as none', () => {
    render(<Toggle aria-label="Empty">{''}</Toggle>);
    expect(screen.getByRole('button')).not.toHaveAttribute('data-label');
    expect(screen.getByRole('button')).toHaveTextContent('');
  });

  it('replaces a label and an icon, leaving only the new ones', async () => {
    const { rerender } = render(<Toggle icon={<Bell />}>Notify</Toggle>);
    rerender(<Toggle icon={<BellRing />}>Notifying</Toggle>);
    const toggle = screen.getByRole('button');
    await waitFor(() => expect(toggle).toHaveTextContent(/^Notifying$/));
    await waitFor(() => expect(icons(toggle)).toEqual(['bell-ring']));
  });

  it('drops an icon that is taken away', async () => {
    const { rerender } = render(<Toggle icon={<Star />}>Favorite</Toggle>);
    rerender(<Toggle>Favorite</Toggle>);
    await waitFor(() => expect(icons(screen.getByRole('button'))).toEqual([]));
  });

  it('works in Strict Mode', async () => {
    render(
      <StrictMode>
        <Toggle>Favorite</Toggle>
      </StrictMode>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Favorite' }));
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });
});
