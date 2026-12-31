import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { renderInShadow } from '../../../test/shadow';
import { AlertDialog, AlertDialogContent } from '../../overlays/alert-dialog';
import { Field, Form } from '../field';
import { Calendar } from './calendar';
import { DatePicker } from './date-picker';
import * as stories from './date-picker.stories';
import { DatePresets } from './date-presets';
import { DateRangePicker } from './date-range-picker';
import { isoDay, toDay } from './dates';
import { datePresets } from './presets';

// A British visitor, whatever the machine is set to. What a picker without a
// `locale` writes is in date-locale.test.tsx.
vi.mock('../../../lib/use-locale', () => ({
  useLocale: (locale?: string) => locale ?? 'en-GB',
}));

const today = new Date(2026, 11, 27);
const december = (day: number) => new Date(2026, 11, day);
const holiday = { start: december(14), end: december(18) };
const iso = (date: Date) => isoDay(toDay(date)!);

const cell = (name: RegExp | string) =>
  screen.getByRole('gridcell', { name: typeof name === 'string' ? new RegExp(name) : name });
const day = (value: number, month = 'December', year = 2026) =>
  cell(new RegExp(`\\b${value} ${month} ${year}`));
const focused = () => document.activeElement!.getAttribute('aria-label');
const field = () => screen.getByRole('combobox');
const popup = () => screen.queryByRole('dialog');
const gridName = () => screen.getByRole('grid').getAttribute('aria-labelledby')!;
const month = () => document.getElementById(gridName())!.textContent;

it('has accessible stories', () => expectStoriesAccessible(stories), 30_000);

