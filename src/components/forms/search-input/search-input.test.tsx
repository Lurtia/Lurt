import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { hasFocus } from '../../../lib/has-focus';
import { renderInShadow } from '../../../test/shadow';
import { Field } from '../field';
import { SearchInput } from './search-input';
import * as stories from './search-input.stories';

const box = () => screen.getByRole('searchbox');
const clearButton = () => screen.queryByRole('button', { name: 'Clear search' });
const key = () => document.querySelector('kbd');

describe('SearchInput', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is a search box with "Search" in it', async () => {
    render(<SearchInput />);
    // The browser names it by the placeholder; the e2e tests check that.
    expect(box()).toHaveAttribute('placeholder', 'Search');
    expect(box()).toHaveAttribute('type', 'search');
    expect(box()).toHaveAttribute('enterkeyhint', 'search');
    expect(clearButton()).toBeNull();
    await expectNoA11yViolations();
  });

  it('takes the name of its label, or of a Field', () => {
    const { rerender } = render(<SearchInput label="Customer" />);
    expect(box()).toHaveAccessibleName('Customer');
    rerender(
      <Field label="Invoice">
        <SearchInput />
      </Field>,
    );
    expect(box()).toHaveAccessibleName('Invoice');
  });

  it('offers to clear what was typed, and keeps the focus in the input', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onChange = vi.fn();
    render(<SearchInput onValueChange={onValueChange} onChange={onChange} />);

    await user.type(box(), 'brand');
    expect(clearButton()).not.toBeNull();
    await user.click(clearButton()!);

    expect(box()).toHaveValue('');
    expect(box()).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith('', expect.anything());
    expect(onChange).toHaveBeenCalledTimes(6);
    expect(clearButton()).toBeNull();
  });

  it('can be cleared with the keyboard', async () => {
    const user = userEvent.setup();
    render(<SearchInput defaultValue="brand" />);
    await user.tab();
    await user.tab();
    expect(clearButton()).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(box()).toHaveValue('');
    expect(box()).toHaveFocus();
  });

  it('clears on Escape, and lets an empty field pass it on', async () => {
    const user = userEvent.setup();
    const outside = vi.fn();
    render(
      // eslint-disable-next-line jsx-a11y/no-static-element-interactions
      <div onKeyDown={outside}>
        <SearchInput defaultValue="brand" />
      </div>,
    );
    await user.click(box());
    await user.keyboard('{Escape}');
    expect(box()).toHaveValue('');
    expect(outside).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(outside).toHaveBeenCalledOnce();
  });

  it('leaves an Escape that ends a composition to the input method', () => {
    render(<SearchInput defaultValue="brand" />);
    fireEvent.keyDown(box(), { key: 'Escape', isComposing: true });
    // As Safari tells it.
    fireEvent.keyDown(box(), { key: 'Escape', keyCode: 229 });
    expect(box()).toHaveValue('brand');
  });

  it('leaves an Escape that the caller has taken', async () => {
    const user = userEvent.setup();
    render(<SearchInput defaultValue="brand" onKeyDown={(event) => event.preventDefault()} />);
    await user.click(box());
    await user.keyboard('{Escape}');
    expect(box()).toHaveValue('brand');
  });

  it('follows a controlled value, also one its parent keeps', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(<SearchInput value="brand" onValueChange={onValueChange} />);
    await user.click(clearButton()!);
    expect(onValueChange).toHaveBeenCalledWith('', expect.anything());
    expect(box()).toHaveValue('brand');
    expect(clearButton()).not.toBeNull();

    rerender(<SearchInput value="" onValueChange={onValueChange} />);
    expect(clearButton()).toBeNull();
  });

  it('brings the focus back when its parent empties it from the button', async () => {
    const user = userEvent.setup();
    function Parent() {
      const [value, setValue] = useState('brand');
      return (
        <>
          <SearchInput value={value} onValueChange={setValue} />
          <button type="button" onClick={() => setValue('')}>
            Reset
          </button>
        </>
      );
    }
    render(<Parent />);
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(clearButton()).toBeNull();
    expect(screen.getByRole('button', { name: 'Reset' })).toHaveFocus();
  });

  it('shows its shortcut only while there is nothing in it', async () => {
    const user = userEvent.setup();
    render(<SearchInput shortcut="⌘K" shortcutLabel="Command K" />);
    expect(key()).toHaveTextContent('Command K');
    await user.type(box(), 'b');
    expect(clearButton()).not.toBeNull();
    expect(key()).toBeNull();
    await user.clear(box());
    expect(key()).not.toBeNull();
  });

  it('shows neither button nor key when disabled, and no button when read-only', () => {
    const { rerender } = render(<SearchInput disabled defaultValue="brand" shortcut="⌘K" />);
    expect(box()).toBeDisabled();
    expect(clearButton()).toBeNull();

    rerender(<SearchInput key="empty" disabled shortcut="⌘K" />);
    expect(key()).toBeNull();

    rerender(<SearchInput key="read" readOnly defaultValue="brand" />);
    expect(clearButton()).toBeNull();
  });

  it('submits with its name, and a reset brings the button back', async () => {
    const user = userEvent.setup();
    render(
      <form aria-label="Find">
        <SearchInput name="query" defaultValue="brand" />
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>('form');
    expect(new FormData(form).get('query')).toBe('brand');

    await user.click(clearButton()!);
    expect(new FormData(form).get('query')).toBe('');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await vi.waitFor(() => expect(clearButton()).not.toBeNull());
    expect(box()).toHaveValue('brand');
  });

  it('forwards its ref, class and attributes', () => {
    const ref = createRef<HTMLInputElement>();
    const { container } = render(
      <StrictMode>
        <SearchInput ref={ref} className="w-60" data-testid="query" clearLabel="Effacer" />
      </StrictMode>,
    );
    expect(ref.current).toBe(box());
    expect(container.firstElementChild).toHaveClass('w-60');
    expect(box()).toHaveAttribute('data-testid', 'query');
  });

  it('draws the loading line and keeps its button', () => {
    render(<SearchInput defaultValue="brand" loading />);
    expect(box()).toHaveAttribute('aria-busy', 'true');
    expect(document.querySelector('[data-field-loading]')).not.toBeNull();
    expect(clearButton()).not.toBeNull();
  });

  it('marks a filled one, and says what is wrong', () => {
    render(<SearchInput variant="filled" error="Too short." />);
    expect(document.querySelector('[data-field-control]')).toHaveAttribute('data-variant', 'filled');
    expect(box()).toHaveAccessibleDescription('Too short.');
    expect(box()).toBeInvalid();
  });
});

describe('SearchInput in a shadow root', () => {
  it('keeps the focus when its parent empties it under the clear button', () => {
    const search = (value: string) => (
      <SearchInput aria-label="Search" value={value} onValueChange={() => {}} />
    );
    const view = renderInShadow(search('brand'));
    view.getByRole('button', { name: 'Clear search' }).focus();
    view.rerender(search(''));
    expect(hasFocus(view.getByRole('searchbox'))).toBe(true);
  });
});
