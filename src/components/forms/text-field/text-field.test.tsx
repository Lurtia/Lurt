import { Form } from '@base-ui/react/form';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Check, Search } from 'lucide-react';
import { createRef, StrictMode, useState } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { hasFocus } from '../../../lib/has-focus';
import { renderInShadow } from '../../../test/shadow';
import { TextField } from './text-field';
import * as stories from './text-field.stories';

const control = () => screen.getByRole('textbox').parentElement!;

/** Long enough for an announcement, which is delayed twice. */
const announced = () => act(() => new Promise((resolve) => setTimeout(resolve, 300)));
const announcements = () => screen.queryAllByRole('status').map((region) => region.textContent);

describe('TextField', () => {
  it('is named by its label and described by the helper text', () => {
    render(<TextField label="Email" helper="We never share it." />);
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription(
      'We never share it.',
    );
  });

  it('passes input props and the ref to the input', () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <TextField aria-label="Email" ref={ref} type="email" name="email" placeholder="you@x.com" />,
    );
    const input = screen.getByPlaceholderText('you@x.com');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('name', 'email');
    expect(ref.current).toBe(input);
  });

  it.each([
    ['sm', 'h-8', 'text-body-sm'],
    ['md', 'h-10', 'text-body-md'],
    ['lg', 'h-12', 'text-body-lg'],
  ] as const)('sizes %s', (size, height, text) => {
    render(<TextField aria-label="Name" size={size} />);
    expect(control()).toHaveClass(height, text, 'rounded-control', 'field-border', 'motion-state');
  });

  it('puts className on the outermost element', () => {
    const { container } = render(<TextField aria-label="Name" className="w-40" />);
    expect(container.firstChild).toHaveClass('w-40');
    expect(container.firstChild).not.toHaveClass('w-full');
  });

  it('works uncontrolled', async () => {
    const onValueChange = vi.fn();
    render(<TextField aria-label="Name" defaultValue="Lu" onValueChange={onValueChange} />);
    await userEvent.type(screen.getByRole('textbox'), 'rt');
    expect(screen.getByRole('textbox')).toHaveValue('Lurt');
    expect(onValueChange).toHaveBeenLastCalledWith('Lurt', expect.anything());
  });

  it('works controlled', async () => {
    function Controlled() {
      const [value, setValue] = useState('a');
      return (
        <TextField
          aria-label="Name"
          value={value}
          onValueChange={(next) => setValue(next.toUpperCase())}
        />
      );
    }
    render(<Controlled />);
    await userEvent.type(screen.getByRole('textbox'), 'b');
    expect(screen.getByRole('textbox')).toHaveValue('AB');
  });

  it('cannot be typed in or focused when disabled', async () => {
    render(<TextField label="Name" helper="Help" disabled />);
    const input = screen.getByRole('textbox');
    await userEvent.tab();
    await userEvent.type(input, 'x');
    expect(input).toBeDisabled();
    expect(input).not.toHaveFocus();
    expect(input).toHaveValue('');
    expect(screen.getByText('Name')).toHaveAttribute('data-disabled');
  });

  it('shows the error in place of the helper text, and brings the helper back', async () => {
    const field = (error?: string) => (
      <TextField label="Name" helper="Your full name." error={error} />
    );
    const { rerender } = render(field());
    const input = screen.getByRole('textbox');
    expect(input).not.toHaveAttribute('aria-invalid');

    rerender(field('This field is required.'));
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('This field is required.');
    await waitFor(() => expect(screen.queryByText('Your full name.')).not.toBeInTheDocument());

    rerender(field());
    expect(input).not.toHaveAttribute('aria-invalid');
    await waitFor(() =>
      expect(screen.queryByText('This field is required.')).not.toBeInTheDocument(),
    );
    expect(input).toHaveAccessibleDescription('Your full name.');
  });

  it('keeps the helper text when error is just true', () => {
    render(<TextField label="Name" helper="Required." error />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Required.');
  });

  it('shows what a Base UI Form reports for its name', () => {
    render(
      <Form errors={{ email: 'This address is taken.' }}>
        <TextField label="Email" name="email" />
      </Form>,
    );
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('This address is taken.');
  });

  it('shows the browser validation message on submit', async () => {
    render(
      <Form>
        <TextField label="Email" name="email" required />
        <button type="submit">Send</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole('button'));
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(/\S/);
  });

  it('focuses the input when the icon is pressed', async () => {
    const { container } = render(<TextField aria-label="Search" leadingIcon={<Search />} />);
    await userEvent.click(container.querySelector('svg')!);
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('does so inside something focusable, such as a dialog', async () => {
    const { container } = render(
      <div tabIndex={-1}>
        <TextField aria-label="Search" leadingIcon={<Search />} />
      </div>,
    );
    await userEvent.click(container.querySelector('svg')!);
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('leaves a button in the trailing slot to its own job', async () => {
    const onClick = vi.fn();
    render(
      <TextField
        aria-label="Password"
        trailingIcon={
          <button type="button" onClick={onClick}>
            Show
          </button>
        }
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.getByRole('button')).toHaveFocus();
  });

  it('adds and removes an icon', async () => {
    const field = (icon: boolean) => (
      <TextField aria-label="Search" leadingIcon={icon ? <Search /> : null} />
    );
    const { container, rerender } = render(field(false));
    expect(container.querySelector('svg')).toBeNull();
    rerender(field(true));
    expect(container.querySelector('svg')).not.toBeNull();
    rerender(field(false));
    await waitFor(() => expect(container.querySelector('svg')).toBeNull());
  });

  it('forwards attributes and handlers to the input, beside its own', async () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const onKeyDown = vi.fn();
    const onChange = vi.fn();
    const onMouseDown = vi.fn();
    render(
      <>
        <p id="rules">Eight letters.</p>
        <TextField
          id="name"
          label="Name"
          helper="Help"
          data-testid="input"
          style={{ letterSpacing: '1px' }}
          aria-describedby="rules"
          {...{ onFocus, onBlur, onKeyDown, onChange, onMouseDown }}
        />
      </>,
    );
    const input = screen.getByTestId('input');
    expect(input).toHaveAttribute('id', 'name');
    expect(input).toHaveStyle({ letterSpacing: '1px' });
    expect(input).toHaveAccessibleDescription('Eight letters. Help');
    expect(screen.getByLabelText('Name')).toBe(input);

    await userEvent.type(input, 'a');
    await userEvent.tab();
    for (const handler of [onFocus, onBlur, onChange, onMouseDown]) {
      expect(handler).toHaveBeenCalledOnce();
    }
    expect(onKeyDown).toHaveBeenCalled();
  });

  it('keeps a value the parent refuses to change', async () => {
    const onValueChange = vi.fn();
    render(<TextField aria-label="Name" value="Lurt" onValueChange={onValueChange} />);
    await userEvent.type(screen.getByRole('textbox'), 's');
    expect(onValueChange).toHaveBeenCalledWith('Lurts', expect.anything());
    expect(screen.getByRole('textbox')).toHaveValue('Lurt');
  });

  // Base UI does not listen for a reset: a browser message it is showing stays
  // until the value is validated again.
  it('submits under its name and resets with the form', async () => {
    const onSubmit = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(Object.fromEntries(new FormData(event.currentTarget)));
        }}
      >
        <TextField label="Name" name="name" defaultValue="Lu" />
        <button type="submit">Send</button>
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.type(screen.getByRole('textbox'), 'rt');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledWith({ name: 'Lurt' });
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('textbox')).toHaveValue('Lu');
  });

  it('says that its faint label and helper text are disabled', () => {
    const { rerender } = render(<TextField label="Name" helper="Help" disabled />);
    const helper = () => screen.getByText('Help').closest('p');
    for (const text of [screen.getByText('Name'), helper()]) {
      expect(text).toHaveAttribute('aria-disabled', 'true');
    }
    rerender(<TextField label="Name" helper="Help" />);
    expect(screen.getByText('Name')).not.toHaveAttribute('aria-disabled');
    expect(helper()).not.toHaveAttribute('aria-disabled');
  });

  it('turns the helper text red only when the error is just true', () => {
    const { rerender } = render(<TextField label="Name" helper="Help" error />);
    const helper = () => screen.queryByText('Help')?.closest('p > span');
    expect(helper()).toHaveClass('text-danger');
    // On its way out it must not change colour.
    rerender(<TextField label="Name" helper="Help" error="Wrong." />);
    expect(helper()?.className ?? '').not.toContain('invalid/field:text-danger');
  });

  it('takes empty strings as missing parts', () => {
    const { container } = render(<TextField aria-label="Name" label="" helper="" error="" />);
    expect(container.querySelector('label, p')).toBeNull();
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');
  });

  it('shows one message in Strict Mode', () => {
    render(
      <StrictMode>
        <TextField label="Name" helper="Help" error="Wrong." />
      </StrictMode>,
    );
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Wrong.');
  });

  it('hands over from the browser message to its own', async () => {
    const field = (error?: string) => (
      <Form>
        <TextField label="Email" name="email" required error={error} />
        <button type="submit">Send</button>
      </Form>
    );
    const { container, rerender } = render(field());
    await userEvent.click(screen.getByRole('button'));
    const native = () => container.querySelector('[data-field-error]:not(p)');
    expect(native()).not.toBeNull();
    rerender(field('Refused.'));
    await waitFor(() => expect(native()).toBeNull());
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Refused.');
  });

  it('hands focus to the input when a focused trailing button leaves', async () => {
    function Search() {
      const [query, setQuery] = useState('a');
      return (
        <TextField
          aria-label="Search"
          value={query}
          onValueChange={setQuery}
          trailingIcon={
            query ? (
              <button type="button" onClick={() => setQuery('')}>
                Clear
              </button>
            ) : null
          }
        />
      );
    }
    render(<Search />);
    screen.getByRole('button', { name: 'Clear' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('can shrink in a row, unless the caller says otherwise', () => {
    const { container, rerender } = render(<TextField aria-label="Name" />);
    expect(container.firstChild).toHaveClass('min-w-0');
    rerender(<TextField aria-label="Name" className="min-w-40" />);
    expect(container.firstChild).toHaveClass('min-w-40');
    expect(container.firstChild).not.toHaveClass('min-w-0');
  });

  it('replaces an icon with another, and the helper text with another', async () => {
    const field = (done: boolean) => (
      <TextField
        label="Name"
        helper={done ? 'Saved.' : 'Saving.'}
        trailingIcon={done ? <Check /> : <Search />}
      />
    );
    const { container, rerender } = render(field(false));
    rerender(field(true));
    await waitFor(() => expect(container.querySelector('.lucide-search')).toBeNull());
    expect(container.querySelector('.lucide-check')).not.toBeNull();
    await waitFor(() => expect(screen.queryByText('Saving.')).not.toBeInTheDocument());
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Saved.');
  });

  it('keeps a trailing button, and its focus, when only its content changes', async () => {
    function Password() {
      const [shown, setShown] = useState(false);
      return (
        <TextField
          aria-label="Password"
          trailingIcon={
            <button type="button" onClick={() => setShown((value) => !value)}>
              {shown ? 'Hide' : 'Show'}
            </button>
          }
        />
      );
    }
    render(<Password />);
    const button = screen.getByRole('button');
    button.focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Hide' })).toBe(button);
    expect(button).toHaveFocus();
  });

  it('leaves a press in a popover of a trailing button alone', async () => {
    render(
      <TextField
        aria-label="Name"
        trailingIcon={
          <span>
            {createPortal(
              <p>
                About this field <button type="button">More</button>
              </p>,
              document.body,
            )}
          </span>
        }
      />,
    );
    await userEvent.click(screen.getByText('About this field'));
    expect(screen.getByRole('textbox')).not.toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(screen.getByRole('button', { name: 'More' })).toHaveFocus();
  });

  describe('announcing an error', () => {
    const field = (error?: string) => <TextField label="Name" helper="Help" error={error} />;

    // A region outlives its test by a few seconds.
    afterEach(() => document.querySelectorAll('[role=status]').forEach((node) => node.remove()));

    it('says it once when it appears or changes, with the label', async () => {
      const { rerender } = render(field());
      rerender(field('Too short.'));
      await announced();
      expect(announcements()).toEqual(['Name: Too short.']);
      rerender(field('Too short.'));
      await announced();
      expect(announcements()).toEqual(['Name: Too short.']);
      rerender(field('Too long.'));
      await announced();
      expect(announcements()).toEqual(['Name: Too short.', 'Name: Too long.']);
    });

    it('stays quiet for an error there from the start, and for one that goes', async () => {
      const { rerender } = render(field('Wrong.'));
      rerender(field());
      await announced();
      expect(announcements()).toEqual([]);
    });

    it('leaves it to the field when focus has just arrived', async () => {
      const { rerender } = render(field());
      act(() => screen.getByRole('textbox').focus());
      rerender(field('Wrong.'));
      await announced();
      expect(announcements()).toEqual([]);
    });

    it('speaks when the error appears after focus has been there a while', async () => {
      const { rerender } = render(field());
      act(() => screen.getByRole('textbox').focus());
      await act(() => new Promise((resolve) => setTimeout(resolve, 600)));
      rerender(field('Wrong.'));
      await announced();
      expect(announcements()).toEqual(['Name: Wrong.']);
    });

    it('stays inside a dialog, which hides the rest of the page', async () => {
      const inDialog = (error?: string) => <div role="dialog">{field(error)}</div>;
      const { rerender } = render(inDialog());
      rerender(inDialog('Wrong.'));
      await announced();
      expect(screen.getByRole('dialog')).toContainElement(screen.getByRole('status'));
    });
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible with a browser message and when disabled and invalid', async () => {
    render(
      <Form>
        <TextField label="Email" name="email" required />
        <TextField label="Name" helper="Help" error="Wrong." disabled />
        <button type="submit">Send</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole('button'));
    await expectNoA11yViolations();
  });
});

describe('TextField in a shadow root', () => {
  const field = (clear: boolean, error?: string) => (
    <TextField
      label="Search"
      error={error}
      trailingIcon={clear ? <button type="button">Clear</button> : null}
    />
  );

  it('hands focus to the input when a focused trailing button leaves', () => {
    const view = renderInShadow(field(true));
    view.getByRole('button', { name: 'Clear' }).focus();
    view.rerender(field(false));
    expect(hasFocus(view.getByRole('textbox'))).toBe(true);
  });

  it('keeps the input focused when a press on a button takes the focus away', () => {
    const view = renderInShadow(field(true));
    const input = view.getByRole('textbox');
    const clear = view.getByRole('button', { name: 'Clear' });
    act(() => input.focus());
    fireEvent.mouseDown(clear);
    // Safari gives a clicked button no focus and takes the input's away.
    act(() => input.blur());
    fireEvent.click(clear);
    expect(hasFocus(input)).toBe(true);
  });

  it('leaves an error to the field when focus has just arrived', async () => {
    const view = renderInShadow(field(false));
    act(() => view.getByRole('textbox').focus());
    view.rerender(field(false, 'Wrong.'));
    await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
    expect(
      [...(view.getByRole('textbox').getRootNode() as ShadowRoot).querySelectorAll('[role="status"]')]
        .map((region) => region.textContent)
        .join(''),
    ).toBe('');
    expect(document.body.textContent).not.toContain('Search: Wrong.');
  });
});
