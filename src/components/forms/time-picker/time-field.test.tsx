import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations } from '../../../test/a11y';
import { renderInShadow } from '../../../test/shadow';
import { Field } from '../field/field';
import { Form } from '../field/form';
import { SheetOnPhonesProvider } from '../../overlays/sheet/sheet-on-phones';
import { TimeField } from './time-field';

const input = (name = 'Start') => screen.getByRole<HTMLInputElement>('textbox', { name });
const clock = () => screen.getByRole('button', { name: 'Choose time' });
const dialog = () => screen.queryByRole('dialog');
const spin = (name: string) => screen.getByRole('spinbutton', { name });
const submitted = () => new FormData(document.querySelector('form')!).getAll('time');

describe('TimeField', () => {
  it('finishes what is typed only where the focus really leaves', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TimeField label="Start" onValueChange={onValueChange} />);
    await user.type(input(), '1:');
    // Another window: the blur comes, and the input keeps the focus.
    fireEvent.blur(input());
    expect(onValueChange).not.toHaveBeenCalled();
    expect(input()).toHaveValue('1:');
    await user.tab();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('01:00');
  });

  it('does so in a shadow root too', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { getByRole } = renderInShadow(<TimeField label="Start" onValueChange={onValueChange} />);
    const field = getByRole('textbox', { name: 'Start' });
    await user.type(field, '1:');
    fireEvent.blur(field);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(field).toHaveValue('1:');
    act(() => field.blur());
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('01:00');
  });

  it('is a text field with a clock button that opens a picker', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<TimeField label="Start" defaultValue="14:30" onOpenChange={onOpenChange} />);
    expect(input()).toHaveValue('14:30');
    expect(input()).toHaveAttribute('dir', 'ltr');
    expect(clock()).toHaveAttribute('aria-haspopup', 'dialog');
    expect(clock()).toHaveAttribute('aria-expanded', 'false');
    await expectNoA11yViolations();

    await user.click(clock());
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(clock()).toHaveAttribute('aria-expanded', 'true');
    expect(await screen.findByRole('dialog', { name: 'Start' })).toBeInTheDocument();
    await waitFor(() => expect(spin('Hour')).toHaveFocus());
    await expectNoA11yViolations();

    await user.keyboard('{ArrowUp}');
    expect(input()).toHaveValue('15:30');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(dialog()).toBeNull());
    await waitFor(() => expect(clock()).toHaveFocus());
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('opens with the down arrow, and Enter closes back to the input', async () => {
    const user = userEvent.setup();
    render(<TimeField label="Start" defaultValue="14:30" />);
    await user.click(input());
    expect(dialog()).toBeNull();
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(spin('Hour')).toHaveFocus());
    await user.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(dialog()).toBeNull());
    await waitFor(() => expect(input()).toHaveFocus());
    expect(input()).toHaveValue('13:30');
  });

  it('leaves the keys of an input method alone', () => {
    const onValueChange = vi.fn();
    render(<TimeField label="Start" hourCycle="h12" onValueChange={onValueChange} />);
    fireEvent.change(input(), { target: { value: '1:30 p' } });
    for (const key of ['ArrowDown', 'Enter']) {
      fireEvent.keyDown(input(), { key, isComposing: true });
      // As Safari tells it.
      fireEvent.keyDown(input(), { key, keyCode: 229 });
    }
    expect(dialog()).toBeNull();
    expect(input()).toHaveValue('1:30 p');
  });

  it('takes the time the wheel shows with Enter', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TimeField label="Start" onValueChange={onValueChange} />);
    await user.click(clock());
    await waitFor(() => expect(spin('Hour')).toHaveFocus());
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('12:00');
    expect(input()).toHaveValue('12:00');
  });

  it('closes once a slot is clicked, but not while the arrows choose', async () => {
    const user = userEvent.setup();
    render(<TimeField label="Start" type="slots" slots={['09:00', '10:00', '11:00']} />);
    await user.click(clock());
    await waitFor(() => expect(screen.getByRole('radio', { name: '09:00' })).toHaveFocus());
    await user.keyboard('{ArrowRight}');
    expect(input()).toHaveValue('10:00');
    expect(dialog()).not.toBeNull();
    await user.click(screen.getByRole('radio', { name: '11:00' }));
    await waitFor(() => expect(dialog()).toBeNull());
    expect(input()).toHaveValue('11:00');

    for (const key of ['{Enter}', ' ']) {
      await user.click(clock());
      await waitFor(() => expect(screen.getByRole('radio', { name: '11:00' })).toHaveFocus());
      await user.keyboard(key);
      await waitFor(() => expect(dialog()).toBeNull());
    }
  });

  it('takes a typed time and writes it out when the field is left', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TimeField label="Start" onValueChange={onValueChange} />);
    await user.type(input(), '9:0');
    expect(onValueChange).not.toHaveBeenCalled();
    await user.type(input(), '5');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('09:05');
    expect(input()).toHaveValue('9:05');
    await user.tab({ shift: true });
    expect(input()).toHaveValue('09:05');

    await user.clear(input());
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    await user.type(input(), '1730');
    expect(onValueChange).toHaveBeenLastCalledWith('17:30');
    await user.clear(input());
    await user.type(input(), '8');
    await user.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith('08:00');
    expect(input()).toHaveValue('08:00');
  });

  it('keeps what it cannot read, invalid and without a value', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TimeField label="Start" defaultValue="14:30" onValueChange={onValueChange} />);
    await user.clear(input());
    await user.type(input(), 'later');
    await user.tab();
    expect(input()).toHaveValue('later');
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(input().validationMessage).toBe('Enter a time such as 14:30');
  });

  it('is invalid with a time out of range or turned down', () => {
    const { rerender } = render(<TimeField label="Start" value="08:00" min="09:00" max="17:00" />);
    expect(input().validationMessage).toBe('Choose 09:00 or later');
    rerender(<TimeField label="Start" value="18:00" min="09:00" max="17:00" />);
    expect(input().validationMessage).toBe('Choose 17:00 or earlier');
    rerender(<TimeField label="Start" value="12:00" min="22:00" max="02:00" />);
    expect(input().validationMessage).toBe('Choose a time from 22:00 to 02:00');
    rerender(<TimeField label="Start" value="12:00" isTimeDisabled={() => true} />);
    expect(input().validationMessage).toBe('That time is not available');
    rerender(<TimeField label="Start" value="12:00" />);
    expect(input().validationMessage).toBe('');
  });

  it('says what is wrong with typed text, once the field is left', async () => {
    const user = userEvent.setup();
    render(<TimeField label="Start" helper="Your local time" />);
    await user.type(input(), 'later');
    expect(screen.queryByText('Enter a time such as 14:30')).toBeNull();
    expect(input()).not.toHaveAttribute('aria-invalid');
    await user.tab();
    expect(screen.getByText('Enter a time such as 14:30')).toBeVisible();
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    expect(input()).toHaveAccessibleDescription('Enter a time such as 14:30');
    await expectNoA11yViolations();

    // Typing again takes it back, and the helper text returns.
    await user.clear(input());
    expect(input()).not.toHaveAttribute('aria-invalid');
    await waitFor(() => expect(screen.queryByText('Enter a time such as 14:30')).toBeNull());
    expect(screen.getByText('Your local time')).toBeVisible();
    await user.tab();
    expect(input()).not.toHaveAttribute('aria-invalid');
  });

  it('says why a typed time cannot be taken, until another is picked', async () => {
    const user = userEvent.setup();
    render(<TimeField label="Start" min="09:00" max="17:00" />);
    await user.type(input(), '08:00');
    await user.keyboard('{Enter}');
    expect(screen.getByText('Choose 09:00 or later')).toBeVisible();
    await user.click(clock());
    await waitFor(() => expect(spin('Hour')).toHaveFocus());
    await user.keyboard('{ArrowUp}');
    await waitFor(() => expect(screen.queryByText('Choose 09:00 or later')).toBeNull());
    expect(input()).not.toHaveAttribute('aria-invalid');
  });

  it('keeps quiet about a time it was given, and lets an error of yours go first', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<TimeField label="Start" value="08:00" min="09:00" />);
    await user.tab();
    await user.tab();
    expect(screen.queryByText('Choose 09:00 or later')).toBeNull();
    rerender(<TimeField label="Start" min="09:00" error="The office is closed" />);
    await user.type(input(), 'soon');
    await user.tab();
    expect(screen.getByText('The office is closed')).toBeVisible();
    expect(screen.queryByText('Enter a time such as 14:30')).toBeNull();
  });

  it('drops the message when its form is reset', async () => {
    const user = userEvent.setup();
    render(
      <form>
        <TimeField label="Start" name="time" />
        <button type="reset">Reset</button>
      </form>,
    );
    await user.type(input(), 'later');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(input()).toHaveValue(''));
    await waitFor(() => expect(screen.queryByText('Enter a time such as 14:30')).toBeNull());
    expect(input()).not.toHaveAttribute('aria-invalid');
  });

  it('reads and writes a 12-hour clock', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <TimeField
        label="Start"
        hourCycle="h12"
        locale="en-US"
        defaultValue="14:30"
        onValueChange={onValueChange}
      />,
    );
    expect(input().value.replace(/\s/g, ' ')).toBe('2:30 PM');
    expect(input()).toHaveAttribute('inputmode', 'text');
    await user.clear(input());
    await user.type(input(), '11:15 am');
    expect(onValueChange).toHaveBeenLastCalledWith('11:15');
  });

  it('can be held by the caller, who may refuse a change', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TimeField label="Start" value="14:30" onValueChange={onValueChange} />);
    await user.clear(input());
    await user.tab();
    expect(onValueChange).toHaveBeenCalledWith(null);
    expect(input()).toHaveValue('14:30');
  });

  it('can have its popup held by the caller', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <TimeField label="Start" open={false} onOpenChange={onOpenChange} />,
    );
    fireEvent.click(clock());
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(dialog()).toBeNull();
    rerender(<TimeField label="Start" open onOpenChange={onOpenChange} />);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    rerender(<TimeField label="Start" open={false} onOpenChange={onOpenChange} />);
    await waitFor(() => expect(dialog()).toBeNull());
  });

  it('can be open from the start', async () => {
    render(<TimeField label="Start" defaultOpen />);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it.each(['disabled', 'readOnly'] as const)('does not open while %s', async (state) => {
    const user = userEvent.setup();
    render(<TimeField label="Start" {...{ [state]: true }} defaultValue="14:30" defaultOpen />);
    expect(clock()).toBeDisabled();
    expect(dialog()).toBeNull();
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    await user.click(input());
    expect(dialog()).toBeNull();
  });

  it('shows the loading line and says so', () => {
    render(<TimeField label="Start" loading />);
    expect(input()).toHaveAttribute('aria-busy', 'true');
    expect(document.querySelector('[data-field-loading]')).not.toBeNull();
  });

  it('forwards to the input', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLInputElement>();
    const handlers = { onFocus: vi.fn(), onBlur: vi.fn(), onKeyDown: vi.fn(), onClick: vi.fn() };
    render(
      <TimeField
        ref={ref}
        label="Start"
        id="start"
        data-kind="start"
        className="outer"
        {...handlers}
      />,
    );
    expect(ref.current).toBe(input());
    expect(input()).toHaveAttribute('id', 'start');
    expect(input()).toHaveAttribute('data-kind', 'start');
    expect(input().closest('[data-field]')).toHaveClass('outer');
    await user.click(input());
    await user.keyboard('1');
    await user.tab();
    for (const handler of Object.values(handlers)) expect(handler).toHaveBeenCalled();
    expect(input()).toHaveValue('01:00');
  });

  it('works in Strict Mode', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <StrictMode>
        <TimeField label="Start" onValueChange={onValueChange} />
      </StrictMode>,
    );
    await user.type(input(), '14:30');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('14:30');
  });

  describe('in a form', () => {
    it('submits "HH:mm" whatever it shows, and goes back on reset', async () => {
      const user = userEvent.setup();
      render(
        <form>
          <TimeField
            label="Start"
            name="time"
            hourCycle="h12"
            locale="en-US"
            defaultValue="14:30"
          />
          <button type="reset">Reset</button>
        </form>,
      );
      expect(submitted()).toEqual(['14:30']);
      await user.clear(input());
      await user.type(input(), '5:00 pm');
      expect(submitted()).toEqual(['17:00']);
      await user.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(submitted()).toEqual(['14:30']));
      expect(input().value.replace(/\s/g, ' ')).toBe('2:30 PM');
    });

    it('has the value in place when Enter submits it', async () => {
      const user = userEvent.setup();
      const sent: string[] = [];
      render(
        <form
          onSubmit={(event) => {
            event.preventDefault();
            sent.push(...(submitted() as string[]));
          }}
        >
          <TimeField label="Start" name="time" />
        </form>,
      );
      await user.type(input(), '9');
      await user.keyboard('{Enter}');
      expect(sent).toEqual(['09:00']);
    });

    it('is left out while disabled, also by a <fieldset>', () => {
      render(
        <form>
          <TimeField label="Start" name="time" defaultValue="14:30" disabled />
          <fieldset disabled>
            <TimeField label="End" name="time" defaultValue="15:30" />
          </fieldset>
        </form>,
      );
      expect(submitted()).toEqual([]);
    });

    it('is required', () => {
      render(
        <form>
          <TimeField label="Start" name="time" required />
        </form>,
      );
      expect(input().validity.valueMissing).toBe(true);
    });

    it('works with a Form, its errors and a Field', async () => {
      const user = userEvent.setup();
      const onFormSubmit = vi.fn();
      function Example() {
        const [errors, setErrors] = useState<Record<string, string>>({});
        return (
          <Form
            errors={errors}
            onFormSubmit={(values) => {
              onFormSubmit(values);
              setErrors({ end: 'Too close to the start' });
            }}
          >
            <TimeField label="Start" name="start" required />
            <Field label="End" name="end">
              <TimeField />
            </Field>
            <button type="submit">Send</button>
          </Form>
        );
      }
      render(<Example />);
      await user.click(screen.getByRole('button', { name: 'Send' }));
      expect(onFormSubmit).not.toHaveBeenCalled();
      expect(input()).toHaveFocus();
      expect(input()).toHaveAttribute('aria-invalid', 'true');

      await user.type(input(), '09:00');
      await user.type(input('End'), '10:00');
      await user.click(screen.getByRole('button', { name: 'Send' }));
      expect(onFormSubmit).toHaveBeenCalledWith({ start: '09:00', end: '10:00' });
      expect(await screen.findByText('Too close to the start')).toBeInTheDocument();
      expect(new FormData(document.querySelector('form')!).get('end')).toBe('10:00');
      await user.type(input('End'), '{Backspace}1');
      expect(screen.queryByText('Too close to the start')).toBeNull();
    });

    it('keeps a picker in its popup out of the Field', async () => {
      const user = userEvent.setup();
      const onFormSubmit = vi.fn();
      render(
        <Form onFormSubmit={onFormSubmit}>
          <Field label="Start" name="start">
            <TimeField type="slots" slots={['09:00', '10:00']} />
          </Field>
          <button type="submit">Send</button>
        </Form>,
      );
      await user.click(clock());
      await user.click(await screen.findByRole('radio', { name: '10:00' }));
      await waitFor(() => expect(dialog()).toBeNull());
      await user.click(screen.getByRole('button', { name: 'Send' }));
      expect(onFormSubmit).toHaveBeenCalledWith({ start: '10:00' }, expect.anything());
    });
  });

  describe('as a sheet', () => {
    const sheet = () => <TimeField popup="sheet" label="Start" popupTitle="Reminder time" />;

    it('opens by a press of the field, with a title and "Done"', async () => {
      const user = userEvent.setup();
      render(sheet());
      expect(input()).toHaveAttribute('inputmode', 'none');
      await user.click(input());
      const popup = await screen.findByRole('dialog', { name: 'Reminder time' });
      expect(within(popup).queryByRole('button', { name: 'Close' })).toBeNull();
      await waitFor(() => expect(popup).toContainElement(document.activeElement as HTMLElement));
      await expectNoA11yViolations();

      // "Done" takes the time the wheel shows.
      await user.click(within(popup).getByRole('button', { name: 'Done' }));
      await waitFor(() => expect(dialog()).toBeNull());
      expect(input()).toHaveValue('12:00');
      await waitFor(() => expect(input()).toHaveFocus());
    });

    it('keeps the value on Escape and returns focus to the clock', async () => {
      const user = userEvent.setup();
      render(sheet());
      await user.click(clock());
      await screen.findByRole('dialog');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(dialog()).toBeNull());
      expect(input()).toHaveValue('');
      await waitFor(() => expect(clock()).toHaveFocus());
    });

    it('invents no time for boxes left empty', async () => {
      render(<TimeField popup="sheet" type="typed" label="Start" />);
      await act(async () => fireEvent.click(clock()));
      fireEvent.click(await screen.findByRole('button', { name: 'Done' }));
      expect(input()).toHaveValue('');
    });
  });
});

