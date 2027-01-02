import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { toDay } from '../../forms/date-picker/dates';
import { EventCalendar, type EventCalendarProps } from './event-calendar';
import * as stories from './event-calendar.stories';
import { daysOfEvent, eventsByDay, placeEvents, type CalendarEvent } from './event-calendar-model';

const at = (day: number, hour = 0, minute = 0) => new Date(2027, 2, day, hour, minute);
const on = (day: number) => toDay(at(day))!;

const events: CalendarEvent[] = [
  { id: 'a', title: 'Standup', start: at(17, 9), end: at(17, 10) },
  { id: 'b', title: 'Review', start: at(17, 9, 30), end: at(17, 11) },
  { id: 'c', title: 'Offsite', start: at(18), end: at(19), allDay: true },
];

function Planner(props: Partial<EventCalendarProps>) {
  return (
    <EventCalendar events={events} today={at(17)} locale="en-GB" aria-label="Plan" {...props} />
  );
}

const cell = (date: string) => screen.getByRole('gridcell', { name: new RegExp(`${date} 2027`) });

describe('event calendar model', () => {
  it('keeps an event that ends at midnight off that day', () => {
    expect(daysOfEvent({ id: 'x', title: 'x', start: at(1, 22), end: at(2) })).toEqual([
      on(1),
      on(1),
    ]);
  });

  it('puts an event on every day it covers', () => {
    const byDay = eventsByDay(events, on(1), on(31));
    expect([...byDay.keys()].sort()).toEqual([on(17), on(18), on(19)]);
  });

  it('puts overlapping events side by side and frees the lanes after them', () => {
    const later = { id: 'd', title: 'Later', start: at(17, 14) };
    const placed = placeEvents([...events.slice(0, 2), later], on(17));
    expect(placed.map((item) => [item.event.id, item.lane, item.lanes])).toEqual([
      ['a', 0, 2],
      ['b', 1, 2],
      ['d', 0, 1],
    ]);
  });
});

describe('EventCalendar', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('selects today and lists its events', async () => {
    const onEventClick = vi.fn();
    const user = userEvent.setup();
    render(<Planner onEventClick={onEventClick} />);
    expect(cell('17 March')).toHaveAttribute('aria-selected', 'true');
    expect(cell('17 March')).toHaveAttribute('aria-current', 'date');
    const list = screen.getByRole('region', { name: /17 March/ });
    await user.click(within(list).getByRole('button', { name: /Review/ }));
    expect(onEventClick).toHaveBeenCalledWith(events[1]);
  });

  it('moves by day, week and month with the keys, as one Tab stop', async () => {
    const onDateChange = vi.fn();
    const user = userEvent.setup();
    render(<Planner onDateChange={onDateChange} />);
    expect(screen.getAllByRole('gridcell').filter((c) => c.tabIndex === 0)).toHaveLength(1);
    cell('17 March').focus();
    await user.keyboard('{ArrowRight}{ArrowDown}');
    expect(cell('25 March')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(cell('22 March')).toHaveFocus();
    await user.keyboard('{PageDown}');
    await waitFor(() => expect(cell('22 April')).toHaveFocus());
    expect(onDateChange).toHaveBeenLastCalledWith(new Date(2027, 3, 22));
  });

  it('keeps a controlled date and view the parent does not change', async () => {
    const onViewChange = vi.fn();
    const user = userEvent.setup();
    render(<Planner date={at(17)} view="month" onViewChange={onViewChange} />);
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    await user.click(screen.getByRole('radio', { name: 'Week' }));
    expect(onViewChange).toHaveBeenCalledWith('week');
    expect(screen.getByRole('grid', { name: 'March 2027' })).toBeInTheDocument();
  });

  it('shows the week with its events and steps by weeks', async () => {
    const user = userEvent.setup();
    render(<Planner defaultView="week" />);
    expect(screen.getAllByRole('button', { name: /Standup/ }).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Next week' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Standup/ })).not.toBeInTheDocument(),
    );
    await user.click(screen.getByRole('button', { name: 'Today' }));
    expect((await screen.findAllByRole('button', { name: /Standup/ })).length).toBeGreaterThan(0);
  });

  it('says that events are loading', () => {
    render(<Planner loading events={[]} />);
    expect(screen.queryByText('No events')).not.toBeInTheDocument();
    expect(screen.getByText('Loading events')).toHaveAttribute('role', 'status');
  });

  it('is accessible in both views', async () => {
    const { rerender } = render(<Planner view="month" />);
    await expectNoA11yViolations();
    rerender(<Planner view="week" />);
    await waitFor(() => expectNoA11yViolations());
  });

  it('forwards its ref and attributes', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Planner ref={ref} data-testid="box" className="mine" />);
    expect(screen.getByTestId('box')).toBe(ref.current);
    expect(ref.current).toHaveClass('mine');
  });
});