describe('Calendar', () => {
  it('is a grid named by its month, with weeks from Monday', () => {
    render(<Calendar today={today} />);
    expect(screen.getByRole('grid', { name: 'December 2026' })).toBeInTheDocument();
    const columns = screen.getAllByRole('columnheader');
    expect(columns.map((column) => column.textContent)).toEqual([
      'Mo',
      'Tu',
      'We',
      'Th',
      'Fr',
      'Sa',
      'Su',
    ]);
    expect(columns[0]).toHaveAccessibleName('Monday');
    expect(screen.getAllByRole('row')).toHaveLength(6);
    expect(screen.getAllByRole('gridcell')[0]).toHaveAccessibleName('Monday, 30 November 2026');
    expect(day(27)).toHaveAttribute('aria-current', 'date');
  });

  it('starts the week where it is told', () => {
    render(<Calendar today={today} weekStartsOn={0} />);
    expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent('Su');
    expect(screen.getAllByRole('gridcell')[0]).toHaveAccessibleName('Sunday, 29 November 2026');
  });

  it('is one Tab stop: the date picked, else today', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Calendar today={today} />);
    expect(day(27)).toHaveAttribute('tabindex', '0');
    rerender(<Calendar today={today} value={december(3)} />);
    expect(day(3)).toHaveAttribute('tabindex', '0');
    expect(document.querySelectorAll('[role=gridcell][tabindex="0"]')).toHaveLength(1);
    await user.tab();
    await user.tab();
    await user.tab();
    expect(day(3)).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it('moves with the keys of the APG grid', async () => {
    const user = userEvent.setup();
    render(<Calendar today={today} defaultValue={december(16)} />);
    day(16).focus();
    const steps: [string, string][] = [
      ['{ArrowRight}', 'Thursday, 17 December 2026'],
      ['{ArrowLeft}', 'Wednesday, 16 December 2026'],
      ['{ArrowDown}', 'Wednesday, 23 December 2026'],
      ['{ArrowUp}', 'Wednesday, 16 December 2026'],
      ['{Home}', 'Monday, 14 December 2026'],
      ['{End}', 'Sunday, 20 December 2026'],
      ['{PageDown}', 'Wednesday, 20 January 2027'],
      ['{PageUp}', 'Sunday, 20 December 2026'],
      ['{Shift>}{PageDown}{/Shift}', 'Monday, 20 December 2027'],
      ['{Shift>}{PageUp}{/Shift}', 'Sunday, 20 December 2026'],
    ];
    for (const [key, expected] of steps) {
      await user.keyboard(key);
      expect(focused(), key).toBe(expected);
    }
  });

  it('keeps the day of the month, or its last one, from month to month', async () => {
    const user = userEvent.setup();
    render(<Calendar today={today} defaultValue={new Date(2027, 0, 31)} />);
    day(31, 'January', 2027).focus();
    await user.keyboard('{PageDown}');
    expect(focused()).toBe('Sunday, 28 February 2027');
    expect(month()).toBe('February 2027');
    await user.keyboard('{ArrowRight}');
    expect(focused()).toBe('Monday, 1 March 2027');
  });

  it('goes through the months with its buttons, which keep the focus', async () => {
    const user = userEvent.setup();
    const onMonthChange = vi.fn();
    render(<Calendar today={today} onMonthChange={onMonthChange} />);
    const next = screen.getByRole('button', { name: 'Next month' });
    await user.click(next);
    await user.click(next);
    expect(month()).toBe('February 2027');
    expect(next).toHaveFocus();
    expect(iso(onMonthChange.mock.lastCall![0])).toBe('2027-02-01');
    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(month()).toBe('January 2027');
    // The grid of the month shown alone.
    expect(screen.getAllByRole('rowgroup')).toHaveLength(1);
  });

  it('picks with a click, Enter or Space, once for a held key', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Calendar today={today} onValueChange={onValueChange} />);
    await user.click(day(8));
    expect(day(8)).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowRight}{Enter}');
    await user.keyboard('{ArrowRight}[Space]');
    expect(onValueChange.mock.calls.map(([date]) => iso(date))).toEqual([
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
    ]);
    fireEvent.keyDown(day(10), { key: 'Enter', repeat: true });
    expect(onValueChange).toHaveBeenCalledTimes(3);
  });

  it('keeps a controlled value and month that the parent does not change', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Calendar
        today={today}
        value={december(3)}
        month={december(1)}
        onValueChange={onValueChange}
      />,
    );
    await user.click(day(8));
    expect(onValueChange).toHaveBeenCalled();
    expect(day(3)).toHaveAttribute('aria-selected', 'true');
    expect(day(8)).not.toHaveAttribute('aria-selected');
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    await user.keyboard('{PageDown}');
    expect(month()).toBe('December 2026');
  });

  it('goes to a value that changes to another month', () => {
    const { rerender } = render(<Calendar today={today} value={december(3)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    rerender(<Calendar today={today} value={new Date(2027, 2, 3)} />);
    expect(month()).toBe('March 2027');
  });

  it('refuses days out of reach and keeps the keys inside min and max', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Calendar
        today={today}
        min={december(7)}
        max={new Date(2027, 0, 10)}
        isDateDisabled={(date) => date.getDate() === 9}
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByRole('button', { name: 'Previous month' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    for (const out of [day(6), day(9)]) {
      expect(out).toHaveAttribute('aria-disabled', 'true');
      await user.click(out);
    }
    expect(onValueChange).not.toHaveBeenCalled();
    day(8).focus();
    await user.keyboard('{ArrowUp}');
    expect(focused()).toContain('7 December 2026');
    await user.keyboard('{Shift>}{PageDown}{/Shift}');
    expect(focused()).toContain('10 January 2027');
    expect(screen.getByRole('button', { name: 'Next month' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('opens on a month within min and max', () => {
    render(<Calendar today={today} min={new Date(2027, 4, 1)} />);
    expect(month()).toBe('May 2027');
  });

  it('picks nothing while disabled or read only', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(<Calendar today={today} disabled onValueChange={onValueChange} />);
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
    expect(day(8)).toHaveAttribute('aria-disabled', 'true');
    expect(document.querySelectorAll('[role=gridcell][tabindex="0"]')).toHaveLength(0);
    await user.click(day(8));
    rerender(<Calendar today={today} readOnly onValueChange={onValueChange} />);
    await user.click(day(8));
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(month()).toBe('January 2027');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('is disabled by a fieldset around it, as long as that lasts', async () => {
    const onValueChange = vi.fn();
    const example = (disabled: boolean) => (
      <fieldset disabled={disabled}>
        <Calendar today={today} onValueChange={onValueChange} />
      </fieldset>
    );
    const { rerender } = render(example(true));
    expect(day(8)).toHaveAttribute('aria-disabled', 'true');
    // Not user-event, which sends no events to anything in a disabled fieldset.
    fireEvent.click(day(8));
    expect(onValueChange).not.toHaveBeenCalled();
    rerender(example(false));
    await waitFor(() => expect(day(8)).not.toHaveAttribute('aria-disabled'));
    fireEvent.click(day(8));
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it('takes the words and the locale it is given', () => {
    render(
      <Calendar
        today={today}
        locale="pl"
        labels={{ previousMonth: 'Poprzedni miesiąc', nextMonth: 'Następny miesiąc' }}
      />,
    );
    expect(screen.getByRole('grid', { name: 'grudzień 2026' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Następny miesiąc' })).toBeInTheDocument();
    expect(cell('czwartek, 31 grudnia 2026')).toBeInTheDocument();
  });

  it('passes ref, className, attributes and handlers to its panel', () => {
    const ref = createRef<HTMLDivElement>();
    const onKeyDown = vi.fn();
    render(
      <Calendar
        ref={ref}
        className="mine"
        data-testid="panel"
        id="panel"
        onKeyDown={onKeyDown}
        today={today}
      />,
    );
    expect(ref.current).toBe(screen.getByTestId('panel'));
    expect(ref.current).toHaveClass('mine');
    expect(ref.current).toHaveAttribute('id', 'panel');
    fireEvent.keyDown(day(1), { key: 'ArrowRight' });
    expect(onKeyDown).toHaveBeenCalled();
  });
});

describe('Calendar with a range', () => {
  const selected = () =>
    screen
      .getAllByRole('gridcell')
      .filter((item) => item.getAttribute('aria-selected') === 'true')
      .map((item) => item.textContent);

  it('takes a first day and a last one, in either order', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Calendar mode="range" today={today} onValueChange={onValueChange} />);
    expect(screen.getByRole('grid')).toHaveAttribute('aria-multiselectable', 'true');
    await user.click(day(18));
    expect(onValueChange.mock.lastCall![0].end).toBeNull();
    await user.click(day(14));
    const { start, end } = onValueChange.mock.lastCall![0];
    expect([iso(start), iso(end)]).toEqual(['2026-12-14', '2026-12-18']);
    expect(selected()).toEqual(['14', '15', '16', '17', '18']);
    expect(day(14)).toHaveAccessibleName('Monday, 14 December 2026, start of range');
    expect(day(18)).toHaveAccessibleName('Friday, 18 December 2026, end of range');
    // A third pick starts another range.
    await user.click(day(2));
    expect(selected()).toEqual(['2']);
  });

  it('shows where the range would end, by pointer and by key', async () => {
    const user = userEvent.setup();
    render(<Calendar mode="range" today={today} />);
    const preview = () => document.querySelector('[data-preview]')?.textContent;
    const bands = () => document.querySelectorAll('[data-range-band]:not([data-empty])').length;
    await user.click(day(14));
    await user.hover(day(24));
    expect(preview()).toBe('24');
    expect(bands()).toBe(2);
    // Before the first day too.
    await user.hover(day(2));
    expect(preview()).toBe('2');
    await user.unhover(day(2));
    day(14).focus();
    await user.keyboard('{ArrowDown}');
    expect(preview()).toBe('21');
    expect(selected()).toEqual(['14']);
  });

  it('keeps the band to the days of its own month', () => {
    render(
      <Calendar
        mode="range"
        today={today}
        value={{ start: december(30), end: new Date(2027, 0, 2) }}
      />,
    );
    expect(selected()).toEqual(['30', '31']);
    // 1 and 2 January are in the grid of December, unmarked.
    expect(day(1, 'January', 2027)).not.toHaveAttribute('data-range-middle');
  });

  it('drops a first day on Escape, and lets the next Escape pass', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onEscape = vi.fn();
    render(
      <div onKeyDown={(event) => event.key === 'Escape' && onEscape()}>
        <Calendar mode="range" today={today} onValueChange={onValueChange} />
      </div>,
    );
    await user.click(day(14));
    await user.keyboard('{Escape}');
    expect(selected()).toEqual([]);
    // Nothing, not a range of the first of January 1970.
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole('grid', { name: 'December 2026' })).toBeInTheDocument();
    expect(onEscape).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onEscape).toHaveBeenCalledOnce();
  });

  it('says nothing on Escape with a footer, where only Apply does', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onEscape = vi.fn();
    render(
      <div onKeyDown={(event) => event.key === 'Escape' && onEscape()}>
        <Calendar
          mode="range"
          confirm
          today={today}
          value={{ start: december(14), end: null }}
          onValueChange={onValueChange}
        />
      </div>,
    );
    day(14).focus();
    await user.keyboard('{Escape}');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(selected()).toEqual(['14']);
    expect(onEscape).toHaveBeenCalledOnce();
  });

  it('changes nothing before Apply with a footer', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onCancel = vi.fn();
    render(
      <Calendar
        mode="range"
        confirm
        today={today}
        defaultValue={holiday}
        onValueChange={onValueChange}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByText('5 days')).toBeInTheDocument();
    const apply = screen.getByRole('button', { name: 'Apply' });
    await user.click(day(2));
    expect(screen.getByText('Select an end date')).toBeInTheDocument();
    expect(apply).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
    expect(selected()).toEqual(['14', '15', '16', '17', '18']);
    await user.click(day(2));
    await user.click(day(2));
    expect(screen.getByText('1 day')).toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(apply);
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(iso(onValueChange.mock.lastCall![0].end)).toBe('2026-12-02');
  });
});

describe('a range around days that cannot be picked', () => {
  const weekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;
  const across = '17 December 2026 – 22 December 2026';
  const reason = 'The range includes a date that is not available';
  const band = (name: number) =>
    day(name).closest('[role=row]')!.querySelector('[data-range-band]:not([data-empty])');

  it('starts anew at a day beyond one of them, to either side', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Calendar
        mode="range"
        today={today}
        isDateDisabled={weekend}
        onValueChange={onValueChange}
      />,
    );
    await user.click(day(17));
    // No band is offered to a day that could not end the range.
    await user.hover(day(18));
    expect(band(18)).not.toBeNull();
    await user.hover(day(22));
    expect(band(17)).toBeNull();
    expect(day(22)).not.toHaveAttribute('data-preview');

    await user.click(day(22));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: december(22), end: null });
    expect(day(17)).toHaveAttribute('aria-selected', 'false');
    await user.click(day(17));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: december(17), end: null });
    await user.click(day(14));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: december(14), end: december(17) });
  });

  it('runs over them where that is allowed', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Calendar
        mode="range"
        today={today}
        isDateDisabled={weekend}
        allowUnavailableInRange
        onValueChange={onValueChange}
      />,
    );
    await user.click(day(17));
    await user.click(day(22));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: december(17), end: december(22) });
  });

  it('is not applied from a value that already runs over one', () => {
    render(
      <Calendar
        mode="range"
        confirm
        today={today}
        isDateDisabled={weekend}
        defaultValue={{ start: december(17), end: december(22) }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Apply' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('is an error when typed into a DateRangePicker', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateRangePicker
        aria-label="Stay"
        today={today}
        isDateDisabled={weekend}
        onValueChange={onValueChange}
      />,
    );
    await user.type(field(), across);
    await user.tab();
    expect(screen.getByText(reason)).toBeInTheDocument();
    expect(field()).toHaveAttribute('aria-invalid', 'true');
    expect((field() as HTMLInputElement).validationMessage).toBe(reason);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('can be typed where that is allowed', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateRangePicker
        aria-label="Stay"
        today={today}
        isDateDisabled={weekend}
        allowUnavailableInRange
        onValueChange={onValueChange}
      />,
    );
    await user.type(field(), across);
    await user.tab();
    expect(onValueChange).toHaveBeenLastCalledWith({ start: december(17), end: december(22) });
    expect((field() as HTMLInputElement).validationMessage).toBe('');
  });

  it('is a fault of a value it was given, and of no preset offered', async () => {
    const user = userEvent.setup();
    render(
      <DateRangePicker
        aria-label="Stay"
        today={today}
        presets={datePresets}
        isDateDisabled={(date) => date.getDate() === 24}
        defaultValue={{ start: december(23), end: december(25) }}
      />,
    );
    expect((field() as HTMLInputElement).validationMessage).toBe(reason);
    await user.click(screen.getByRole('button', { name: /^Change dates/ }));
    const presets = await screen.findByRole('radiogroup', { name: 'Date presets' });
    // The last 7 days have the 24th in them, today does not.
    expect(within(presets).queryByRole('radio', { name: 'Last 7 days' })).toBeNull();
    expect(within(presets).getByRole('radio', { name: 'Today' })).toBeInTheDocument();
  });
});