describe('TimeField on a phone', () => {
  it.each([true, false])('takes sheetOnPhones={%s} over the provider around it', async (own) => {
    render(
      <SheetOnPhonesProvider enabled={!own}>
        <TimeField label="Start" sheetOnPhones={own} />
      </SheetOnPhonesProvider>,
    );
    await act(async () => fireEvent.click(clock()));
    const popup = await screen.findByRole('dialog');
    // The look of the sheet is CSS, below 40rem.
    expect(popup.classList.contains('sheet-popup')).toBe(own);
  });
});

describe('TimeField in a Field and a Form', () => {
  it('gives them "HH:mm", whatever the clock it shows', async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn();
    const validate = vi.fn((_value: unknown, _values: unknown) => null);
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field label="Start" name="start" validate={validate}>
          <TimeField hourCycle="h12" locale="en-US" defaultValue="14:30" />
        </Field>
        <TimeField label="End" name="end" hourCycle="h12" locale="en-US" />
        <button type="submit">Send</button>
      </Form>,
    );
    expect(input()).toHaveValue('2:30 PM');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(onFormSubmit.mock.lastCall![0]).toEqual({ start: '14:30', end: '' });
    expect(validate).toHaveBeenLastCalledWith('14:30', { start: '14:30', end: '' });

    await user.clear(input());
    await user.type(input(), '9:15 AM');
    await user.type(input('End'), '5pm');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(onFormSubmit.mock.lastCall![0]).toEqual({ start: '09:15', end: '17:00' });
  });

  it('is turned off by a disabled Field, clock and all', async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field label="Start" name="start" disabled>
          <TimeField defaultValue="14:30" defaultOpen />
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    expect(clock()).toBeDisabled();
    expect(dialog()).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onFormSubmit.mock.lastCall![0]).toEqual({});
  });
});

