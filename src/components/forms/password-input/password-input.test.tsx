import { Form } from '@base-ui/react/form';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Presence } from '../../../lib/presence';
import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { PasswordInput } from './password-input';
import * as stories from './password-input.stories';
import { PasswordRequirement, PasswordRequirements } from './password-requirement';
import { PasswordStrength, type PasswordStrengthLevel } from './password-strength';

const input = (name = 'Password') => screen.getByLabelText(name, { selector: 'input' });
const toggle = () => screen.getByRole('button', { name: 'Show password' });
const announcements = () => screen.queryAllByRole('status').map((region) => region.textContent);

afterEach(() => {
  vi.useRealTimers();
  // A region outlives its test by a few seconds.
  document.querySelectorAll('[role=status]').forEach((node) => node.remove());
});

describe('PasswordInput', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible when revealed and invalid', async () => {
    render(
      <PasswordInput label="Password" defaultRevealed error="Wrong." defaultValue="secret" />,
    );
    await expectNoA11yViolations();
  });

  it('is a password, named by its label and described by the helper text', () => {
    render(<PasswordInput label="Password" helper="Eight letters." />);
    expect(input()).toHaveAttribute('type', 'password');
    expect(input()).toHaveAttribute('autocomplete', 'current-password');
    expect(input()).toHaveAccessibleDescription('Eight letters.');
    expect(toggle()).toHaveAttribute('aria-pressed', 'false');
    expect(toggle()).toHaveAttribute('aria-controls', input().id);
    expect(toggle()).toHaveAttribute('type', 'button');
  });

  it('shows and hides what was typed', async () => {
    const onRevealedChange = vi.fn();
    render(<PasswordInput label="Password" onRevealedChange={onRevealedChange} />);
    await userEvent.type(input(), 'secret');
    await userEvent.click(toggle());
    expect(input()).toHaveAttribute('type', 'text');
    expect(input()).toHaveAttribute('autocomplete', 'off');
    expect(input()).toHaveValue('secret');
    expect(toggle()).toHaveAttribute('aria-pressed', 'true');
    expect(onRevealedChange).toHaveBeenLastCalledWith(true, expect.anything());
    await userEvent.click(toggle());
    expect(input()).toHaveAttribute('type', 'password');
    expect(onRevealedChange).toHaveBeenLastCalledWith(false, expect.anything());
  });

  it('keeps focus in the input when the button is clicked while typing', async () => {
    render(<PasswordInput label="Password" />);
    await userEvent.type(input(), 'a');
    await userEvent.click(toggle());
    expect(input()).toHaveFocus();
  });

  it('works from the keyboard', async () => {
    render(<PasswordInput label="Password" />);
    await userEvent.tab();
    expect(input()).toHaveFocus();
    await userEvent.tab();
    expect(toggle()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(input()).toHaveAttribute('type', 'text');
    await userEvent.keyboard(' ');
    expect(input()).toHaveAttribute('type', 'password');
    expect(toggle()).toHaveFocus();
  });

  it('keeps a visibility the parent refuses to change', async () => {
    const onRevealedChange = vi.fn();
    render(
      <PasswordInput label="Password" revealed={false} onRevealedChange={onRevealedChange} />,
    );
    await userEvent.click(toggle());
    expect(onRevealedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(input()).toHaveAttribute('type', 'password');
  });

  it('follows a controlled visibility, and lets a change be cancelled', async () => {
    const { rerender } = render(<PasswordInput label="Password" revealed />);
    expect(input()).toHaveAttribute('type', 'text');
    rerender(<PasswordInput label="Password" revealed={false} />);
    expect(input()).toHaveAttribute('type', 'password');
  });

  it('can refuse the button', async () => {
    render(
      <PasswordInput label="Password" onRevealedChange={(_, details) => details.cancel()} />,
    );
    await userEvent.click(toggle());
    expect(input()).toHaveAttribute('type', 'password');
  });

  it('works with a controlled value the parent refuses to change', async () => {
    const onValueChange = vi.fn();
    render(<PasswordInput label="Password" value="abc" onValueChange={onValueChange} />);
    await userEvent.type(input(), 'd');
    expect(onValueChange).toHaveBeenCalledWith('abcd', expect.anything());
    expect(input()).toHaveValue('abc');
  });

  it('works with a controlled value the parent rewrites', async () => {
    function Controlled() {
      const [value, setValue] = useState('');
      return (
        <PasswordInput
          label="Password"
          value={value}
          onValueChange={(next) => setValue(next.toUpperCase())}
        />
      );
    }
    render(<Controlled />);
    await userEvent.type(input(), 'ab');
    expect(input()).toHaveValue('AB');
  });

  it('submits under its name, hides on submit and resets with the form', async () => {
    const onSubmit = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(Object.fromEntries(new FormData(event.currentTarget)));
        }}
      >
        <PasswordInput label="Password" name="password" defaultValue="ab" />
        <button type="submit">Send</button>
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.type(input(), 'cd');
    await userEvent.click(toggle());
    expect(input()).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledWith({ password: 'abcd' });
    expect(input()).toHaveAttribute('type', 'password');
    await userEvent.click(toggle());
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(input()).toHaveValue('ab');
    expect(input()).toHaveAttribute('type', 'password');
  });

  it('is required and shows the browser message', async () => {
    render(
      <Form>
        <PasswordInput label="Password" name="password" required />
        <button type="submit">Send</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(input()).toBeRequired();
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(input()).toHaveAccessibleDescription(/\S/);
  });

  it('cannot be typed in or revealed when disabled', async () => {
    render(<PasswordInput label="Password" disabled />);
    expect(input()).toBeDisabled();
    expect(toggle()).toBeDisabled();
    await userEvent.click(toggle());
    expect(input()).toHaveAttribute('type', 'password');
  });

  it('is disabled by a fieldset around it', async () => {
    render(
      <fieldset disabled>
        <PasswordInput label="Password" />
      </fieldset>,
    );
    await userEvent.click(toggle());
    expect(input()).toHaveAttribute('type', 'password');
  });

  it('passes props, the ref and handlers to the input, beside its own', async () => {
    const ref = createRef<HTMLInputElement>();
    const onFocus = vi.fn();
    const onChange = vi.fn();
    render(
      <>
        <p id="rules">Eight letters.</p>
        <PasswordInput
          ref={ref}
          id="secret"
          label="Password"
          helper="Help"
          autoComplete="new-password"
          data-testid="input"
          aria-describedby="rules"
          onFocus={onFocus}
          onChange={onChange}
        />
      </>,
    );
    const field = screen.getByTestId('input');
    expect(ref.current).toBe(field);
    expect(field).toHaveAttribute('id', 'secret');
    expect(field).toHaveAttribute('autocomplete', 'new-password');
    expect(field).toHaveAccessibleDescription('Eight letters. Help');
    expect(toggle()).toHaveAttribute('aria-controls', 'secret');
    await userEvent.type(field, 'a');
    expect(onFocus).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('puts className on the outermost element', () => {
    const { container } = render(<PasswordInput aria-label="Password" className="w-40" />);
    expect(container.querySelector('[data-field]')).toHaveClass('w-40');
  });

  it('renames the button, and drops the lock', async () => {
    const { container, rerender } = render(
      <PasswordInput label="Hasło" revealLabel="Pokaż hasło" />,
    );
    expect(screen.getByRole('button', { name: 'Pokaż hasło' })).toBeInTheDocument();
    expect(container.querySelector('.lucide-lock')).not.toBeNull();
    rerender(<PasswordInput label="Hasło" revealLabel="Pokaż hasło" lockIcon={false} />);
    await waitFor(() => expect(container.querySelector('.lucide-lock')).toBeNull());
  });

  it('shows an eye while hidden and a crossed one while revealed', async () => {
    const { container } = render(<PasswordInput label="Password" />);
    expect(container.querySelector('.lucide-eye')).not.toBeNull();
    await userEvent.click(toggle());
    expect(container.querySelector('.lucide-eye-off')).not.toBeNull();
    await waitFor(() => expect(container.querySelector('.lucide-eye')).toBeNull());
  });

  it('takes fast repeated toggling in Strict Mode', async () => {
    render(
      <StrictMode>
        <PasswordInput label="Password" />
      </StrictMode>,
    );
    for (let index = 0; index < 5; index++) fireEvent.click(toggle());
    expect(input()).toHaveAttribute('type', 'text');
    expect(toggle()).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('PasswordStrength', () => {
  it.each([
    ['empty', 0, 'Use 8 characters or more.'],
    ['weak', 1, 'Weak: easy to guess.'],
    ['fair', 2, 'Fair: add a number or a symbol.'],
    ['good', 3, 'Good password.'],
    ['strong', 4, 'Strong password.'],
  ] as const)('is a meter that says %s in words', (level, value, words) => {
    const { container } = render(<PasswordStrength level={level} />);
    const meter = screen.getByRole('meter', { name: 'Password strength' });
    expect(meter).toHaveAttribute('aria-valuenow', String(value));
    expect(meter).toHaveAttribute('aria-valuemax', '4');
    expect(meter).toHaveAttribute('aria-valuetext', words);
    expect(container.querySelector('[data-level]')).toHaveTextContent(words);
    expect(container.querySelectorAll('[data-filled]')).toHaveLength(value);
  });

  it('starts empty', () => {
    render(<PasswordStrength />);
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '0');
  });

  it('takes its own words and name, and may have no words', async () => {
    const { rerender } = render(
      <PasswordStrength aria-label="Siła hasła" level="good">
        Dobre hasło.
      </PasswordStrength>,
    );
    const meter = screen.getByRole('meter', { name: 'Siła hasła' });
    expect(meter).toHaveAttribute('aria-valuetext', 'Dobre hasło.');
    rerender(
      <PasswordStrength aria-label="Siła hasła" level="good">
        {''}
      </PasswordStrength>,
    );
    await waitFor(() => expect(screen.queryByText('Dobre hasło.')).not.toBeInTheDocument());
    expect(meter).toHaveAttribute('aria-valuetext', 'Good password.');
  });

  it('can be named by another element', () => {
    render(
      <>
        <h2 id="heading">How safe it is</h2>
        <PasswordStrength aria-labelledby="heading" />
      </>,
    );
    expect(screen.getByRole('meter', { name: 'How safe it is' })).toBeInTheDocument();
  });

  it('describes a field with its words', () => {
    render(
      <>
        <PasswordInput label="Password" aria-describedby="strength" />
        <PasswordStrength id="strength" level="good" />
      </>,
    );
    expect(input()).toHaveAccessibleDescription(/Good password\./);
  });

  it('forwards the ref, className, style and data attributes', () => {
    const ref = createRef<HTMLDivElement>();
    const onClick = vi.fn();
    render(
      <PasswordStrength
        ref={ref}
        className="w-40"
        id="meter"
        data-testid="meter"
        style={{ order: 2 }}
        onClick={onClick}
      />,
    );
    const meter = screen.getByTestId('meter');
    expect(ref.current).toBe(meter);
    expect(meter).toHaveClass('w-40');
    expect(meter).toHaveAttribute('id', 'meter');
    expect(meter).toHaveStyle({ order: 2 });
    fireEvent.click(meter);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('announces a new level once the typing pauses, and not the first', () => {
    vi.useFakeTimers();
    const meter = (level: PasswordStrengthLevel) => <PasswordStrength level={level} />;
    const { rerender } = render(meter('weak'));
    act(() => vi.advanceTimersByTime(2000));
    expect(announcements()).toEqual([]);

    rerender(meter('fair'));
    act(() => vi.advanceTimersByTime(500));
    rerender(meter('good'));
    act(() => vi.advanceTimersByTime(1200));
    expect(announcements()).toEqual(['Good password.']);
  });

  it('says nothing about a change that is taken back in time', () => {
    vi.useFakeTimers();
    const { rerender } = render(<PasswordStrength level="weak" />);
    rerender(<PasswordStrength level="fair" />);
    act(() => vi.advanceTimersByTime(500));
    rerender(<PasswordStrength level="weak" />);
    act(() => vi.advanceTimersByTime(2000));
    expect(announcements()).toEqual([]);
  });

  it('announces inside a dialog around it', () => {
    vi.useFakeTimers();
    const field = (level: PasswordStrengthLevel) => (
      <div role="dialog" aria-label="Sign up">
        <PasswordStrength level={level} />
      </div>
    );
    const { rerender } = render(field('empty'));
    rerender(field('strong'));
    act(() => vi.advanceTimersByTime(1200));
    expect(screen.getByRole('dialog')).toContainElement(screen.getByRole('status'));
  });

  it('stops announcing when it unmounts', () => {
    vi.useFakeTimers();
    const { rerender, unmount } = render(<PasswordStrength level="weak" />);
    rerender(<PasswordStrength level="good" />);
    unmount();
    act(() => vi.advanceTimersByTime(2000));
    expect(announcements()).toEqual([]);
  });
});

describe('PasswordRequirements', () => {
  const list = (met: boolean) => (
    <PasswordRequirements aria-label="Rules">
      <PasswordRequirement met={met}>A number</PasswordRequirement>
      <PasswordRequirement>A symbol</PasswordRequirement>
    </PasswordRequirements>
  );
  const items = () => screen.getAllByRole('listitem').map((item) => item.textContent);

  it('is a list that says which rules are met', async () => {
    const { rerender } = render(list(false));
    expect(screen.getByRole('list', { name: 'Rules' })).toBeInTheDocument();
    expect(items()).toEqual(['Missing: A number', 'Missing: A symbol']);
    rerender(list(true));
    await waitFor(() => expect(items()).toEqual(['Met: A number', 'Missing: A symbol']));
    await expectNoA11yViolations();
  });

  it('takes its words in another language', () => {
    render(
      <ul>
        <PasswordRequirement met metLabel="Spełnione">
          Cyfra
        </PasswordRequirement>
        <PasswordRequirement missingLabel="Brakuje">Symbol</PasswordRequirement>
      </ul>,
    );
    expect(items()).toEqual(['Spełnione: Cyfra', 'Brakuje: Symbol']);
  });

  it('forwards refs and attributes', () => {
    const list = createRef<HTMLUListElement>();
    const item = createRef<HTMLLIElement>();
    render(
      <PasswordRequirements ref={list} className="w-40" data-testid="list">
        <PasswordRequirement ref={item} className="opacity-50" id="rule" data-testid="rule">
          <strong>A number</strong>
        </PasswordRequirement>
      </PasswordRequirements>,
    );
    expect(list.current).toBe(screen.getByTestId('list'));
    expect(list.current).toHaveClass('w-40');
    expect(item.current).toBe(screen.getByTestId('rule'));
    expect(item.current).toHaveClass('opacity-50');
    expect(item.current).toHaveAttribute('id', 'rule');
  });

  it('announces a rule that is met after a pause, without the old icon', () => {
    vi.useFakeTimers();
    const { rerender } = render(list(false));
    rerender(list(true));
    act(() => vi.advanceTimersByTime(1200));
    expect(announcements()).toEqual(['Met: A number']);
  });

  it('leaves and returns under Presence', async () => {
    const rules = (extra: boolean) => (
      <PasswordRequirements>
        <Presence present={extra}>
          <PasswordRequirement>Extra</PasswordRequirement>
        </Presence>
      </PasswordRequirements>
    );
    const { rerender } = render(rules(true));
    rerender(rules(false));
    await waitFor(() => expect(screen.queryByText('Extra')).not.toBeInTheDocument());
    rerender(rules(true));
    expect(screen.getByText('Extra')).toBeInTheDocument();
  });

  it('takes hundreds of rules and none', () => {
    const { rerender } = render(<PasswordRequirements />);
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    rerender(
      <PasswordRequirements>
        {Array.from({ length: 200 }, (_, index) => (
          <PasswordRequirement key={index}>{`Rule ${index}`}</PasswordRequirement>
        ))}
      </PasswordRequirements>,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(200);
  });
});