describe('Calendar in a form', () => {
  it('submits and resets its value', async () => {
    const user = userEvent.setup();
    render(
      <form data-testid="form">
        <Calendar name="day" today={today} defaultValue={december(3)} />
        <Calendar mode="range" name="stay" today={today} />
        <button type="reset">Reset</button>
      </form>,
    );
    const data = () => [...new FormData(screen.getByTestId<HTMLFormElement>('form')).entries()];
    expect(data()).toEqual([
      ['day', '2026-12-03'],
      ['stay', ''],
    ]);
    const [first, second] = screen.getAllByRole('grid');
    await user.click(within(first!).getByRole('gridcell', { name: /\b8 December/ }));
    await user.click(within(second!).getByRole('gridcell', { name: /\b9 December/ }));
    await user.click(within(second!).getByRole('gridcell', { name: /\b11 December/ }));
    expect(data()).toEqual([
      ['day', '2026-12-08'],
      ['stay', '2026-12-09'],
      ['stay', '2026-12-11'],
    ]);
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() =>
      expect(data()).toEqual([
        ['day', '2026-12-03'],
        ['stay', ''],
      ]),
    );
  });
});

describe('time zones and daylight saving', () => {
  // By name: a deleted TZ would leave the process in the last zone.
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  afterEach(() => {
    process.env.TZ = zone;
  });

  // Clocks skip midnight in Santiago, Havana and Beirut; Kiritimati and Niue are
  // 25 hours apart.
  it.each([
    ['America/Santiago', 2026, 8, 6],
    ['America/Havana', 2026, 2, 8],
    ['Asia/Beirut', 2026, 2, 29],
    ['Europe/Warsaw', 2026, 2, 29],
    ['Europe/Warsaw', 2026, 9, 25],
    ['Pacific/Kiritimati', 2026, 0, 1],
    ['Pacific/Niue', 2026, 11, 31],
    ['UTC', 2026, 11, 31],
  ])('keeps the day in %s, %i-%i-%i', async (name, year, at, date) => {
    process.env.TZ = name;
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const value = new Date(year, at, date);
    const { unmount } = render(
      <form data-testid="form">
        <Calendar name="day" value={value} today={value} onValueChange={onValueChange} />
      </form>,
    );
    const picked = screen
      .getAllByRole('gridcell')
      .find((item) => item.getAttribute('aria-selected'))!;
    expect(picked).toHaveTextContent(String(date));
    const numbers = screen
      .getAllByRole('gridcell')
      .filter((item) => !item.hasAttribute('data-outside'))
      .map((item) => Number(item.textContent));
    expect(numbers).toEqual(Array.from(numbers, (_, index) => index + 1));
    expect(numbers).toHaveLength(new Date(year, at + 1, 0).getDate());
    const pad = (part: number) => String(part).padStart(2, '0');
    expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).get('day')).toBe(
      `${year}-${pad(at + 1)}-${pad(date)}`,
    );
    await user.click(picked);
    const result: Date = onValueChange.mock.lastCall![0];
    expect([result.getFullYear(), result.getMonth(), result.getDate()]).toEqual([year, at, date]);
    unmount();
  });

  it('takes a late evening for the same day', () => {
    process.env.TZ = 'America/Los_Angeles';
    render(<Calendar today={today} value={new Date(2026, 11, 31, 23, 59, 59)} />);
    expect(day(31)).toHaveAttribute('aria-selected', 'true');
  });
});

