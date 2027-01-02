import { Field } from '@base-ui/react/field';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Field as LurtField, Form } from '../field';
import { Switch, type SwitchProps } from './switch';
import * as stories from './switch.stories';

// What of docs/quality.md does not apply to a switch:
// - focus placement and return, Escape: it opens nothing and removes nothing;
// - arrow keys, items, loading, error: the APG switch and the design have none;
// - status messages: the role announces its own state;
// - entering and leaving: nothing mounts, the thumb slides and colours fade.
// Contrast, size, motion, forced colours, direction, zoom and touch need a
// browser: switch.e2e.ts.

const toggle = () => screen.getByRole('switch');

describe('Switch', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is disabled by a disabled fieldset around it, as long as that lasts', async () => {
    const onCheckedChange = vi.fn();
    const form = (disabled: boolean) => (
      <fieldset disabled={disabled}>
        <Switch label="Sounds" onCheckedChange={onCheckedChange} />
      </fieldset>
    );
    const { rerender } = render(form(true));
    expect(toggle()).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(toggle());
    await userEvent.click(screen.getByText('Sounds'));
    await userEvent.tab();
    expect(toggle()).not.toHaveFocus();
    expect(onCheckedChange).not.toHaveBeenCalled();

    rerender(form(false));
    await waitFor(() => expect(toggle()).not.toHaveAttribute('aria-disabled'));
    await userEvent.click(toggle());
    expect(toggle()).toBeChecked();
  });

  describe('names and keys', () => {
    it('is named and described, and flipped by a click on its text', async () => {
      const onCheckedChange = vi.fn();
      render(
        <Switch label="Sounds" description="On new messages." onCheckedChange={onCheckedChange} />,
      );
      expect(toggle()).toHaveAccessibleName('Sounds');
      expect(toggle()).toHaveAccessibleDescription('On new messages.');
      expect(toggle()).not.toBeChecked();
      await userEvent.click(screen.getByText('Sounds'));
      expect(toggle()).toBeChecked();
      await userEvent.click(screen.getByText('On new messages.'));
      expect(toggle()).not.toBeChecked();
      expect(onCheckedChange).toHaveBeenCalledTimes(2);
    });

    it('is described by its description and by yours', () => {
      render(
        <>
          <Switch label="Sounds" description="On new messages." aria-describedby="hint" />
          <p id="hint">Saved at once.</p>
        </>,
      );
      expect(toggle()).toHaveAccessibleDescription('On new messages. Saved at once.');
    });

    it('keeps its description when yours is undefined', () => {
      render(<Switch label="Sounds" description="On new messages." aria-describedby={undefined} />);
      expect(toggle()).toHaveAccessibleDescription('On new messages.');
    });

    it('takes the description of a field around it', () => {
      render(
        <Field.Root>
          <Switch label="Sounds" />
          <Field.Description>Saved at once.</Field.Description>
        </Field.Root>,
      );
      expect(toggle()).toHaveAccessibleDescription('Saved at once.');
    });

    it('is one Tab stop, flipped by Space and by Enter', async () => {
      const onCheckedChange = vi.fn();
      render(
        <>
          <Switch label="Sounds" onCheckedChange={onCheckedChange} />
          <button type="button">Next</button>
        </>,
      );
      await userEvent.tab();
      expect(toggle()).toHaveFocus();
      await userEvent.keyboard(' ');
      expect(toggle()).toBeChecked();
      await userEvent.keyboard('{Enter}');
      expect(toggle()).not.toBeChecked();
      expect(onCheckedChange).toHaveBeenCalledTimes(2);
      await userEvent.tab();
      expect(screen.getByRole('button')).toHaveFocus();
    });

    it.each([
      ['alone', <Switch key="a" aria-label="Sounds" />],
      ['with only a description', <Switch key="b" aria-label="Sounds" description="Loud ones." />],
      ['with an empty label', <Switch key="c" aria-label="Sounds" label="" description="" />],
    ])('takes its name from aria-label %s', async (_, element) => {
      render(element);
      expect(toggle()).toHaveAccessibleName('Sounds');
      await expectNoA11yViolations();
    });

    it('is named and flipped by a label of your own', async () => {
      render(
        <>
          <label htmlFor="sounds">Sounds</label>
          <Switch id="sounds" />
        </>,
      );
      expect(toggle()).toHaveAccessibleName('Sounds');
      await userEvent.click(screen.getByText('Sounds'));
      expect(toggle()).toBeChecked();
    });
  });

  describe('state', () => {
    it('starts on with defaultChecked and then holds its own state', async () => {
      render(<Switch aria-label="Sounds" defaultChecked />);
      expect(toggle()).toBeChecked();
      await userEvent.click(toggle());
      expect(toggle()).not.toBeChecked();
    });

    it('works controlled', async () => {
      function Controlled() {
        const [checked, setChecked] = useState(false);
        return (
          <>
            <Switch aria-label="Sounds" checked={checked} onCheckedChange={setChecked} />
            <button type="button" onClick={() => setChecked(false)}>
              Off
            </button>
          </>
        );
      }
      render(<Controlled />);
      await userEvent.click(toggle());
      expect(toggle()).toBeChecked();
      await userEvent.click(screen.getByRole('button'));
      expect(toggle()).not.toBeChecked();
    });

    it('stays put when the parent refuses the change', async () => {
      const onCheckedChange = vi.fn();
      render(<Switch label="Sounds" checked={false} onCheckedChange={onCheckedChange} />);
      await userEvent.click(toggle());
      await userEvent.click(screen.getByText('Sounds'));
      expect(toggle()).not.toBeChecked();
      expect(onCheckedChange).toHaveBeenCalledTimes(2);
    });

    it('keeps the old state when the change is cancelled', async () => {
      render(<Switch label="Sounds" onCheckedChange={(_, details) => details.cancel()} />);
      await userEvent.click(toggle());
      expect(toggle()).not.toBeChecked();
    });

    it('takes fast repeated flips, in Strict Mode too', async () => {
      const onCheckedChange = vi.fn();
      render(<Switch label="Sounds" onCheckedChange={onCheckedChange} />, { wrapper: StrictMode });
      await userEvent.dblClick(toggle());
      await userEvent.click(toggle());
      expect(toggle()).toBeChecked();
      expect(onCheckedChange).toHaveBeenCalledTimes(3);
    });
  });

  describe('disabled and read-only', () => {
    it('cannot be flipped or reached when disabled', async () => {
      const onCheckedChange = vi.fn();
      render(<Switch label="Sounds" disabled onCheckedChange={onCheckedChange} />);
      await userEvent.click(screen.getByText('Sounds'));
      await userEvent.click(toggle());
      await userEvent.tab();
      expect(toggle()).not.toHaveFocus();
      expect(toggle()).toHaveAttribute('aria-disabled', 'true');
      expect(toggle()).not.toBeChecked();
      expect(onCheckedChange).not.toHaveBeenCalled();
    });

    it('can be reached but not flipped when read-only', async () => {
      const onCheckedChange = vi.fn();
      render(<Switch label="Sounds" readOnly onCheckedChange={onCheckedChange} />);
      await userEvent.tab();
      expect(toggle()).toHaveFocus();
      await userEvent.keyboard(' ');
      await userEvent.click(screen.getByText('Sounds'));
      await userEvent.click(toggle());
      expect(toggle()).toHaveAttribute('aria-readonly', 'true');
      expect(toggle()).not.toBeChecked();
      expect(onCheckedChange).not.toHaveBeenCalled();
    });
  });

  describe('forwarding', () => {
    it('puts ref, attributes and handlers on the control, className outside', async () => {
      const ref = createRef<HTMLSpanElement>();
      const inputRef = createRef<HTMLInputElement>();
      const onClick = vi.fn();
      const onKeyDown = vi.fn();
      render(
        <Switch
          ref={ref}
          inputRef={inputRef}
          className="outer"
          style={{ marginTop: 3 }}
          data-testid="control"
          aria-describedby="hint"
          aria-label="Sounds"
          onClick={onClick}
          onKeyDown={onKeyDown}
        />,
      );
      expect(ref.current).toBe(toggle());
      expect(inputRef.current).toHaveAttribute('type', 'checkbox');
      expect(toggle()).toBe(screen.getByTestId('control'));
      expect(toggle()).toHaveStyle({ marginTop: '3px' });
      expect(toggle()).toHaveAttribute('aria-describedby', 'hint');
      expect(toggle().parentElement).toHaveClass('outer');
      await userEvent.click(toggle());
      await userEvent.keyboard(' ');
      expect(onClick).toHaveBeenCalled();
      expect(onKeyDown).toHaveBeenCalled();
      // The caller's handlers did not replace the switch's.
      expect(toggle()).not.toBeChecked();
    });

    it('takes a callback for the input, and clears it', () => {
      const inputRef = vi.fn();
      const { unmount } = render(<Switch aria-label="Sounds" inputRef={inputRef} />);
      expect(inputRef).toHaveBeenLastCalledWith(expect.any(HTMLInputElement));
      unmount();
      expect(inputRef).toHaveBeenLastCalledWith(null);
    });
  });

  describe('in a form', () => {
    const data = (form: HTMLFormElement) => Object.fromEntries(new FormData(form));

    function Form({ onReset, ...props }: SwitchProps & { onReset?: React.FormEventHandler }) {
      return (
        <form aria-label="Settings" onReset={onReset}>
          <Switch name="sounds" label="Sounds" {...props} />
          <button type="reset">Reset</button>
        </form>
      );
    }
    const form = () => screen.getByRole<HTMLFormElement>('form');
    const reset = () => userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 10)));

    it('submits its name only when on, with its value', async () => {
      render(<Form value="yes" />);
      expect(data(form())).toEqual({});
      await userEvent.click(toggle());
      expect(data(form())).toEqual({ sounds: 'yes' });
    });

    it('submits uncheckedValue when off', () => {
      render(<Form uncheckedValue="no" />);
      expect(data(form())).toEqual({ sounds: 'no' });
    });

    it.each([false, true])('goes back to defaultChecked=%s on reset', async (initial) => {
      const onCheckedChange = vi.fn();
      render(<Form defaultChecked={initial} onCheckedChange={onCheckedChange} />);
      for (const round of [1, 2]) {
        await userEvent.click(toggle());
        await reset();
        await waitFor(() => expect(toggle()).toHaveAttribute('aria-checked', String(initial)));
        expect(data(form())).toEqual(initial ? { sounds: 'on' } : {});
        // A reset is not the user flipping it.
        expect(onCheckedChange).toHaveBeenCalledTimes(round);
      }
    });

    it('stays when the reset is cancelled', async () => {
      render(<Form onReset={(event) => event.preventDefault()} />);
      await userEvent.click(toggle());
      await reset();
      await settle();
      expect(toggle()).toBeChecked();
      expect(data(form())).toEqual({ sounds: 'on' });
    });

    it('keeps a controlled state, and submits what it shows', async () => {
      render(<Form checked={false} />);
      await reset();
      await settle();
      expect(toggle()).not.toBeChecked();
      expect(data(form())).toEqual({});
    });

    it('resets with a form it only names in form', async () => {
      render(
        <>
          <form id="elsewhere" aria-label="Elsewhere">
            <button type="reset">Reset</button>
          </form>
          <Switch form="elsewhere" name="sounds" label="Sounds" />
        </>,
      );
      await userEvent.click(toggle());
      await reset();
      await waitFor(() => expect(toggle()).not.toBeChecked());
    });

    it('ignores the reset of another form, and may unmount during its own', async () => {
      const { unmount } = render(
        <>
          <Form />
          <form aria-label="Other">
            <button type="reset">Other</button>
          </form>
        </>,
      );
      await userEvent.click(toggle());
      await userEvent.click(screen.getByRole('button', { name: 'Other' }));
      await settle();
      expect(toggle()).toBeChecked();
      await reset();
      unmount();
      await settle();
    });

    it('still resets after its control was remounted', async () => {
      // With no text the row is a span, with some a label: the control is new.
      const { rerender } = render(<Form label={undefined} aria-label="Sounds" />);
      rerender(<Form label={undefined} aria-label="Sounds" description="On new messages." />);
      await userEvent.click(toggle());
      await reset();
      await waitFor(() => expect(toggle()).not.toBeChecked());
      expect(data(form())).toEqual({});
    });

    it('is invalid while required and off', async () => {
      render(<Form required />);
      expect(toggle()).toHaveAttribute('aria-required', 'true');
      expect(form().checkValidity()).toBe(false);
      await userEvent.click(toggle());
      expect(form().checkValidity()).toBe(true);
    });
  });

  it.each([
    ['sm', 'w-7', '3', '3px'],
    ['md', 'w-9', '4', '4px'],
    ['lg', 'w-11', '5', '5px'],
  ] as const)('sizes %s', (size, track, step, stretch) => {
    render(<Switch aria-label="Sounds" size={size} />);
    expect(toggle()).toHaveClass(track, 'motion-state');
    expect(toggle().firstElementChild).toHaveClass(
      'switch-thumb',
      `[--switch-size:--spacing(${step})]`,
      `[--switch-travel:--spacing(${step})]`,
      `[--switch-stretch:${stretch}]`,
    );
  });
});

describe('invalid', () => {
  it('is invalid as the Field around it is', () => {
    const { rerender } = render(
      <LurtField status="invalid" message="Turn it on.">
        <Switch label="Two-step sign-in" />
      </LurtField>,
    );
    expect(toggle()).toHaveAttribute('aria-invalid', 'true');
    expect(toggle()).toHaveAttribute('data-invalid');
    expect(toggle()).toHaveClass('switch-invalid');
    expect(toggle()).toHaveAccessibleDescription('Turn it on.');
    rerender(
      <LurtField>
        <Switch label="Two-step sign-in" />
      </LurtField>,
    );
    expect(toggle()).not.toHaveAttribute('aria-invalid');
  });

  it('is invalid after a Form is sent with a required one off', async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <LurtField name="secure">
          <Switch label="Two-step sign-in" required />
        </LurtField>
        <button type="submit">Send</button>
      </Form>,
    );
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(toggle()).toHaveAttribute('aria-invalid', 'true');
    expect(onFormSubmit).not.toHaveBeenCalled();
  });
});
