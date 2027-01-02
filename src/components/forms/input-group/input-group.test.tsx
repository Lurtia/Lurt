import { Form } from '@base-ui/react/form';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Copy, Mail, X } from 'lucide-react';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { hasFocus } from '../../../lib/has-focus';
import { renderInShadow } from '../../../test/shadow';
import { Field } from '../field/field';
import { InputAddon } from './input-addon';
import { InputAddonButton, InputAddonIconButton } from './input-addon-button';
import { InputAddonSelect, type InputAddonSelectProps } from './input-addon-select';
import { InputGroup } from './input-group';
import * as stories from './input-group.stories';

const options = [
  { value: 'usd', label: 'USD' },
  { value: 'eur', label: 'EUR' },
];

const currency = (props: Partial<InputAddonSelectProps> = {}) => (
  <InputAddonSelect aria-label="Currency" options={options} defaultValue="usd" {...props} />
);

const input = () => screen.getByRole('textbox');
const control = () => input().parentElement!;

/** Long enough for an announcement, which is delayed twice. */
const announced = () => act(() => new Promise((resolve) => setTimeout(resolve, 300)));

describe('InputGroup', () => {
  it('is named by its label and described by its text addons and helper', () => {
    render(
      <InputGroup
        label="Website"
        helper="Where visitors find you."
        leadingAddon={<InputAddon>https://</InputAddon>}
        trailingAddon={<InputAddon>.dev</InputAddon>}
      />,
    );
    expect(screen.getByRole('textbox', { name: 'Website' })).toHaveAccessibleDescription(
      'https:// .dev Where visitors find you.',
    );
  });

  it('keeps a description of your own', () => {
    render(
      <>
        <p id="own">Own.</p>
        <InputGroup
          label="Price"
          aria-describedby="own"
          leadingAddon={<InputAddon>$</InputAddon>}
        />
      </>,
    );
    expect(input()).toHaveAccessibleDescription('Own. $');
  });

  it('hides an icon addon from screen readers', () => {
    render(
      <InputGroup
        label="Email"
        leadingAddon={
          <InputAddon variant="icon" data-testid="icon">
            <Mail />
          </InputAddon>
        }
      />,
    );
    expect(screen.getByTestId('icon')).toHaveAttribute('aria-hidden', 'true');
    expect(input()).not.toHaveAccessibleDescription();
  });

  it('passes input props and the ref to the input, and className to the outside', () => {
    const ref = createRef<HTMLInputElement>();
    const onFocus = vi.fn();
    const { container } = render(
      <InputGroup
        aria-label="Email"
        ref={ref}
        type="email"
        name="email"
        id="mail"
        data-x="1"
        style={{ color: 'red' }}
        onFocus={onFocus}
        className="w-40"
      />,
    );
    expect(input()).toHaveAttribute('type', 'email');
    expect(input()).toHaveAttribute('name', 'email');
    expect(input()).toHaveAttribute('id', 'mail');
    expect(input()).toHaveAttribute('data-x', '1');
    expect(input().style.color).toBe('red');
    expect(ref.current).toBe(input());
    expect(container.firstChild).toHaveClass('w-40');
    act(() => input().focus());
    expect(onFocus).toHaveBeenCalled();
  });

  it('forwards the ref, className and attributes of the addons', () => {
    const text = createRef<HTMLSpanElement>();
    const button = createRef<HTMLButtonElement>();
    const select = createRef<HTMLButtonElement>();
    render(
      <>
        <InputGroup
          aria-label="One"
          leadingAddon={
            <InputAddon ref={text} className="x-text" data-testid="text">
              $
            </InputAddon>
          }
          trailingAddon={
            <InputAddonButton ref={button} className="x-button">
              Copy
            </InputAddonButton>
          }
        />
        <InputGroup
          aria-label="Two"
          trailingAddon={currency({ ref: select, className: 'x-select', id: 'cur' })}
        />
      </>,
    );
    expect(text.current).toBe(screen.getByTestId('text'));
    expect(text.current).toHaveClass('x-text');
    expect(button.current).toBe(screen.getByRole('button', { name: 'Copy' }));
    expect(button.current).toHaveClass('x-button');
    expect(select.current).toBe(screen.getByRole('combobox'));
    expect(select.current).toHaveClass('x-select');
    expect(select.current).toHaveAttribute('id', 'cur');
  });

  it.each([
    ['sm', 'h-8', 'h-6', 'text-body-sm'],
    ['md', 'h-10', 'h-8', 'text-body-md'],
    ['lg', 'h-12', 'h-10', 'text-body-lg'],
  ] as const)('sizes %s', (size, height, addonHeight, text) => {
    render(
      <InputGroup
        aria-label="Name"
        size={size}
        leadingAddon={<InputAddon data-testid="text">a</InputAddon>}
        trailingAddon={
          <InputAddonIconButton aria-label="Copy">
            <Copy />
          </InputAddonIconButton>
        }
      />,
    );
    expect(control()).toHaveClass(height, 'rounded-control', 'field-border');
    expect(input()).toHaveClass(text);
    expect(screen.getByTestId('text')).toHaveClass(addonHeight, text);
    expect(screen.getByRole('button')).toHaveClass(addonHeight);
  });

  it('gives the focus to its own input on a press on the padding or a text', async () => {
    const user = userEvent.setup();
    render(
      <InputGroup
        aria-label="Price"
        leadingAddon={<InputAddon data-testid="text">$</InputAddon>}
        trailingAddon={currency()}
      />,
    );
    await user.click(screen.getByTestId('text'));
    expect(input()).toHaveFocus();
    act(() => input().blur());
    await user.click(control());
    expect(input()).toHaveFocus();
  });

  it('is tabbed through in reading order', async () => {
    const user = userEvent.setup();
    render(
      <InputGroup
        aria-label="Price"
        leadingAddon={currency()}
        trailingAddon={<InputAddonButton>Copy</InputAddonButton>}
      />,
    );
    await user.tab();
    expect(screen.getByRole('combobox', { name: 'Currency' })).toHaveFocus();
    await user.tab();
    expect(input()).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Copy' })).toHaveFocus();
  });

  it('presses an addon button with the keyboard', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <InputGroup
        aria-label="Link"
        trailingAddon={<InputAddonButton onClick={onClick}>Copy</InputAddonButton>}
      />,
    );
    act(() => screen.getByRole('button').focus());
    await user.keyboard('{Enter} ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('holds its own value, or the one it is given', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(
      <InputGroup aria-label="Name" defaultValue="a" onValueChange={onValueChange} />,
    );
    await user.type(input(), 'b');
    expect(input()).toHaveValue('ab');
    expect(onValueChange).toHaveBeenLastCalledWith('ab', expect.anything());
    rerender(<InputGroup key="held" aria-label="Name" value="held" onValueChange={() => {}} />);
    await user.type(input(), 'x');
    expect(input()).toHaveValue('held');
  });

  it('keeps the select value the parent refuses to change', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <InputGroup
        aria-label="Price"
        trailingAddon={currency({ value: 'usd', defaultValue: undefined, onValueChange })}
      />,
    );
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'EUR' }));
    expect(onValueChange).toHaveBeenCalledWith('eur', expect.anything());
    expect(screen.getByRole('combobox')).toHaveTextContent('USD');
  });

  it('picks from the addon select with the keyboard and returns the focus', async () => {
    const user = userEvent.setup();
    render(<InputGroup label="Price" trailingAddon={currency()} />);
    const select = screen.getByRole('combobox', { name: 'Currency' });
    act(() => select.focus());
    await user.keyboard('{Enter}');
    await screen.findByRole('listbox', { name: 'Currency' });
    await waitFor(() => expect(screen.getByRole('option', { name: 'USD' })).toHaveFocus());
    await user.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(select).toHaveFocus();
    expect(select).toHaveTextContent('EUR');
    // The select did not take the label or the description of the group.
    expect(screen.getByRole('textbox', { name: 'Price' })).toBeInTheDocument();
    expect(select).not.toHaveAccessibleDescription();
  });

  it('closes the addon menu with Escape', async () => {
    const user = userEvent.setup();
    render(<InputGroup aria-label="Price" trailingAddon={currency()} />);
    await user.click(screen.getByRole('combobox'));
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(screen.getByRole('combobox')).toHaveFocus();
  });

  it('is accessible with the addon menu open and with an error', async () => {
    const user = userEvent.setup();
    render(<InputGroup label="Price" error="Too high." trailingAddon={currency()} />);
    await expectNoA11yViolations();
    await user.click(screen.getByRole('combobox'));
    await screen.findByRole('listbox');
    await expectNoA11yViolations();
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('disables the input and every control in an addon', () => {
    render(
      <InputGroup
        label="Price"
        disabled
        leadingAddon={<InputAddonButton>Copy</InputAddonButton>}
        trailingAddon={currency()}
      />,
    );
    expect(input()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Copy' })).toBeDisabled();
    expect(screen.getByRole('combobox')).toHaveAttribute('data-disabled');
  });

  it('is disabled, addons and all, by a fieldset around it', () => {
    render(
      <fieldset disabled>
        <InputGroup
          label="Price"
          leadingAddon={<InputAddonButton>Copy</InputAddonButton>}
          trailingAddon={currency()}
        />
      </fieldset>,
    );
    expect(input()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Copy' })).toBeDisabled();
    expect(screen.getByRole('combobox')).toBeDisabled();
  });

  it('is named, described and marked by a Field around it', () => {
    render(
      <Field label="Price" description="Before tax." status="invalid" message="Too high.">
        <InputGroup leadingAddon={<InputAddon>$</InputAddon>} trailingAddon={currency()} />
      </Field>,
    );
    const price = screen.getByRole('textbox', { name: 'Price' });
    expect(price).toHaveAccessibleDescription(/\$/);
    expect(price).toHaveAccessibleDescription(/Before tax\./);
    expect(price).toHaveAccessibleDescription(/Too high\./);
    expect(price).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('combobox', { name: 'Currency' })).toHaveTextContent('USD');
  });

  it('is disabled, addons and all, by a Field around it', () => {
    render(
      <Field label="Price" disabled>
        <InputGroup
          leadingAddon={<InputAddonButton>Copy</InputAddonButton>}
          trailingAddon={currency()}
        />
      </Field>,
    );
    expect(input()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Copy' })).toBeDisabled();
    expect(screen.getByRole('combobox')).toHaveAttribute('data-disabled');
  });

  it('disables one addon alone and leaves the input on', () => {
    render(<InputGroup aria-label="Price" trailingAddon={currency({ disabled: true })} />);
    expect(input()).toBeEnabled();
    expect(screen.getByRole('combobox')).toHaveAttribute('data-disabled');
  });

  it('keeps the error invalid state and announces a new error once', async () => {
    const { rerender } = render(<InputGroup label="Price" />);
    rerender(<InputGroup label="Price" error="Enter a price." />);
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(input()).toHaveAccessibleDescription('Enter a price.');
    await announced();
    expect(screen.getByRole('status')).toHaveTextContent('Price: Enter a price.');
  });

  it('submits and resets with its form, with the value of the select', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(Object.fromEntries(new FormData(event.currentTarget)));
        }}
      >
        <InputGroup
          label="Amount"
          name="amount"
          defaultValue="10"
          trailingAddon={currency({ name: 'currency' })}
        />
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
      </Form>,
    );
    await user.clear(input());
    await user.type(input(), '25');
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'EUR' }));
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenLastCalledWith({ amount: '25', currency: 'eur' });
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(screen.getByRole('combobox')).toHaveTextContent('USD'));
    expect(input()).toHaveValue('10');
  });

  it('shows what the browser reports for a required field', async () => {
    const user = userEvent.setup();
    render(
      <Form onSubmit={(event) => event.preventDefault()}>
        <InputGroup label="Amount" name="amount" required trailingAddon={currency()} />
        <button type="submit">Save</button>
      </Form>,
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(input()).toHaveAttribute('aria-invalid', 'true'));
    expect(input()).toHaveFocus();
  });

  it('moves the focus to the input when a focused button leaves', async () => {
    const user = userEvent.setup();
    function Search() {
      const [query, setQuery] = useState('tokens');
      return (
        <InputGroup
          aria-label="Search"
          value={query}
          onValueChange={setQuery}
          trailingAddon={
            query ? (
              <InputAddonIconButton aria-label="Clear" onClick={() => setQuery('')}>
                <X />
              </InputAddonIconButton>
            ) : null
          }
        />
      );
    }
    render(
      <StrictMode>
        <Search />
      </StrictMode>,
    );
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(input()).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
  });

  it('adds, removes and swaps addons while they are toggled fast', async () => {
    const { rerender } = render(<InputGroup aria-label="Name" />);
    const text = <InputAddon key="text">https://</InputAddon>;
    const button = <InputAddonButton key="button">Copy</InputAddonButton>;
    for (const addon of [text, button, null, text, button, text]) {
      rerender(<InputGroup aria-label="Name" leadingAddon={addon} />);
    }
    await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
    expect(screen.getByText('https://')).toBeInTheDocument();
    expect(input()).toHaveAccessibleDescription('https://');
    rerender(<InputGroup aria-label="Name" />);
    await waitFor(() => expect(screen.queryByText('https://')).toBeNull());
    expect(input()).not.toHaveAccessibleDescription();
  });

  it('draws an empty text addon without a pill', () => {
    render(<InputGroup aria-label="Name" leadingAddon={<InputAddon data-testid="empty" />} />);
    expect(screen.getByTestId('empty')).toHaveClass('px-0', 'min-w-0', 'bg-transparent');
  });

  it('unmounts in the middle of a change', () => {
    const { rerender, unmount } = render(
      <InputGroup aria-label="Name" leadingAddon={<InputAddon>a</InputAddon>} />,
    );
    rerender(<InputGroup aria-label="Name" />);
    expect(() => unmount()).not.toThrow();
  });
});

describe('InputGroup in a shadow root', () => {
  it('moves the focus to the input when a focused button leaves', () => {
    const group = (clear: boolean) => (
      <InputGroup
        aria-label="Search"
        trailingAddon={
          clear ? (
            <InputAddonIconButton aria-label="Clear">
              <X />
            </InputAddonIconButton>
          ) : null
        }
      />
    );
    const view = renderInShadow(group(true));
    view.getByRole('button', { name: 'Clear' }).focus();
    view.rerender(group(false));
    expect(hasFocus(view.getByRole('textbox', { name: 'Search' }))).toBe(true);
  });
});