describe('DatePicker', () => {
  it('is a combobox whose icon names the calendar', () => {
    const { rerender } = render(<DatePicker label="Due date" today={today} />);
    expect(field()).toHaveAccessibleName('Due date');
    expect(field()).toHaveAttribute('aria-haspopup', 'dialog');
    expect(field()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Choose date' })).toHaveAttribute('tabindex', '-1');
    rerender(<DatePicker label="Due date" today={today} value={december(31)} />);
    expect(field()).toHaveValue('31 December 2026');
    expect(
      screen.getByRole('button', { name: 'Change date, 31 December 2026' }),
    ).toBeInTheDocument();
  });

  it('opens on a press on the field, which keeps the focus', async () => {
    const user = userEvent.setup();
    render(<DatePicker label="Due date" today={today} />);
    await user.click(field());
    const dialog = await screen.findByRole('dialog', { name: 'Choose date' });
    expect(field()).toHaveFocus();
    expect(field()).toHaveAttribute('aria-expanded', 'true');
    expect(field()).toHaveAttribute('aria-controls', dialog.id);
    await user.click(field());
    expect(popup()).toBeInTheDocument();
  });

  it('does not open on a press on its label', async () => {
    const user = userEvent.setup();
    render(<DatePicker label="Due date" today={today} />);
    await user.click(screen.getByText('Due date'));
    expect(popup()).not.toBeInTheDocument();
  });

  it('does not open on an arrow that belongs to an input method', () => {
    render(<DatePicker label="Due date" today={today} />);
    fireEvent.keyDown(field(), { key: 'ArrowDown', isComposing: true });
    // As Safari tells it.
    fireEvent.keyDown(field(), { key: 'ArrowDown', keyCode: 229 });
    expect(popup()).not.toBeInTheDocument();
  });

  it('opens with Arrow Down into the calendar, and Escape comes back', async () => {
    const user = userEvent.setup();
    render(<DatePicker label="Due date" today={today} defaultValue={december(16)} />);
    await user.tab();
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(day(16)).toHaveFocus());
    await user.keyboard('{Escape}');
    await waitFor(() => expect(popup()).not.toBeInTheDocument());
    expect(field()).toHaveFocus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await waitFor(() => expect(day(16)).toHaveFocus());
  });

  it('picks a date, closes and gives focus back', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <DatePicker
        label="Due date"
        today={today}
        onValueChange={onValueChange}
        onOpenChange={onOpenChange}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Choose date' }));
    await waitFor(() => expect(day(27)).toHaveFocus());
    await user.keyboard('{ArrowLeft}{Enter}');
    await waitFor(() => expect(popup()).not.toBeInTheDocument());
    expect(field()).toHaveValue('26 December 2026');
    expect(field()).toHaveFocus();
    expect(iso(onValueChange.mock.lastCall![0])).toBe('2026-12-26');
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it('closes when Tab leaves the field', async () => {
    const user = userEvent.setup();
    render(
      <>
        <DatePicker label="Due date" today={today} />
        <button type="button">After</button>
      </>,
    );
    await user.click(field());
    await screen.findByRole('dialog');
    await user.tab();
    await waitFor(() => expect(popup()).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('stays as open as the parent says', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <DatePicker label="Due date" today={today} open={false} onOpenChange={onOpenChange} />,
    );
    await user.click(field());
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(popup()).not.toBeInTheDocument();
    rerender(<DatePicker label="Due date" today={today} open onOpenChange={onOpenChange} />);
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(popup()).toBeInTheDocument();
  });

  it('takes what is typed when the field is left or on Enter', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="Due date" today={today} onValueChange={onValueChange} />);
    await user.tab();
    await user.keyboard('3/4/2027');
    expect(onValueChange).not.toHaveBeenCalled();
    await user.tab();
    expect(field()).toHaveValue('3 April 2027');
    expect(iso(onValueChange.mock.lastCall![0])).toBe('2027-04-03');
    await user.clear(field());
    await user.keyboard('5 May{Enter}');
    expect(field()).toHaveValue('5 May 2026');
    await user.clear(field());
    await user.tab();
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it('waits for the focus to leave in a shadow root too', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { getByRole } = renderInShadow(
      <DatePicker label="Due date" today={today} onValueChange={onValueChange} />,
    );
    const input = getByRole('combobox');
    await user.type(input, '3 December');
    fireEvent.blur(input);
    expect(onValueChange).not.toHaveBeenCalled();
    act(() => input.blur());
    expect(iso(onValueChange.mock.lastCall![0])).toBe('2026-12-03');
  });

  it('gives the focus back after a day, with its calendar in a shadow root', async () => {
    const user = userEvent.setup();
    const host = document.body.appendChild(document.createElement('div'));
    const root = host.attachShadow({ mode: 'open' });
    const inside = root.appendChild(document.createElement('div'));
    const popups = root.appendChild(document.createElement('div'));
    const view = render(
      <DatePicker label="Due date" today={today} defaultValue={today} container={popups} />,
      { container: inside },
    );
    const open = within(inside).getByRole('button', { name: /^Change date/ });
    open.focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(root.activeElement?.closest('[role="grid"]')).not.toBeNull());
    await user.keyboard('{Enter}');
    await waitFor(() => expect(popups.querySelector('[role="dialog"]')).toBeNull());
    expect(root.activeElement).toBe(within(inside).getByRole('combobox'));
    view.unmount();
    host.remove();
  });

  it('finishes what is typed only where the focus really leaves', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker label="Due date" today={today} onValueChange={onValueChange} />);
    await user.type(field(), '3 De');
    // Another window: the blur comes, and the input keeps the focus.
    fireEvent.blur(field());
    expect(onValueChange).not.toHaveBeenCalled();
    expect(field()).not.toHaveAttribute('aria-invalid', 'true');
    await user.type(field(), 'c 2026');
    await user.tab();
    expect(iso(onValueChange.mock.lastCall![0])).toBe('2026-12-03');
  });

  it('shows the month of a date as it is typed', async () => {
    const user = userEvent.setup();
    render(<DatePicker label="Due date" today={today} />);
    await user.click(field());
    await screen.findByRole('dialog');
    await user.keyboard('3/4/20');
    expect(month()).toBe('December 2026');
    await user.keyboard('27');
    expect(month()).toBe('April 2027');
    expect(day(3, 'April', 2027)).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{Enter}');
    await waitFor(() => expect(popup()).not.toBeInTheDocument());
    expect(field()).toHaveValue('3 April 2027');
  });

  it('keeps text that is no date and says what is wrong', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DatePicker
        label="Due date"
        today={today}
        defaultValue={december(3)}
        min={december(1)}
        onValueChange={onValueChange}
      />,
    );
    await user.clear(field());
    await user.type(field(), 'soon');
    // Not while it is still being typed.
    expect(screen.queryByText('Enter a valid date')).not.toBeInTheDocument();
    expect((field() as HTMLInputElement).validationMessage).toBe('Enter a valid date');
    await user.tab();
    expect(field()).toHaveValue('soon');
    expect(screen.getByText('Enter a valid date')).toBeInTheDocument();
    expect(field()).toHaveAttribute('aria-invalid', 'true');
    expect(field()).toHaveAccessibleDescription('Enter a valid date');
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    await expectNoA11yViolations();

    await user.clear(field());
    await user.type(field(), '3/11/2026');
    await user.tab();
    expect(screen.getByText('This date is not available')).toBeInTheDocument();

    await user.clear(field());
    await user.type(field(), '4/12/2026');
    await user.tab();
    expect(field()).not.toHaveAttribute('aria-invalid', 'true');
    expect((field() as HTMLInputElement).validity.valid).toBe(true);
  });

  it('goes back to a value that the parent does not change', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DatePicker
        label="Due date"
        today={today}
        value={december(3)}
        onValueChange={onValueChange}
      />,
    );
    for (const text of ['5 May 2027', 'soon', '']) {
      await user.clear(field());
      if (text) await user.type(field(), text);
      await user.tab();
      expect(field()).toHaveValue('3 December 2026');
    }
    await user.click(field());
    await user.click(day(8));
    expect(field()).toHaveValue('3 December 2026');
    expect(onValueChange).toHaveBeenCalled();
  });

  it('writes and reads in its locale', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DatePicker
        label="Due date"
        today={today}
        locale="en-US"
        formatOptions={{ day: '2-digit', month: '2-digit', year: 'numeric' }}
        onValueChange={onValueChange}
      />,
    );
    await user.type(field(), '3/4/2027');
    await user.tab();
    expect(field()).toHaveValue('03/04/2027');
    expect(iso(onValueChange.mock.lastCall![0])).toBe('2027-03-04');
  });

  it('submits the date as ISO, resets, and is validated by the browser', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <form
        data-testid="form"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit([...new FormData(event.currentTarget).entries()]);
        }}
      >
        <DatePicker label="Due date" name="due" required today={today} />
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByTestId<HTMLFormElement>('form');
    expect(field()).toBeRequired();
    expect(form.checkValidity()).toBe(false);
    await user.type(field(), 'soon');
    expect(form.checkValidity()).toBe(false);
    await user.clear(field());
    // Enter submits what was just typed.
    await user.type(field(), '5/5/2027{Enter}');
    await user.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenLastCalledWith([['due', '2027-05-05']]);
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(field()).toHaveValue(''));
    expect(new FormData(form).get('due')).toBe('');
  });

  it('takes its name, label and message from a Field, and its error from a Form', async () => {
    render(
      <Form errors={{ born: 'Too early.' }}>
        <Field label="Born" name="born" description="As in your passport.">
          <DatePicker today={today} defaultValue={december(3)} />
        </Field>
        <input type="submit" />
      </Form>,
    );
    expect(field()).toHaveAccessibleName('Born');
    expect(field()).not.toHaveAttribute('name');
    expect(document.querySelector('input[type=hidden][name=born]')).toHaveValue('2026-12-03');
    expect(screen.getByText('Too early.')).toBeInTheDocument();
  });

  it('opens nothing while disabled, by its own prop or a Field, or read only', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<DatePicker label="Due date" today={today} disabled />);
    expect(field()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Choose date' })).toBeDisabled();
    rerender(
      <Field label="Due date" disabled>
        <DatePicker today={today} />
      </Field>,
    );
    expect(screen.getByRole('button', { name: 'Choose date' })).toBeDisabled();
    rerender(<DatePicker label="Due date" today={today} readOnly defaultOpen />);
    await user.click(field());
    await user.keyboard('{ArrowDown}');
    expect(popup()).not.toBeInTheDocument();
  });

  it.each([DatePicker, DateRangePicker])('opens nothing in a disabled fieldset', async (Picker) => {
    const example = (disabled: boolean) => (
      <fieldset disabled={disabled}>
        <Picker label="Due date" today={today} />
      </fieldset>
    );
    const { rerender } = render(example(true));
    // The padding of the field, which the browser does not disable.
    const press = () => {
      const box = field().closest('[data-field-control]')!;
      fireEvent.pointerDown(box, { button: 0 });
      fireEvent.click(box);
    };
    press();
    expect(popup()).not.toBeInTheDocument();
    rerender(example(false));
    await waitFor(() => expect(screen.getByRole('button')).toBeEnabled());
    press();
    expect(popup()).toBeInTheDocument();
  });

  it('shows the loading line and keeps working', async () => {
    const user = userEvent.setup();
    render(<DatePicker label="Due date" today={today} loading />);
    expect(field()).toHaveAttribute('aria-busy', 'true');
    expect(document.querySelector('[data-field-loading]')).toBeInTheDocument();
    await user.click(field());
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('passes ref, className, attributes and handlers on', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLInputElement>();
    const handlers = {
      onFocus: vi.fn(),
      onBlur: vi.fn(),
      // A handler of the caller's that takes a key keeps it from the calendar.
      onKeyDown: vi.fn((event: React.KeyboardEvent) => {
        if (event.key === 'ArrowDown') event.preventDefault();
      }),
      onClick: vi.fn(),
    };
    const { container } = render(
      <DatePicker
        aria-label="Due"
        ref={ref}
        className="mine"
        id="due"
        data-testid="due"
        {...handlers}
        today={today}
      />,
    );
    expect(ref.current).toBe(field());
    expect(field()).toBe(screen.getByTestId('due'));
    expect(field()).toHaveAttribute('id', 'due');
    expect(container.firstChild).toHaveClass('mine');
    await user.click(field());
    await user.keyboard('{Escape}{ArrowDown}');
    await waitFor(() => expect(popup()).not.toBeInTheDocument());
    await user.tab();
    for (const handler of Object.values(handlers)) expect(handler).toHaveBeenCalled();
  });

  it('is accessible while open', async () => {
    render(<DatePicker label="Due date" today={today} defaultOpen />);
    await screen.findByRole('dialog');
    await expectNoA11yViolations();
  });
});

