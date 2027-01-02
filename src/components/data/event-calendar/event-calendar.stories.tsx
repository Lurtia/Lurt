import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { EventCalendar, type EventCalendarProps } from './event-calendar';
import type { CalendarEvent } from './event-calendar-model';

const today = new Date(2027, 2, 17);

const at = (day: number, hour = 0, minute = 0) => new Date(2027, 2, day, hour, minute);

const events: CalendarEvent[] = [
  { id: 'standup', title: 'Standup', start: at(17, 9), end: at(17, 9, 30) },
  { id: 'review', title: 'Design review', start: at(17, 10), end: at(17, 11, 30), color: 'violet' },
  { id: 'call', title: 'Client call', start: at(17, 11), end: at(17, 12), color: 'green' },
  { id: 'lunch', title: 'Team lunch', start: at(17, 13), end: at(17, 14), color: 'amber' },
  { id: 'offsite', title: 'Offsite', start: at(18), end: at(19), allDay: true, color: 'pink' },
  { id: 'release', title: 'Release', start: at(16, 15), color: 'cyan' },
  { id: 'planning', title: 'Sprint planning', start: at(22, 9), end: at(22, 11) },
  { id: 'holiday', title: 'Holiday', start: at(29), allDay: true, color: 'green' },
];

function Planner(props: Partial<EventCalendarProps>) {
  const [picked, setPicked] = useState('');
  return (
    <div className="flex w-230.5 max-w-full flex-col gap-2">
      <EventCalendar
        events={events}
        today={today}
        locale="en-GB"
        onEventClick={(event) => setPicked(event.title)}
        {...props}
      />
      <p role="status" className="text-body-sm text-text-muted">
        {picked ? `Opened: ${picked}` : ''}
      </p>
    </div>
  );
}

const meta = {
  title: 'Data/EventCalendar',
  component: Planner,
  args: { loading: false, weekStartsOn: 1 },
  argTypes: {
    loading: { control: 'boolean' },
    weekStartsOn: { control: 'inline-radio', options: [0, 1] },
  },
} satisfies Meta<typeof Planner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Week: Story = { args: { defaultView: 'week' } };

export const Phone: Story = {
  render: (args) => (
    <div className="w-90 max-w-full">
      <Planner {...args} />
    </div>
  ),
};

export const PhoneWeek: Story = { ...Phone, args: { defaultView: 'week' } };

export const Loading: Story = { args: { loading: true, events: [] } };

export const Empty: Story = { args: { events: [] } };
