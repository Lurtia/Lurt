import { DirectionProvider } from '@base-ui/react/direction-provider';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, createRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Field, Form } from '../field';
import { OtpInput, type OtpInputProps } from './otp-input';
import * as stories from './otp-input.stories';

const circles = () => screen.getAllByRole<HTMLInputElement>('textbox');
const values = () => circles().map((input) => input.value);
const code = () => values().join('');
const group = () => screen.getByRole('group');
const drawn = () =>
  [...document.querySelectorAll('[data-otp-digit]')].map((digit) => digit.textContent).join('');

const Example = (props: OtpInputProps) => <OtpInput label="Verification code" {...props} />;

function paste(input: HTMLElement, text: string) {
  fireEvent.paste(input, { clipboardData: { getData: () => text } });
}

afterEach(() => {
  vi.useRealTimers();
  // The announcements, which stay for a few seconds outside what is rendered.
  for (const region of document.querySelectorAll('body > [role=status]')) region.remove();
});

describe('OtpInput', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  describe('names and roles', () => {
    it('is a group of six inputs, named by the label and their place', () => {
      render(<Example helper="Six digits." />);
      expect(screen.getByRole('group', { name: 'Verification code' })).toBe(group());
      expect(circles()).toHaveLength(6);
      expect(circles()[0]).toHaveAccessibleName('Verification code');
      expect(circles()[1]).toHaveAccessibleName('Digit 2 of 6');
      expect(circles()[5]).toHaveAccessibleName('Digit 6 of 6');
      expect(group()).toHaveAccessibleDescription('Six digits.');
      expect(circles()[0]).toHaveAccessibleDescription('Six digits.');
      expect(circles()[1]).not.toHaveAccessibleDescription();
      expect(screen.queryByRole('separator')).toBeNull();
    });

    it('focuses the first circle from the label', async () => {
      render(<Example />);
      await userEvent.click(screen.getByText('Verification code'));
      expect(circles()[0]).toHaveFocus();
    });

    it('takes an aria-label or aria-labelledby instead of a label', () => {
      const { unmount } = render(<OtpInput aria-label="Backup code" />);
      expect(group()).toHaveAccessibleName('Backup code');
      expect(circles()[0]).toHaveAccessibleName('Backup code');
      expect(circles()[1]).toHaveAccessibleName('Digit 2 of 6');
      unmount();
      render(
        <>
          <h2 id="title">Enter your code</h2>
          <OtpInput aria-labelledby="title" />
        </>,
      );
      expect(group()).toHaveAccessibleName('Enter your code');
      expect(circles()[0]).toHaveAccessibleName('Enter your code');
    });

    it('lets the place of a circle be said in other words', () => {
      const { rerender } = render(<Example validationType="alphanumeric" />);
      expect(circles()[1]).toHaveAccessibleName('Character 2 of 6');
      rerender(<Example slotLabel={(position, length) => `Cyfra ${position} z ${length}`} />);
      expect(circles()[1]).toHaveAccessibleName('Cyfra 2 z 6');
    });

    it('asks for digits and autofill', () => {
      render(<Example />);
      expect(circles()[0]).toHaveAttribute('autocomplete', 'one-time-code');
      expect(circles()[1]).toHaveAttribute('autocomplete', 'off');
      expect(circles()[0]).toHaveAttribute('inputmode', 'numeric');
    });

    it('has one stop in the tab order', async () => {
      render(
        <>
          <button>Before</button>
          <Example defaultValue="48" />
          <button>After</button>
        </>,
      );
      expect(circles().map((input) => input.tabIndex)).toEqual([-1, -1, 0, -1, -1, -1]);
      await userEvent.tab();
      await userEvent.tab();
      expect(circles()[2]).toHaveFocus();
      await userEvent.tab();
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
      await userEvent.tab({ shift: true });
      await userEvent.tab({ shift: true });
      expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
    });

    it('puts a dash between the two halves', () => {
      const dashes = () =>
        [...group().children].map((child) =>
          child.hasAttribute('data-otp-separator')
            ? '-'
            : child.hasAttribute('data-otp-cell')
              ? 'o'
              : '',
        );
      const { rerender } = render(<Example />);
      expect(dashes().join('')).toBe('ooo-ooo');
      expect(document.querySelector('[data-otp-separator]')).toHaveAttribute('aria-hidden', 'true');
      rerender(<Example length={8} />);
      expect(dashes().join('')).toBe('oooo-oooo');
      rerender(<Example length={4} />);
      expect(dashes().join('')).toBe('oooo');
      rerender(<Example groupSize={2} />);
      expect(dashes().join('')).toBe('oo-oo-oo');
      rerender(<Example groupSize={0} />);
      expect(dashes().join('')).toBe('oooooo');
    });
  });

  describe('typing', () => {
    it('moves on with each digit and reports the whole code once', async () => {
      const onValueChange = vi.fn();
      const onValueComplete = vi.fn();
      render(<Example onValueChange={onValueChange} onValueComplete={onValueComplete} />);
      await userEvent.click(circles()[0]!);
      await userEvent.keyboard('4');
      expect(circles()[1]).toHaveFocus();
      await userEvent.keyboard('82913');
      expect(code()).toBe('482913');
      expect(drawn()).toBe('482913');
      expect(circles()[5]).toHaveFocus();
      expect(onValueChange).toHaveBeenLastCalledWith('482913', expect.anything());
      expect(onValueComplete).toHaveBeenCalledTimes(1);
      expect(onValueComplete).toHaveBeenCalledWith('482913', expect.anything());
    });

    it('ignores what is not a digit', async () => {
      const onValueInvalid = vi.fn();
      render(<Example onValueInvalid={onValueInvalid} />);
      await userEvent.click(circles()[0]!);
      await userEvent.keyboard('a4-');
      expect(code()).toBe('4');
      expect(onValueInvalid).toHaveBeenCalled();
    });

    it('does not let focus go past the first empty circle', async () => {
      render(<Example defaultValue="48" />);
      await userEvent.click(circles()[5]!);
      expect(circles()[2]).toHaveFocus();
    });

    it('moves with arrows, Home and End', async () => {
      render(<Example defaultValue="4829" />);
      await userEvent.click(circles()[2]!);
      await userEvent.keyboard('{ArrowLeft}');
      expect(circles()[1]).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}{ArrowRight}');
      expect(circles()[3]).toHaveFocus();
      await userEvent.keyboard('{Home}');
      expect(circles()[0]).toHaveFocus();
      await userEvent.keyboard('{End}');
      expect(circles()[4]).toHaveFocus();
    });

    it('keeps left to right arrows in a right-to-left layout, as the circles do', async () => {
      render(
        <DirectionProvider direction="rtl">
          <div dir="rtl">
            <Example defaultValue="4829" />
          </div>
        </DirectionProvider>,
      );
      expect(group()).toHaveAttribute('dir', 'ltr');
      await userEvent.click(circles()[2]!);
      await userEvent.keyboard('{ArrowLeft}');
      expect(circles()[1]).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}');
      expect(circles()[2]).toHaveFocus();
    });

    it('takes digits back with Backspace and Delete', async () => {
      render(<Example defaultValue="4829" />);
      await userEvent.click(circles()[4]!);
      await userEvent.keyboard('{Backspace}');
      expect(code()).toBe('482');
      expect(circles()[3]).toHaveFocus();
      await userEvent.keyboard('{Backspace}');
      expect(code()).toBe('48');
      await userEvent.click(circles()[0]!);
      await userEvent.keyboard('{Delete}');
      expect(code()).toBe('8');
      await userEvent.keyboard('{Control>}{Backspace}{/Control}');
      expect(code()).toBe('');
    });

    it('replaces the digit of the focused circle', async () => {
      render(<Example defaultValue="4829" />);
      await userEvent.click(circles()[1]!);
      await userEvent.keyboard('7');
      expect(code()).toBe('4729');
      expect(circles()[2]).toHaveFocus();
    });
  });

  describe('paste and autofill', () => {
    it('fills the circles from the one pasted into, without spaces and dashes', async () => {
      const onValueComplete = vi.fn();
      render(<Example onValueComplete={onValueComplete} />);
      await userEvent.click(circles()[0]!);
      paste(circles()[0]!, ' 482-913 7');
      await waitFor(() => expect(code()).toBe('482913'));
      expect(onValueComplete).toHaveBeenCalledWith('482913', expect.anything());
      expect(circles()[5]).toHaveFocus();
    });

    it('fills the circles from a code put in the first one', () => {
      const onValueComplete = vi.fn();
      render(<Example onValueComplete={onValueComplete} />);
      fireEvent.change(circles()[0]!, { target: { value: '482913' } });
      expect(code()).toBe('482913');
      expect(onValueComplete).toHaveBeenCalledTimes(1);
    });
  });

  describe('value', () => {
    it('can be controlled, and stays when the change is refused', async () => {
      const onValueChange = vi.fn();
      render(<Example value="48" onValueChange={onValueChange} />);
      await userEvent.click(circles()[2]!);
      await userEvent.keyboard('2');
      expect(onValueChange).toHaveBeenCalledWith('482', expect.anything());
      expect(code()).toBe('48');
    });

    it('follows a controlled value', () => {
      const { rerender } = render(<Example value="48" />);
      rerender(<Example value="1234" />);
      expect(code()).toBe('1234');
      rerender(<Example value="" />);
      expect(code()).toBe('');
    });

    it('keeps its value when a change is canceled', async () => {
      render(<Example defaultValue="4" onValueChange={(_, details) => details.cancel()} />);
      await userEvent.click(circles()[1]!);
      await userEvent.keyboard('8');
      expect(code()).toBe('4');
    });

    it('cuts a value that is too long or not of digits', () => {
      render(<Example defaultValue="4a82913777" />);
      expect(code()).toBe('482913');
    });

    it('masks the characters', () => {
      const { container } = render(<Example defaultValue="48" mask />);
      expect(container.querySelector('input')).toHaveAttribute('type', 'password');
      expect(drawn()).toBe('••');
    });
  });

  describe('states', () => {
    it('is disabled', async () => {
      render(<Example disabled defaultValue="4" />);
      for (const input of circles()) expect(input).toBeDisabled();
      expect(screen.getByText('Verification code')).toHaveAttribute('aria-disabled', 'true');
      await userEvent.click(circles()[1]!);
      await userEvent.keyboard('8');
      expect(code()).toBe('4');
      expect(document.querySelector('[data-otp-caret]')).toBeNull();
    });

    it('is disabled by a fieldset', () => {
      render(
        <fieldset disabled>
          <Example />
        </fieldset>,
      );
      for (const input of circles()) expect(input).toBeDisabled();
    });

    it('can be read but not changed', async () => {
      render(<Example readOnly defaultValue="48" />);
      await userEvent.click(circles()[1]!);
      await userEvent.keyboard('7{Backspace}');
      expect(code()).toBe('48');
      await userEvent.keyboard('{ArrowLeft}');
      expect(circles()[0]).toHaveFocus();
    });

    it('says what is wrong on every circle', async () => {
      render(<Example defaultValue="482913" error="That code is wrong." />);
      for (const input of circles()) {
        expect(input).toBeInvalid();
        expect(input).toHaveAccessibleDescription('That code is wrong.');
      }
      await expectNoA11yViolations();
    });

    it('announces an error that appears', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const { rerender } = render(<Example />);
      rerender(<Example error="That code is wrong." />);
      await act(() => vi.advanceTimersByTimeAsync(250));
      expect(screen.getByRole('status')).toHaveTextContent(
        'Verification code: That code is wrong.',
      );
    });

    it('shows the caret in the empty circle that has focus', async () => {
      render(<Example defaultValue="4" />);
      const caret = () => document.querySelector('[data-otp-caret]');
      expect(caret()).toBeNull();
      await userEvent.click(circles()[1]!);
      expect(caret()).toHaveAttribute('aria-hidden', 'true');
      await userEvent.keyboard('{ArrowLeft}');
      await waitFor(() => expect(caret()).toBeNull());
      await userEvent.keyboard('{ArrowRight}');
      expect(caret()).not.toBeNull();
      await userEvent.tab();
      await waitFor(() => expect(caret()).toBeNull());
    });
  });

  describe('loading', () => {
    const waves = () => document.querySelectorAll<HTMLElement>('[data-otp-wave]');

    it('draws a wave over each circle, in order, and marks the group busy', async () => {
      const { rerender } = render(<Example />);
      expect(waves()).toHaveLength(0);
      expect(group()).not.toHaveAttribute('aria-busy');
      rerender(<Example loading />);
      expect([...waves()].map((wave) => wave.style.getPropertyValue('--otp-index'))).toEqual([
        '0',
        '1',
        '2',
        '3',
        '4',
        '5',
      ]);
      for (const wave of waves()) expect(wave).toHaveAttribute('aria-hidden', 'true');
      expect(group()).toHaveAttribute('aria-busy', 'true');
      // There is no line.
      expect(document.querySelector('[data-field-loading]')).toBeNull();
      rerender(<Example />);
      await waitFor(() => expect(waves()).toHaveLength(0));
      expect(group()).not.toHaveAttribute('aria-busy');
    });

    it('can still be typed in', async () => {
      render(<Example loading />);
      await userEvent.click(circles()[0]!);
      await userEvent.keyboard('4');
      expect(code()).toBe('4');
    });

    it('announces the start once, in the words given', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const { rerender } = render(<Example loadingLabel="Checking the code" />);
      rerender(<Example loading loadingLabel="Checking the code" />);
      rerender(<Example loading loadingLabel="Checking the code" helper="Wait" />);
      await act(() => vi.advanceTimersByTimeAsync(150));
      expect(screen.getAllByRole('status')).toHaveLength(1);
      expect(screen.getByRole('status')).toHaveTextContent('Checking the code');
    });

    it('says nothing when it loads from the start', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      render(<Example loading />);
      await act(() => vi.advanceTimersByTimeAsync(150));
      expect(screen.queryByRole('status')).toBeNull();
    });

    it('follows the validating state of a Field', () => {
      render(
        <Field label="Code" status="validating" message="Checking…">
          <OtpInput />
        </Field>,
      );
      expect(waves()).toHaveLength(6);
      expect(group()).toHaveAttribute('aria-busy', 'true');
    });
  });

  describe('forms', () => {
    const sent = (form: HTMLFormElement) => new FormData(form).get('code');

    it('submits under its name and resets to the default', async () => {
      render(
        <form data-testid="form">
          <Example name="code" defaultValue="48" />
          <button type="reset">Reset</button>
        </form>,
      );
      const form = screen.getByTestId<HTMLFormElement>('form');
      expect(sent(form)).toBe('48');
      await userEvent.click(circles()[2]!);
      await userEvent.keyboard('2913');
      expect(sent(form)).toBe('482913');
      await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(code()).toBe('48'));
      expect(sent(form)).toBe('48');
    });

    it('resets a form it belongs to by the form attribute', async () => {
      render(
        <>
          <form id="other">
            <button type="reset">Reset</button>
          </form>
          <Example name="code" form="other" />
        </>,
      );
      await userEvent.click(circles()[0]!);
      await userEvent.keyboard('48');
      await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(code()).toBe(''));
    });

    it('keeps a controlled value on reset', async () => {
      render(
        <form>
          <Example value="48" />
          <button type="reset">Reset</button>
        </form>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
      await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
      expect(code()).toBe('48');
    });

    it('is checked when required, and says what is missing', async () => {
      const onFormSubmit = vi.fn();
      render(
        <Form onFormSubmit={onFormSubmit}>
          <Example name="code" required />
          <button type="submit">Verify</button>
        </Form>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Verify' }));
      expect(onFormSubmit).not.toHaveBeenCalled();
      await waitFor(() => expect(circles()[0]).toHaveAttribute('aria-invalid', 'true'));
      expect(circles()[5]).toHaveAttribute('aria-invalid', 'true');
      expect(circles()[0]).toHaveFocus();
      expect(circles()[0]).toHaveAccessibleDescription(/./);

      await userEvent.keyboard('48');
      await userEvent.click(screen.getByRole('button', { name: 'Verify' }));
      expect(onFormSubmit).not.toHaveBeenCalled();

      await userEvent.click(circles()[2]!);
      await userEvent.keyboard('2913');
      await userEvent.click(screen.getByRole('button', { name: 'Verify' }));
      expect(onFormSubmit).toHaveBeenCalledWith({ code: '482913' }, expect.anything());
    });

    it('shows what a Form says of its name, until the code changes', async () => {
      render(
        <Form errors={{ code: 'That code has expired.' }}>
          <Example name="code" defaultValue="482913" />
        </Form>,
      );
      expect(circles()[0]).toBeInvalid();
      expect(screen.getByText('That code has expired.')).toBeVisible();
      await userEvent.click(circles()[5]!);
      await userEvent.keyboard('{Backspace}');
      await waitFor(() => expect(circles()[0]).not.toBeInvalid());
    });

    it('submits the form when complete, with autoSubmit', async () => {
      const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
      render(
        <form onSubmit={onSubmit}>
          <Example name="code" autoSubmit />
        </form>,
      );
      await userEvent.click(circles()[0]!);
      await userEvent.keyboard('482913');
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
  });

  it('takes its label, description and state from a Field', async () => {
    render(
      <Field label="Code" description="Sent by email." status="invalid" message="Wrong code.">
        <OtpInput />
      </Field>,
    );
    expect(group()).toHaveAccessibleName('Code');
    expect(circles()[0]).toHaveAccessibleName('Code');
    expect(circles()[0]).toBeInvalid();
    expect(circles()[0]).toHaveAccessibleDescription(/Sent by email\..*Wrong code\./);
    await expectNoA11yViolations();
  });

  it('passes on ref, id, attributes and handlers without losing its own', async () => {
    const ref = createRef<HTMLDivElement>();
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    const { container } = render(
      <Example
        ref={ref}
        id="code"
        className="outer"
        data-testid="group"
        style={{ marginTop: 2 }}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
      />,
    );
    expect(ref.current).toBe(group());
    expect(screen.getByTestId('group')).toBe(group());
    expect(group().style.marginTop).toBe('2px');
    expect(group().style.gridTemplateColumns).not.toBe('');
    expect(container.firstElementChild).toHaveClass('outer');
    expect(circles()[0]).toHaveAttribute('id', 'code');
    await userEvent.click(circles()[0]!);
    await userEvent.keyboard('4');
    expect(onFocus).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(code()).toBe('4');
    expect(circles()[1]).toHaveFocus();
  });

  it('works in Strict Mode and with one circle or many', async () => {
    function Length() {
      const [length, setLength] = useState(1);
      return (
        <>
          <Example length={length} />
          <button onClick={() => setLength(20)}>More</button>
        </>
      );
    }
    render(
      <StrictMode>
        <Length />
      </StrictMode>,
    );
    expect(circles()).toHaveLength(1);
    await userEvent.click(circles()[0]!);
    await userEvent.keyboard('4');
    expect(code()).toBe('4');
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(circles()).toHaveLength(20);
  });

  it('can be unmounted while a digit is leaving', async () => {
    const { unmount } = render(<Example defaultValue="48" />);
    await userEvent.click(circles()[2]!);
    await userEvent.keyboard('{Backspace}');
    unmount();
  });
});