describe('DateRangePicker', () => {
  const trigger = () => screen.getByRole('button', { name: /^(Choose|Change) dates/ });

  it('takes a range on Apply', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateRangePicker label="Holiday" today={today} onValueChange={onValueChange} />);
    expect(trigger()).toHaveAccessibleName('Choose dates');
    await user.click(trigger());
    await screen.findByRole('dialog', { name: 'Choose dates' });
    await user.click(day(14));
    await user.click(day(18));
    expect(screen.getByText('5 days')).toBeInTheDocument();
    expect(field()).toHaveValue('');
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(popup()).not.toBeInTheDocument());
    expect(field()).toHaveDisplayValue(/^14\s–\s18 December 2026$/);
    expect(field()).toHaveFocus();
    const { start, end } = onValueChange.mock.lastCall![0];
    expect([iso(start), iso(end)]).toEqual(['2026-12-14', '2026-12-18']);
  });

  it('forgets what was picked on Cancel, Escape and a press outside', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <>
        <DateRangePicker
          label="Holiday"
          today={today}
          defaultValue={holiday}
          onValueChange={onValueChange}
        />
        <p>Outside</p>
      </>,
    );
    for (const leave of [
      () => user.click(screen.getByRole('button', { name: 'Cancel' })),
      () => user.keyboard('{Escape}'),
      () => user.click(screen.getByText('Outside')),
    ]) {
      await user.click(trigger());
      await screen.findByRole('dialog');
      expect(screen.getByText('5 days')).toBeInTheDocument();
      await user.click(day(2));
      await user.click(day(3));
      await leave();
      await waitFor(() => expect(popup()).not.toBeInTheDocument());
      expect(field()).toHaveDisplayValue(/^14\s–\s18 December 2026$/);
    }
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('takes a typed range and submits both ends', async () => {
    const user = userEvent.setup();
    render(
      <form data-testid="form">
        <DateRangePicker label="Holiday" name="stay" today={today} />
      </form>,
    );
    const data = () => new FormData(screen.getByTestId<HTMLFormElement>('form')).getAll('stay');
    expect(data()).toEqual(['']);
    await user.type(field(), '28/12 - 3/1/2027');
    await user.tab();
    expect(field()).toHaveDisplayValue(/^28 December 2026\s–\s3 January 2027$/);
    expect(data()).toEqual(['2026-12-28', '2027-01-03']);
    await user.clear(field());
    await user.type(field(), 'next week');
    await user.tab();
    expect(screen.getByText('Enter a valid date range')).toBeInTheDocument();
    expect(data()).toEqual(['']);
  });

  it('picks a preset, marks it and takes it on Apply', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateRangePicker
        label="Period"
        today={today}
        presets={datePresets}
        onValueChange={onValueChange}
      />,
    );
    await user.click(trigger());
    const list = await screen.findByRole('radiogroup', { name: 'Date presets' });
    const radio = (name: string) => within(list).getByRole('radio', { name });
    await user.click(radio('Last 30 days'));
    expect(radio('Last 30 days')).toBeChecked();
    expect(screen.getByText('30 days')).toBeInTheDocument();
    expect(month()).toBe('December 2026');
    // A range of one's own.
    await user.click(day(2));
    expect(radio('Custom range')).toBeChecked();
    await user.click(radio('Last 7 days'));
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    const { start, end } = onValueChange.mock.lastCall![0];
    expect([iso(start), iso(end)]).toEqual(['2026-12-21', '2026-12-27']);
  });

  it('leaves out presets that reach a day that cannot be picked', async () => {
    const user = userEvent.setup();
    render(
      <DateRangePicker label="Period" today={today} presets={datePresets} min={december(20)} />,
    );
    await user.click(trigger());
    await screen.findByRole('dialog');
    expect(screen.getAllByRole('radio').map((radio) => radio.textContent)).toEqual([
      'Today',
      'Yesterday',
      'Last 7 days',
      'Custom range',
    ]);
    await expectNoA11yViolations();
  });
});