describe('TimeField after a change that was not typed', () => {
  const pick = async () => {
    await userEvent.click(clock());
    await userEvent.click(await screen.findByRole('radio', { name: '09:00' }));
    await userEvent.keyboard('{Escape}');
  };
  const field = <TimeField type="slots" slots={['09:00', '10:00']} />;

  it('is judged again by a Field that validates on blur', async () => {
    render(
      <Field
        label="Start"
        validationMode="onBlur"
        validate={(value) => (value === '09:00' ? 'Too early.' : null)}
      >
        {field}
      </Field>,
    );
    await pick();
    expect(await screen.findByText('Too early.')).toBeInTheDocument();
  });

  it('drops what a Form said of it', async () => {
    render(
      <Form errors={{ start: 'Taken.' }}>
        <Field label="Start" name="start">
          {field}
        </Field>
      </Form>,
    );
    expect(screen.getByText('Taken.')).toBeInTheDocument();
    await pick();
    await waitFor(() => expect(screen.queryByText('Taken.')).not.toBeInTheDocument());
  });

  it('resets to the default it has by then', async () => {
    const view = (value: string) => (
      <form>
        <TimeField label="Start" name="time" defaultValue={value} />
      </form>
    );
    const { rerender } = render(view('09:00'));
    rerender(view('10:00'));
    act(() => document.querySelector('form')!.reset());
    await waitFor(() => expect(submitted()).toEqual(['10:00']));
  });
});
