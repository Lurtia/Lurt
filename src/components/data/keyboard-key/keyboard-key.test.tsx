// What jsdom cannot show (colours, sizes, motion, forced colours, direction) is
// in keyboard-key.e2e.ts. A key cap takes no focus, keys or pointer and holds no
// state of its own, so keyboard, focus, controlled values, disabled, forms and
// status messages do not apply.
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { KeyboardKey } from './keyboard-key';
import * as stories from './keyboard-key.stories';

const cap = (text: string) => screen.getByText(text).closest('kbd')!;

describe('KeyboardKey', () => {
  it('is a kbd element, small and not pressed by default', () => {
    render(<KeyboardKey>K</KeyboardKey>);
    const key = cap('K');
    expect(key).toHaveClass('min-h-5', 'text-label-2xs', 'bg-key', 'shadow-elevation-1');
    expect(key).not.toHaveAttribute('data-pressed');
    expect(key).not.toHaveAttribute('tabindex');
  });

  it('has a medium size', () => {
    render(<KeyboardKey size="md">Esc</KeyboardKey>);
    expect(cap('Esc')).toHaveClass('min-h-7', 'text-label-sm');
  });

  it('looks pressed, also in forced colours', () => {
    render(<KeyboardKey pressed>K</KeyboardKey>);
    const key = cap('K');
    expect(key).toHaveAttribute('data-pressed');
    expect(key).toHaveClass('bg-key-pressed', 'text-text', 'motion-key');
    expect(key).toHaveClass('forced-colors:bg-[Highlight]', 'forced-colors:forced-color-adjust-none');
    expect(key).not.toHaveClass('shadow-elevation-1');
  });

  it('lets go', () => {
    const { rerender } = render(<KeyboardKey pressed>K</KeyboardKey>);
    rerender(<KeyboardKey>K</KeyboardKey>);
    expect(cap('K')).not.toHaveAttribute('data-pressed');
    expect(cap('K')).toHaveClass('bg-key', 'shadow-elevation-1');
  });

  it('forwards its ref, attributes and handlers', () => {
    const ref = createRef<HTMLElement>();
    const onClick = vi.fn();
    render(
      <KeyboardKey
        ref={ref}
        id="save"
        title="Save"
        data-testid="key"
        aria-describedby="hint"
        style={{ marginTop: 2 }}
        className="rounded-full px-3"
        onClick={onClick}
      >
        S
      </KeyboardKey>,
    );
    const key = screen.getByTestId('key');
    expect(ref.current).toBe(key);
    expect(key).toHaveAttribute('id', 'save');
    expect(key).toHaveAttribute('title', 'Save');
    expect(key).toHaveAttribute('aria-describedby', 'hint');
    expect(key).toHaveStyle({ marginTop: '2px' });
    expect(key).toHaveClass('rounded-full', 'px-3');
    expect(key).not.toHaveClass('rounded-[6px]', 'px-1.5');
    fireEvent.click(key);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('keeps the direction the caller gives it', () => {
    render(<KeyboardKey dir="rtl">K</KeyboardKey>);
    expect(cap('K')).toHaveAttribute('dir', 'rtl');
  });

  it('gives text a direction of its own, whatever it is made of', () => {
    const number = 5;
    render(<KeyboardKey>F{number}</KeyboardKey>);
    const key = document.querySelector('kbd')!;
    expect(key.firstElementChild?.tagName).toBe('BDI');
    expect(key).toHaveTextContent('F5');
    expect(key.children).toHaveLength(1);
  });

  it('gives it to text beside parts that render nothing', () => {
    const modifier: string | undefined = undefined;
    render(
      <KeyboardKey>
        {modifier}
        {false}
        {null}[
      </KeyboardKey>,
    );
    expect(screen.getByText('[').tagName).toBe('BDI');
  });

  it('leaves elements as they are', () => {
    render(
      <KeyboardKey>
        <svg data-testid="icon" />
        Tab
      </KeyboardKey>,
    );
    expect(screen.getByTestId('icon').parentElement?.tagName).toBe('KBD');
    expect(document.querySelector('bdi')).toBeNull();
  });

  it('takes inner HTML', () => {
    render(<KeyboardKey dangerouslySetInnerHTML={{ __html: '&#8984;' }} />);
    expect(cap('⌘')).toBeInTheDocument();
  });

  it('says its label in place of a symbol', () => {
    render(<KeyboardKey accessibleLabel="Command">⌘</KeyboardKey>);
    const key = cap('⌘');
    expect(screen.getByText('⌘').closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.getByText('Command')).toHaveClass('sr-only');
    expect(screen.getByText('Command').parentElement).toBe(key);
    expect(key).not.toHaveAttribute('aria-label');
  });

  it('adds nothing for an empty label', () => {
    render(<KeyboardKey accessibleLabel="">K</KeyboardKey>);
    expect(cap('K').querySelector('[aria-hidden], .sr-only')).toBeNull();
  });

  it('renders with nothing on it', () => {
    render(
      <>
        <KeyboardKey data-testid="none" />
        <KeyboardKey data-testid="empty">{''}</KeyboardKey>
      </>,
    );
    expect(screen.getByTestId('none')).toBeEmptyDOMElement();
    expect(screen.getByTestId('empty')).toHaveTextContent('');
  });

  it('works in Strict Mode', () => {
    render(
      <StrictMode>
        <KeyboardKey accessibleLabel="Shift">⇧</KeyboardKey>
      </StrictMode>,
    );
    expect(screen.getAllByText('Shift')).toHaveLength(1);
  });

  it('is accessible inside a button and a sentence', async () => {
    render(
      <>
        <button type="button">
          Search <KeyboardKey accessibleLabel="Command">⌘</KeyboardKey>
          <KeyboardKey>K</KeyboardKey>
        </button>
        <p>
          Press <KeyboardKey>Esc</KeyboardKey> to close
        </p>
      </>,
    );
    expect(screen.getByRole('button')).toHaveAccessibleName(/^Search Command ?K$/);
    await expectNoA11yViolations();
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));
});