describe('a range picker with presets in a Field', () => {
  it('stays the one control of the field while the popup is open', async () => {
    const user = userEvent.setup();
    const submitted = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submitted([...new FormData(event.currentTarget)]);
        }}
      >
        <Field name="period" label="Period" message="Both days count.">
          <DateRangePicker presets={datePresets} defaultValue={holiday} today={today} />
        </Field>
        <button type="submit">Save</button>
      </form>,
    );
    const input = screen.getByRole('combobox', { name: 'Period' });
    input.focus();
    await user.keyboard('{ArrowDown}');
    const radio = await screen.findByRole('radio', { name: 'Yesterday' });
    expect(radio).toHaveAccessibleName('Yesterday');
    expect(screen.getByRole('radiogroup')).toHaveAccessibleName('Date presets');
    expect(input).toHaveAccessibleName('Period');
    expect(input).toHaveAccessibleDescription('Both days count.');
    await user.click(radio);
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(popup()).not.toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(submitted.mock.lastCall![0]).toEqual([
      ['period', '2026-12-26'],
      ['period', '2026-12-26'],
    ]);
  });
});

describe('DatePresets in a Field', () => {
  it('keeps a name for each of its rows', () => {
    render(
      <Field label="Period">
        <DatePresets today={today} />
      </Field>,
    );
    expect(screen.getByRole('radio', { name: 'Yesterday' })).toBeInTheDocument();
    expect(screen.queryAllByRole('radio', { name: 'Period' })).toHaveLength(0);
  });
});

