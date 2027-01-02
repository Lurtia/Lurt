import { DirectionProvider } from '@base-ui/react/direction-provider';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { hasFocus } from '../../../lib/has-focus';
import { renderInShadow } from '../../../test/shadow';
import { Field } from '../field/field';
import { Form } from '../field/form';
import { TimePicker } from './time-picker';
import * as stories from './time-picker.stories';
import { TimeSlot } from './time-slot';

const spin = (name: string) => screen.getByRole('spinbutton', { name });
const hour = () => spin('Hour');
const minute = () => spin('Minute');
const radio = (name: string) => screen.getByRole('radio', { name });
const submitted = () => new FormData(document.querySelector('form')!).getAll('time');
const hidden = () => document.querySelector<HTMLInputElement>('[data-time-input]')!;

describe('TimePicker', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  describe('wheel', () => {
    it('is a spinbutton for each part, in a named group', async () => {
      render(<TimePicker defaultValue="14:30" />);
      expect(screen.getByRole('group', { name: 'Time' })).toBeInTheDocument();
      expect(hour()).toHaveAttribute('aria-valuenow', '14');
      expect(hour()).toHaveAttribute('aria-valuetext', '14');
      expect(hour()).toHaveAttribute('aria-valuemin', '0');
      expect(hour()).toHaveAttribute('aria-valuemax', '23');
      expect(minute()).toHaveAttribute('aria-valuetext', '30');
      await expectNoA11yViolations();
    });

    it('shows noon while nothing is picked, and says so', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<TimePicker onValueChange={onValueChange} />);
      expect(hour()).toHaveAttribute('aria-valuetext', '12, not selected');
      await user.tab();
      await user.keyboard('{ArrowUp}');
      expect(onValueChange).toHaveBeenLastCalledWith('13:00');
      expect(hour()).toHaveAttribute('aria-valuetext', '13');
    });

    it('steps with the arrows, the page keys, Home and End, and wraps', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<TimePicker defaultValue="23:55" onValueChange={onValueChange} />);
      await user.tab();
      expect(hour()).toHaveFocus();
      await user.keyboard('{ArrowUp}');
      expect(onValueChange).toHaveBeenLastCalledWith('00:55');
      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(onValueChange).toHaveBeenLastCalledWith('22:55');
      await user.keyboard('{PageDown}');
      expect(onValueChange).toHaveBeenLastCalledWith('16:55');
      await user.keyboard('{Home}');
      expect(onValueChange).toHaveBeenLastCalledWith('00:55');
      await user.keyboard('{End}');
      expect(onValueChange).toHaveBeenLastCalledWith('23:55');

      await user.tab();
      expect(minute()).toHaveFocus();
      await user.keyboard('{ArrowUp}');
      expect(onValueChange).toHaveBeenLastCalledWith('23:00');
      await user.keyboard('{PageUp}');
      expect(onValueChange).toHaveBeenLastCalledWith('23:15');
    });

    it('moves between the drums with Left and Right', async () => {
      const user = userEvent.setup();
      render(<TimePicker defaultValue="14:30" />);
      await user.tab();
      await user.keyboard('{ArrowRight}');
      expect(minute()).toHaveFocus();
      await user.keyboard('{ArrowLeft}');
      expect(hour()).toHaveFocus();
    });

    it('takes typed digits, and moves on when a part is full', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<TimePicker defaultValue="14:30" onValueChange={onValueChange} />);
      await user.tab();
      await user.keyboard('09');
      expect(onValueChange).toHaveBeenLastCalledWith('09:30');
      expect(minute()).toHaveFocus();
      // Off the step of 5: it gets a row of its own.
      await user.keyboard('42');
      expect(onValueChange).toHaveBeenLastCalledWith('09:42');
      expect(minute()).toHaveAttribute('aria-valuetext', '42');
      expect(minute().querySelector('[data-wheel-row="42"]')).not.toBeNull();
    });

    it('keeps every key press of a quick run', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<TimePicker defaultValue="00:00" onValueChange={onValueChange} />);
      await user.tab();
      await user.keyboard('{ArrowUp>7/}');
      expect(onValueChange).toHaveBeenLastCalledWith('07:00');
      expect(onValueChange).toHaveBeenCalledTimes(7);
    });

    it('steps over what cannot be picked, and clamps to the range', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(
        <TimePicker
          defaultValue="11:45"
          min="09:00"
          max="17:30"
          isTimeDisabled={(time) => time >= '12:00' && time < '13:00'}
          onValueChange={onValueChange}
        />,
      );
      await user.tab();
      await user.keyboard('{ArrowUp}');
      expect(onValueChange).toHaveBeenLastCalledWith('13:45');
      await user.keyboard('{End}');
      // 17:45 is past the last time, so the minute comes back.
      expect(onValueChange).toHaveBeenLastCalledWith('17:30');
      await user.keyboard('{Home}');
      expect(onValueChange).toHaveBeenLastCalledWith('09:30');
      onValueChange.mockClear();
      // The "1" of "10" is no allowed hour: it waits for the second digit.
      await user.keyboard('1');
      expect(onValueChange).not.toHaveBeenCalled();
      await user.keyboard('0');
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('10:30');
    });

    it('steps by a row for a press of the hidden buttons a screen reader has', async () => {
      const onValueChange = vi.fn();
      render(<TimePicker defaultValue="14:30" onValueChange={onValueChange} />);
      fireEvent.click(screen.getByRole('button', { name: 'Next hour' }));
      expect(onValueChange).toHaveBeenLastCalledWith('15:30');
      fireEvent.click(screen.getByRole('button', { name: 'Previous minute' }));
      expect(onValueChange).toHaveBeenLastCalledWith('15:25');
    });

    it('has a drum for AM and PM on a 12-hour clock', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(
        <TimePicker hourCycle="h12" locale="en-US" defaultValue="14:30" onValueChange={onValueChange} />,
      );
      expect(hour()).toHaveAttribute('aria-valuenow', '2');
      expect(hour()).toHaveAttribute('aria-valuemin', '1');
      expect(spin('AM or PM')).toHaveAttribute('aria-valuetext', 'PM');
      spin('AM or PM').focus();
      await user.keyboard('a');
      expect(onValueChange).toHaveBeenLastCalledWith('02:30');
      await user.keyboard('{ArrowUp}');
      expect(onValueChange).toHaveBeenLastCalledWith('14:30');
      hour().focus();
      await user.keyboard('12');
      expect(onValueChange).toHaveBeenLastCalledWith('12:30');
      await expectNoA11yViolations();
    });

    it('can be disabled and read-only', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      const { rerender } = render(
        <TimePicker defaultValue="14:30" disabled onValueChange={onValueChange} />,
      );
      expect(hour()).toHaveAttribute('aria-disabled', 'true');
      expect(hour()).toHaveAttribute('tabindex', '-1');
      rerender(<TimePicker defaultValue="14:30" readOnly onValueChange={onValueChange} />);
      expect(hour()).toHaveAttribute('aria-readonly', 'true');
      hour().focus();
      await user.keyboard('{ArrowUp}09');
      fireEvent.wheel(hour(), { deltaY: 100 });
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('is disabled by a <fieldset> around it', async () => {
      const { rerender } = render(
        <fieldset disabled>
          <TimePicker defaultValue="14:30" />
        </fieldset>,
      );
      expect(hour()).toHaveAttribute('aria-disabled', 'true');
      rerender(
        <fieldset>
          <TimePicker defaultValue="14:30" />
        </fieldset>,
      );
      await waitFor(() => expect(hour()).not.toHaveAttribute('aria-disabled'));
    });

    it('rolls by scrolling, and a single notch moves a row', async () => {
      const onValueChange = vi.fn();
      render(<TimePicker defaultValue="14:30" onValueChange={onValueChange} />);
      fireEvent.wheel(hour(), { deltaY: 100 });
      fireEvent.wheel(hour(), { deltaY: 100 });
      // Picked when the scroll is over.
      expect(onValueChange).not.toHaveBeenCalled();
      await waitFor(() => expect(onValueChange).toHaveBeenCalledExactlyOnceWith('16:30'));
      fireEvent.wheel(hour(), { deltaY: -4 });
      await waitFor(() => expect(onValueChange).toHaveBeenLastCalledWith('15:30'));
      // Sideways is the page's.
      expect(fireEvent.wheel(hour(), { deltaX: 100, deltaY: 1 })).toBe(true);
      expect(fireEvent.wheel(hour(), { deltaY: 100, ctrlKey: true })).toBe(true);
    });

    it('picks what a scroll was heading for when it leaves', async () => {
      const onValueChange = vi.fn();
      const { unmount } = render(<TimePicker defaultValue="14:30" onValueChange={onValueChange} />);
      fireEvent.wheel(hour(), { deltaY: 100 });
      unmount();
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('15:30');
    });
  });

  describe('typed', () => {
    it('keeps a digit on its way while another window has the focus', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<TimePicker mode="typed" defaultValue="14:30" onValueChange={onValueChange} />);
      await user.click(hour());
      await user.keyboard('1');
      fireEvent.blur(hour());
      expect(onValueChange).not.toHaveBeenCalled();
      await user.keyboard('2');
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('12:30');
    });

    it('does so in a shadow root too', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      const { getByRole } = renderInShadow(
        <TimePicker mode="typed" defaultValue="14:30" onValueChange={onValueChange} />,
      );
      const box = getByRole('spinbutton', { name: 'Hour' });
      await user.click(box);
      await user.keyboard('1');
      fireEvent.blur(box);
      expect(onValueChange).not.toHaveBeenCalled();
      act(() => box.blur());
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('01:30');
    });

    it('is two spinbuttons to type into, and shortcuts', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<TimePicker mode="typed" defaultValue="14:30" onValueChange={onValueChange} />);
      expect(hour()).toHaveValue('14');
      expect(hour()).toHaveAttribute('inputmode', 'numeric');
      const presets = screen.getByRole('group', { name: 'Suggested times' });
      await user.click(within(presets).getByRole('button', { name: '09:00' }));
      expect(onValueChange).toHaveBeenLastCalledWith('09:00');
      expect(hour()).toHaveValue('09');
      expect(within(presets).getByRole('button', { name: '09:00' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expectNoA11yViolations();
    });

    it('takes an hour and a minute, any minute, and moves on by itself', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<TimePicker mode="typed" onValueChange={onValueChange} />);
      expect(hour()).toHaveValue('--');
      expect(hour()).toHaveAttribute('aria-valuetext', 'not selected');
      await user.tab();
      await user.keyboard('1');
      expect(hour()).toHaveValue('1');
      expect(onValueChange).not.toHaveBeenCalled();
      await user.keyboard('6');
      expect(onValueChange).toHaveBeenLastCalledWith('16:00');
      expect(minute()).toHaveFocus();
      await user.keyboard('07');
      expect(onValueChange).toHaveBeenLastCalledWith('16:07');
    });

    it('takes a single digit when the box is left', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<TimePicker mode="typed" defaultValue="14:30" onValueChange={onValueChange} />);
      await user.tab();
      await user.keyboard('1');
      expect(onValueChange).not.toHaveBeenCalled();
      await user.tab();
      expect(onValueChange).toHaveBeenLastCalledWith('01:30');
    });

    it('steps with the arrows, to the grid from off it', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<TimePicker mode="typed" defaultValue="23:32" onValueChange={onValueChange} />);
      await user.tab();
      await user.keyboard('{ArrowUp}');
      expect(onValueChange).toHaveBeenLastCalledWith('00:32');
      await user.keyboard('{ArrowRight}');
      expect(minute()).toHaveFocus();
      await user.keyboard('{ArrowUp}');
      expect(onValueChange).toHaveBeenLastCalledWith('00:35');
      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(onValueChange).toHaveBeenLastCalledWith('00:25');
      await user.keyboard('{Home}');
      expect(onValueChange).toHaveBeenLastCalledWith('00:00');
      await user.keyboard('{ArrowDown}');
      expect(onValueChange).toHaveBeenLastCalledWith('00:55');
      await user.keyboard('{End}{PageDown}');
      expect(onValueChange).toHaveBeenLastCalledWith('00:40');
    });

    it('leaves the browser the keys it does not take', () => {
      const onValueChange = vi.fn();
      render(<TimePicker mode="typed" defaultValue="14:30" onValueChange={onValueChange} />);
      // `fireEvent` answers false for a key that was kept from the browser.
      const passed = (key: string) => fireEvent.keyDown(hour(), { key });
      for (const key of ['F1', 'F5', 'F11', 'F12', 'ContextMenu', 'Insert', 'Shift', 'Tab']) {
        expect(passed(key), key).toBe(true);
      }
      expect(onValueChange).not.toHaveBeenCalled();
      // A character would end up in the box.
      for (const key of ['x', '/', ' ', '5', 'ArrowUp', 'Home', 'Backspace']) {
        expect(passed(key), key).toBe(false);
      }
    });

    it('takes what a virtual keyboard leaves in the box', () => {
      const onValueChange = vi.fn();
      render(<TimePicker mode="typed" defaultValue="14:30" onValueChange={onValueChange} />);
      hour().focus();
      fireEvent.change(hour(), { target: { value: '0' } });
      fireEvent.change(hour(), { target: { value: '09' } });
      expect(onValueChange).toHaveBeenLastCalledWith('09:30');
      expect(minute()).toHaveFocus();
      fireEvent.change(minute(), { target: { value: '' } });
      expect(onValueChange).toHaveBeenLastCalledWith(null);
    });

    it('takes a pasted time, and Backspace empties it', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<TimePicker mode="typed" onValueChange={onValueChange} />);
      await user.tab();
      await user.paste('8:15');
      expect(onValueChange).toHaveBeenLastCalledWith('08:15');
      await user.keyboard('{Backspace}');
      expect(onValueChange).toHaveBeenLastCalledWith(null);
      expect(minute()).toHaveValue('--');
    });

    it('keeps to the range', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(
        <TimePicker
          mode="typed"
          min="09:00"
          max="17:00"
          defaultValue="10:30"
          onValueChange={onValueChange}
        />,
      );
      await user.tab();
      await user.keyboard('23');
      expect(onValueChange).toHaveBeenLastCalledWith('17:00');
      expect(screen.getByRole('button', { name: '18:00' })).toBeDisabled();
    });

    it('chooses AM or PM on a 12-hour clock', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(
        <TimePicker
          mode="typed"
          hourCycle="h12"
          locale="en-US"
          defaultValue="14:30"
          onValueChange={onValueChange}
        />,
      );
      expect(hour()).toHaveValue('2');
      expect(radio('PM')).toBeChecked();
      await user.click(radio('AM'));
      expect(onValueChange).toHaveBeenLastCalledWith('02:30');
      hour().focus();
      await user.keyboard('p');
      expect(onValueChange).toHaveBeenLastCalledWith('14:30');
      await expectNoA11yViolations();
    });
  });

  describe('slots', () => {
    const list = ['09:00', { value: '09:30', disabled: true }, '10:00', '10:30'];

    it('is a radio group of times', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<TimePicker mode="slots" slots={list} onValueChange={onValueChange} />);
      const group = screen.getByRole('radiogroup', { name: 'Available times' });
      expect(within(group).getAllByRole('radio')).toHaveLength(4);
      expect(radio('09:30')).toHaveAttribute('aria-disabled', 'true');
      await user.click(radio('09:30'));
      expect(onValueChange).not.toHaveBeenCalled();

      await user.click(radio('10:00'));
      expect(onValueChange).toHaveBeenLastCalledWith('10:00');
      expect(radio('10:00')).toBeChecked();
      await user.keyboard('{ArrowRight}');
      expect(onValueChange).toHaveBeenLastCalledWith('10:30');
      await user.keyboard('{Home}');
      expect(onValueChange).toHaveBeenLastCalledWith('09:00');
      await user.keyboard('{ArrowDown}');
      // Over the one that is taken.
      expect(onValueChange).toHaveBeenLastCalledWith('10:00');
      await user.keyboard('{End}');
      expect(onValueChange).toHaveBeenLastCalledWith('10:30');
      await expectNoA11yViolations();
    });

    it('is one stop of the Tab order', async () => {
      const user = userEvent.setup();
      render(
        <>
          <TimePicker mode="slots" slots={list} defaultValue="10:00" />
          <button type="button">After</button>
        </>,
      );
      await user.tab();
      expect(radio('10:00')).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    });

    it('mirrors Left and Right right to left', async () => {
      const user = userEvent.setup();
      render(
        <DirectionProvider direction="rtl">
          <TimePicker mode="slots" slots={list} defaultValue="10:00" />
        </DirectionProvider>,
      );
      await user.tab();
      await user.keyboard('{ArrowLeft}');
      expect(radio('10:30')).toHaveFocus();
    });

    it('offers every half hour of the range without a list, or every step', () => {
      const { rerender } = render(<TimePicker mode="slots" min="09:00" max="11:00" />);
      expect(screen.getAllByRole('radio').map((slot) => slot.textContent)).toEqual([
        '09:00',
        '09:30',
        '10:00',
        '10:30',
        '11:00',
      ]);
      rerender(<TimePicker mode="slots" />);
      expect(screen.getAllByRole('radio')).toHaveLength(48);
      rerender(<TimePicker mode="slots" minuteStep={1} />);
      expect(screen.getAllByRole('radio')).toHaveLength(1440);
    });

    it('takes slots of your own', () => {
      render(
        <TimePicker mode="slots" defaultValue="10:00">
          <TimeSlot value="10:00">Ten</TimeSlot>
          <TimeSlot value="11:00" />
        </TimePicker>,
      );
      expect(radio('Ten')).toBeChecked();
      expect(radio('11:00')).not.toBeChecked();
    });

    it('says that there are none', async () => {
      render(<TimePicker mode="slots" slots={[]} labels={{ noSlots: 'Fully booked' }} />);
      expect(screen.getByText('Fully booked')).toBeInTheDocument();
      expect(screen.queryByRole('radio')).toBeNull();
      await expectNoA11yViolations();
    });

    it('announces that the times ran out, not that there were none to begin with', async () => {
      const spoken = () => screen.queryAllByRole('status').map((region) => region.textContent);
      const { rerender } = render(<TimePicker mode="slots" slots={['09:00']} />);
      expect(spoken()).toEqual([]);
      rerender(<TimePicker mode="slots" slots={[]} />);
      await waitFor(() => expect(spoken()).toEqual(['No times available']), { timeout: 2000 });
    });

    it('keeps the focus when another list takes its place', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<TimePicker mode="slots" slots={['09:00', '10:00']} />);
      await user.tab();
      expect(radio('09:00')).toHaveFocus();
      rerender(<TimePicker mode="slots" slots={['15:00', '16:00']} />);
      await waitFor(() => expect(radio('15:00')).toHaveFocus());
      expect(screen.getAllByRole('radio')).toHaveLength(2);
    });
  });

  describe('value', () => {
    it('can be held by the caller, who may refuse a change', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<TimePicker value="14:30" onValueChange={onValueChange} />);
      await user.tab();
      await user.keyboard('{ArrowUp}');
      expect(onValueChange).toHaveBeenCalledWith('15:30');
      expect(hour()).toHaveAttribute('aria-valuetext', '14');
      expect(hidden()).toHaveValue('14:30');
    });

    it('follows the value of the caller', () => {
      const { rerender } = render(<TimePicker value="14:30" />);
      rerender(<TimePicker value="08:07" />);
      expect(hour()).toHaveAttribute('aria-valuetext', '08');
      expect(minute()).toHaveAttribute('aria-valuetext', '07');
      rerender(<TimePicker value={null} />);
      expect(hour()).toHaveAttribute('aria-valuetext', '12, not selected');
    });

    it('works in Strict Mode', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(
        <StrictMode>
          <TimePicker defaultValue="14:30" onValueChange={onValueChange} />
        </StrictMode>,
      );
      await user.tab();
      await user.keyboard('{ArrowUp}');
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('15:30');
      expect(hour()).toHaveAttribute('aria-valuetext', '15');
    });

    it('replaces the built-in words', () => {
      render(
        <TimePicker
          labels={{ time: 'Godzina', hour: 'Godziny', minute: 'Minuty' }}
          defaultValue="14:30"
        />,
      );
      expect(screen.getByRole('group', { name: 'Godzina' })).toBeInTheDocument();
      expect(spin('Godziny')).toBeInTheDocument();
      expect(spin('Minuty')).toBeInTheDocument();
    });
  });

  it('forwards to the panel', () => {
    const ref = createRef<HTMLDivElement>();
    const inputRef = createRef<HTMLInputElement>();
    const onKeyDown = vi.fn();
    render(
      <TimePicker
        ref={ref}
        inputRef={inputRef}
        className="bg-row"
        style={{ marginTop: 4 }}
        id="panel"
        data-kind="start"
        aria-label="Start"
        onKeyDown={onKeyDown}
        defaultValue="14:30"
      />,
    );
    const panel = screen.getByRole('group', { name: 'Start' });
    expect(ref.current).toBe(panel);
    expect(inputRef.current).toBe(hidden());
    expect(panel).toHaveClass('bg-row');
    expect(panel).not.toHaveClass('bg-surface-raised');
    expect(panel).toHaveStyle({ marginTop: '4px' });
    expect(panel).toHaveAttribute('id', 'panel');
    expect(panel).toHaveAttribute('data-kind', 'start');
    fireEvent.keyDown(hour(), { key: 'ArrowUp' });
    expect(onKeyDown).toHaveBeenCalled();
    expect(hour()).toHaveAttribute('aria-valuetext', '15');
  });

  describe('in a form', () => {
    it('submits "HH:mm" under its name and goes back on reset', async () => {
      const user = userEvent.setup();
      render(
        <form>
          <TimePicker name="time" defaultValue="14:30" />
          <button type="reset">Reset</button>
        </form>,
      );
      expect(submitted()).toEqual(['14:30']);
      hour().focus();
      await user.keyboard('{ArrowUp}');
      expect(submitted()).toEqual(['15:30']);
      await user.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(submitted()).toEqual(['14:30']));
      expect(hour()).toHaveAttribute('aria-valuetext', '14');
    });

    it('is left out while disabled', () => {
      render(
        <form>
          <TimePicker name="time" defaultValue="14:30" disabled />
        </form>,
      );
      expect(submitted()).toEqual([]);
    });

    it('is invalid without a required time, or with one out of range', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<TimePicker name="time" required />);
      expect(hidden().validity.valueMissing).toBe(true);
      // The browser sends the focus to what is missing.
      hidden().focus();
      expect(hour()).toHaveFocus();
      await user.keyboard('{ArrowUp}');
      expect(hidden().checkValidity()).toBe(true);

      rerender(<TimePicker key="range" name="time" defaultValue="08:00" min="09:00" />);
      expect(hidden().validationMessage).toBe('Choose 09:00 or later');
    });

    it('works with a Form, which shows what is missing', async () => {
      const user = userEvent.setup();
      const onFormSubmit = vi.fn();
      render(
        <Form onFormSubmit={onFormSubmit}>
          <TimePicker name="time" mode="slots" slots={['09:00', '10:00']} required />
          <button type="submit">Send</button>
        </Form>,
      );
      await user.click(screen.getByRole('button', { name: 'Send' }));
      expect(onFormSubmit).not.toHaveBeenCalled();
      expect(radio('09:00')).toHaveFocus();
      expect(document.querySelector('[data-field-error]')).not.toBeEmptyDOMElement();
      await user.click(radio('10:00'));
      await user.click(screen.getByRole('button', { name: 'Send' }));
      expect(onFormSubmit).toHaveBeenCalledWith({ time: '10:00' }, expect.anything());
    });

    it('takes the name and label of a Field', async () => {
      const user = userEvent.setup();
      const onFormSubmit = vi.fn();
      render(
        <Form onFormSubmit={onFormSubmit}>
          <Field label="Start" name="start">
            <TimePicker mode="slots" slots={['09:00', '10:00']} />
          </Field>
          <button type="submit">Send</button>
        </Form>,
      );
      await user.click(radio('10:00'));
      await user.click(screen.getByRole('button', { name: 'Send' }));
      expect(onFormSubmit).toHaveBeenCalledWith({ start: '10:00' }, expect.anything());
    });

    it('is named by its label and described by its error', async () => {
      render(<TimePicker label="Start" error="Pick a time" />);
      expect(screen.getByRole('group', { name: 'Start' })).toBeInTheDocument();
      expect(screen.getByText('Pick a time')).toBeInTheDocument();
      await expectNoA11yViolations();
    });
  });

  it('keeps a disabled slot from greying the helper text', () => {
    render(
      <TimePicker mode="slots" helper="Local time" slots={[{ value: '09:00', disabled: true }]} />,
    );
    expect(screen.getByRole('group', { name: 'Time' })).toHaveAttribute('data-field-addon');
  });

  it('can switch type', () => {
    function Switching() {
      const [type, setType] = useState<'wheel' | 'typed'>('wheel');
      return (
        <>
          <button type="button" onClick={() => setType('typed')}>
            Type
          </button>
          <TimePicker mode={type} defaultValue="14:30" />
        </>
      );
    }
    render(<Switching />);
    fireEvent.click(screen.getByRole('button', { name: 'Type' }));
    expect(hour()).toHaveValue('14');
  });
});