describe('DatePresets', () => {
  it('is disabled by a fieldset around it', () => {
    const onValueChange = vi.fn();
    render(
      <fieldset disabled>
        <DatePresets today={today} onValueChange={onValueChange} />
      </fieldset>,
    );
    const row = screen.getByRole('radio', { name: 'Yesterday' });
    expect(row).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(row);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('is a group of radios that gives the range of one', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onCustomRange = vi.fn();
    render(
      <DatePresets today={today} onValueChange={onValueChange} onCustomRange={onCustomRange} />,
    );
    expect(screen.getByRole('radiogroup', { name: 'Date presets' })).toBeInTheDocument();
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: 'Yesterday' })).toBeChecked();
    expect(onValueChange.mock.lastCall![1]).toBe('yesterday');
    expect(iso(onValueChange.mock.lastCall![0].start)).toBe('2026-12-26');
    await user.click(screen.getByRole('radio', { name: 'This month' }));
    const { start, end } = onValueChange.mock.lastCall![0];
    expect([iso(start), iso(end)]).toEqual(['2026-12-01', '2026-12-31']);
    await user.click(screen.getByRole('radio', { name: 'Custom range' }));
    expect(screen.getByRole('radio', { name: 'Custom range' })).toBeChecked();
    expect(onCustomRange).toHaveBeenCalled();
  });

  it('marks the preset of its value, and nothing that is not its own', () => {
    function Example() {
      const [value] = useState(holiday);
      return <DatePresets today={today} value={value} customLabel="" />;
    }
    render(<Example />);
    for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked();
    expect(screen.queryByRole('radio', { name: 'Custom range' })).not.toBeInTheDocument();
  });
});

describe('what a Field and a Form are given', () => {
  const send = () => userEvent.click(screen.getByRole('button', { name: 'Send' }));

  function setup(children: ReactNode, errors?: Record<string, string>) {
    const onFormSubmit = vi.fn();
    render(
      <Form errors={errors} onFormSubmit={onFormSubmit}>
        {children}
        <button type="submit">Send</button>
        <button type="reset">Reset</button>
      </Form>,
    );
    const values = () => onFormSubmit.mock.lastCall![0] as Record<string, unknown>;
    const data = (name: string) => new FormData(document.querySelector('form')!).getAll(name);
    return { onFormSubmit, values, data };
  }

  it('is the ISO date of a DatePicker, not its text', async () => {
    const validate = vi.fn((_value: unknown, _values: unknown) => null);
    const { values } = setup(
      <>
        <Field label="Born" name="born" validate={validate}>
          <DatePicker today={today} defaultValue={december(3)} />
        </Field>
        <DatePicker label="Due" name="due" today={today} />
      </>,
    );
    await send();
    expect(values()).toEqual({ born: '2026-12-03', due: '' });
    expect(validate).toHaveBeenLastCalledWith('2026-12-03', { born: '2026-12-03', due: '' });
  });

  it('validates typed text as the date it becomes, however it is written', async () => {
    const user = userEvent.setup();
    render(
      <Field
        label="Born"
        validationMode="onBlur"
        validate={(value) => (value === '2026-12-25' ? 'Not that day.' : null)}
      >
        <DatePicker today={today} />
      </Field>,
    );
    await user.type(field(), '25 December 2026');
    await user.tab();
    expect(await screen.findByText('Not that day.')).toBeInTheDocument();
  });

  it('is both days of a DateRangePicker as ISO', async () => {
    const validate = vi.fn((_value: unknown, _values: unknown) => null);
    const { values, data } = setup(
      <>
        <Field label="Period" name="period" validate={validate}>
          <DateRangePicker today={today} defaultValue={holiday} />
        </Field>
        <DateRangePicker label="Other" name="other" today={today} />
      </>,
    );
    await send();
    const period = { start: '2026-12-14', end: '2026-12-18' };
    expect(values()).toEqual({ period, other: '' });
    expect(validate).toHaveBeenLastCalledWith(period, { period, other: '' });
    expect(data('period')).toEqual(['2026-12-14', '2026-12-18']);
  });

  it('is the date of a Calendar, under the name of its Field, and resets', async () => {
    const user = userEvent.setup();
    const validate = vi.fn(() => null);
    const { values, data } = setup(
      <>
        <Field label="Day" name="day" validate={validate}>
          <Calendar today={today} defaultValue={december(3)} />
        </Field>
        <Calendar mode="range" name="stay" today={today} defaultValue={holiday} />
      </>,
    );
    const stay = { start: '2026-12-14', end: '2026-12-18' };
    await user.click(screen.getAllByRole('gridcell', { name: /\b9 December 2026/ })[0]!);
    await send();
    expect(values()).toEqual({ day: '2026-12-09', stay });
    expect(validate).toHaveBeenLastCalledWith('2026-12-09', expect.anything());
    expect(data('day')).toEqual(['2026-12-09']);
    expect(data('stay')).toEqual(['2026-12-14', '2026-12-18']);
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(data('day')).toEqual(['2026-12-03']));
  });

  it('shows under a Calendar what a Form says and what its Field refuses', async () => {
    const user = userEvent.setup();
    const { onFormSubmit } = setup(
      <>
        <Calendar name="day" today={today} />
        <Field label="Other" name="other" validate={(value) => (value ? null : 'Pick a day.')}>
          <Calendar today={today} />
        </Field>
      </>,
      { day: 'That day is taken.' },
    );
    expect(screen.getByText('That day is taken.')).toBeInTheDocument();
    // Picking answers what the server said.
    await user.click(screen.getAllByRole('gridcell', { name: /\b9 December 2026/ })[0]!);
    await waitFor(() => expect(screen.queryByText('That day is taken.')).not.toBeInTheDocument());
    await send();
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(await screen.findByText('Pick a day.')).toBeInTheDocument();
    expect(screen.getAllByRole('gridcell', { name: /\b27 December 2026/ })[1]).toHaveFocus();
    await expectNoA11yViolations();
  });

  it('turns a Calendar off with its Field, which then submits nothing', async () => {
    const { values, data } = setup(
      <Field label="Day" name="day" disabled>
        <Calendar today={today} defaultValue={december(3)} />
      </Field>,
    );
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
    await send();
    expect(values()).toEqual({});
    expect(data('day')).toEqual([]);
  });

  it('adds nothing to a Calendar with neither a name nor a Field', () => {
    render(<Calendar today={today} />);
    expect(document.querySelector('input')).not.toBeInTheDocument();
  });
});

describe('when a date changes without typing', () => {
  const ninth = () => screen.getAllByRole('gridcell', { name: /\b9 December 2026/ })[0]!;
  const pick = () => userEvent.click(ninth());
  const apply = async () => {
    await userEvent.click(screen.getByRole('button', { name: /Choose dates/ }));
    await pick();
    await pick();
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
  };

  it.each([
    [
      'a DatePicker',
      <DatePicker key="one" aria-label="Day" today={today} />,
      async () => {
        await userEvent.click(screen.getByRole('button', { name: 'Choose date' }));
        await pick();
      },
    ],
    ['a DateRangePicker', <DateRangePicker key="two" aria-label="Days" today={today} />, apply],
    ['a Calendar', <Calendar key="three" today={today} />, pick],
  ])('has a Field that validates on blur judge %s again', async (_, control, change) => {
    render(
      <Field validationMode="onBlur" validate={(value) => (value ? 'Not then.' : null)}>
        {control}
      </Field>,
    );
    await change();
    expect(await screen.findByText('Not then.')).toBeInTheDocument();
  });

  it.each([
    ['a DatePicker', <DatePicker key="one" name="day" aria-label="Day" today={today} />],
    ['a Calendar', <Calendar key="two" name="day" today={today} />],
  ])('drops what a Form said of %s', async (what, control) => {
    render(<Form errors={{ day: 'Taken.' }}>{control}</Form>);
    expect(screen.getByText('Taken.')).toBeInTheDocument();
    if (what === 'a DatePicker') {
      await userEvent.click(screen.getByRole('button', { name: 'Choose date' }));
    }
    await pick();
    await waitFor(() => expect(screen.queryByText('Taken.')).not.toBeInTheDocument());
  });

  it('gives an AlertDialog its values, and holds it while a date is refused', async () => {
    const onConfirm = vi.fn();
    const onFormSubmit = vi.fn();
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent
          title="Book?"
          confirmProps={{ type: 'submit', form: 'booking' }}
          onConfirm={onConfirm}
        >
          <Form id="booking" onFormSubmit={onFormSubmit}>
            <Field label="Day" name="day" validate={(value) => (value ? null : 'Pick a day.')}>
              <Calendar today={today} />
            </Field>
            <DatePicker label="Due" name="due" today={today} defaultValue={december(3)} />
          </Form>
        </AlertDialogContent>
      </AlertDialog>,
    );
    const confirm = () => userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await confirm();
    expect(await screen.findByText('Pick a day.')).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onFormSubmit).not.toHaveBeenCalled();

    await pick();
    await confirm();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onFormSubmit.mock.lastCall![0]).toEqual({ day: '2026-12-09', due: '2026-12-03' });
  });
});

describe('the popup of a picker', () => {
  it.each([
    ['DatePicker', DatePicker],
    ['DateRangePicker', DateRangePicker],
  ])('portals into the container of a %s', async (_, Picker) => {
    const container = document.body.appendChild(document.createElement('div'));
    render(<Picker aria-label="When" today={today} container={container} defaultOpen />);
    expect(container).toContainElement(await screen.findByRole('dialog'));
    container.remove();
  });
});

describe('the clear button of a picker', () => {
  const clear = (name = 'Clear date') => screen.queryByRole('button', { name });
  const click = async (name?: string) => {
    await userEvent.click(clear(name)!);
  };

  it('is there while the field has something in it', async () => {
    render(<DatePicker aria-label="Date" today={today} />);
    expect(clear()).not.toBeInTheDocument();
    await userEvent.type(field(), 'tomorrow');
    expect(clear()).toBeInTheDocument();
    await userEvent.clear(field());
    await waitFor(() => expect(clear()).not.toBeInTheDocument());
  });

  it('empties the field, says so, and leaves focus in it', async () => {
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <form aria-label="Booking">
        <DatePicker
          aria-label="Date"
          name="day"
          defaultValue={december(3)}
          today={today}
          onValueChange={onValueChange}
          onOpenChange={onOpenChange}
        />
      </form>,
    );
    await click();
    expect(field()).toHaveValue('');
    expect(field()).toHaveFocus();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(popup()).not.toBeInTheDocument();
    const data = new FormData(screen.getByRole<HTMLFormElement>('form'));
    expect(data.get('day')).toBe('');
    await waitFor(() => expect(clear()).not.toBeInTheDocument());
  });

  it('takes the keyboard: the next Tab stop after the input', async () => {
    render(<DatePicker aria-label="Date" defaultValue={december(3)} today={today} />);
    await userEvent.tab();
    expect(field()).toHaveFocus();
    await userEvent.tab();
    expect(clear()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(field()).toHaveValue('');
    expect(field()).toHaveFocus();
  });

  it('takes away text that is no date, and its error', async () => {
    render(<DatePicker label="Day" today={today} />);
    await userEvent.type(field(), 'soonish');
    await userEvent.tab();
    expect(screen.getByText('Enter a valid date')).toBeInTheDocument();
    await click();
    expect(field()).toHaveValue('');
    await waitFor(() => expect(screen.queryByText('Enter a valid date')).not.toBeInTheDocument());
    expect(field()).not.toHaveAttribute('aria-invalid', 'true');
    expect(field()).toBeValid();
  });

  it('has a Field judge the emptied value', async () => {
    render(
      <Field label="Day" validationMode="onChange" validate={(value) => (value ? null : 'Pick one.')}>
        <DatePicker defaultValue={december(3)} today={today} />
      </Field>,
    );
    await click();
    expect(await screen.findByText('Pick one.')).toBeInTheDocument();
  });

  it('empties a range, what is not applied with it', async () => {
    const onValueChange = vi.fn();
    render(
      <DateRangePicker
        aria-label="Stay"
        name="stay"
        defaultValue={holiday}
        today={today}
        onValueChange={onValueChange}
      />,
    );
    await click('Clear dates');
    expect(field()).toHaveValue('');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null);
    await userEvent.click(screen.getByRole('button', { name: 'Choose dates' }));
    expect(screen.getByText('Select a start date')).toBeInTheDocument();
  });

  it('keeps a value the parent does not let go', async () => {
    const onValueChange = vi.fn();
    render(
      <DatePicker
        aria-label="Date"
        value={december(3)}
        today={today}
        onValueChange={onValueChange}
      />,
    );
    await click();
    expect(onValueChange).toHaveBeenCalledWith(null);
    expect(field()).toHaveValue('3 December 2026');
  });

  it.each([
    ['disabled', { disabled: true }],
    ['read only', { readOnly: true }],
    ['told not to be clearable', { clearable: false }],
  ])('is not there on a field that is %s', (_, props) => {
    render(<DatePicker aria-label="Date" defaultValue={december(3)} today={today} {...props} />);
    expect(clear()).not.toBeInTheDocument();
  });

  it('is not there in a disabled fieldset', async () => {
    render(
      <fieldset disabled>
        <DatePicker aria-label="Date" defaultValue={december(3)} today={today} />
      </fieldset>,
    );
    await waitFor(() => expect(clear()).not.toBeInTheDocument());
  });

  it('takes its name from the labels', () => {
    render(
      <DatePicker
        aria-label="Data"
        defaultValue={december(3)}
        today={today}
        labels={{ clearDate: 'Wyczyść datę' }}
      />,
    );
    expect(clear('Wyczyść datę')).toBeInTheDocument();
  });
});