describe('TimePicker picked on its panel', () => {
  const pick = () => userEvent.click(screen.getByRole('radio', { name: '09:00' }));

  it('is judged again by a Field that validates on blur', async () => {
    render(
      <Field
        validationMode="onBlur"
        validate={(value) => (value === '09:00' ? 'Too early.' : null)}
      >
        <TimePicker mode="slots" slots={['09:00', '10:00']} />
      </Field>,
    );
    await pick();
    expect(await screen.findByText('Too early.')).toBeInTheDocument();
  });

  it('resets to the default it has by then', async () => {
    const view = (value: string) => (
      <form>
        <TimePicker mode="slots" slots={['09:00', '10:00']} name="time" defaultValue={value} />
      </form>
    );
    const { rerender } = render(view('09:00'));
    rerender(view('10:00'));
    const form = document.querySelector('form')!;
    act(() => form.reset());
    await waitFor(() => expect(new FormData(form).get('time')).toBe('10:00'));
  });
});

describe('time slots in a shadow root', () => {
  it('keep the focus when another list takes their place', async () => {
    const view = renderInShadow(<TimePicker mode="slots" slots={['09:00', '10:00']} />);
    view.getByRole('radio', { name: '09:00' }).focus();
    view.rerender(<TimePicker mode="slots" slots={['15:00', '16:00']} />);
    await waitFor(() =>
      expect(hasFocus(view.getByRole('radio', { name: '15:00' }))).toBe(true),
    );
  });
});
