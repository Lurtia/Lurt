import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type FormEvent } from 'react';

import { Modal, ModalContent, ModalTrigger } from '../../overlays/modal';
import { Button } from '../button';
import { Field } from '../field/field';
import { Form } from '../field/form';
import { TimeField } from './time-field';
import { TimePicker } from './time-picker';
import { TimeSlot } from './time-slot';

const types = ['wheel', 'typed', 'slots'] as const;

/** The slots of the Figma page. */
const slots = [
  '09:00',
  { value: '09:30', disabled: true },
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  { value: '13:00', disabled: true },
  '13:30',
  '14:00',
];

const meta = {
  title: 'Forms/TimePicker',
  component: TimePicker,
  args: {
    type: 'wheel',
    variant: 'card',
    hourCycle: 'h23',
    defaultValue: '14:30',
    'aria-label': 'Meeting time',
  },
  argTypes: {
    type: { control: 'inline-radio', options: types },
    variant: { control: 'inline-radio', options: ['card', 'plain'] },
    hourCycle: { control: 'inline-radio', options: ['h23', 'h12'] },
    defaultValue: { control: 'text' },
    minuteStep: { control: 'number' },
    min: { control: 'text' },
    max: { control: 'text' },
    locale: { control: 'text' },
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
  },
} satisfies Meta<typeof TimePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => <TimePicker key={`${args.type}${args.defaultValue}`} {...args} />,
};

/** The three types of the Figma page. */
export const Types: Story = {
  render: () => (
    <div data-matrix="" className="flex flex-wrap items-start gap-12">
      <TimePicker aria-label="Wheel" defaultValue="14:30" />
      <TimePicker type="typed" aria-label="Typed" defaultValue="14:30" />
      <TimePicker type="slots" aria-label="Slots" defaultValue="10:30" slots={slots} />
    </div>
  ),
};

/** The states of the Figma "Time slot". */
export const SlotStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] [data-time-slot]"],
      focusVisible: ["[data-state-cell='focus'] [data-time-slot]"],
    },
  },
  render: () => (
    <div className="flex flex-wrap gap-8 rounded-xl bg-surface p-6">
      {(['default', 'hover', 'focus', 'selected', 'disabled'] as const).map((state) => (
        <div key={state} data-state-cell={state} className="flex w-22 flex-col gap-3">
          <span className="text-body-xs-semibold text-text-muted capitalize">{state}</span>
          <TimePicker
            type="slots"
            variant="plain"
            aria-label={`${state} slot`}
            defaultValue={state === 'selected' ? '10:30' : null}
            className="w-22 p-0 *:**:[[role=radiogroup]]:grid-cols-1"
          >
            <TimeSlot value="10:30" disabled={state === 'disabled'} />
          </TimePicker>
        </div>
      ))}
    </div>
  ),
};

/** The booking card of the Figma examples. */
export const Booking: Story = {
  render: function Booking() {
    const [time, setTime] = useState<string | null>('10:30');
    const [booked, setBooked] = useState<string | null>(null);
    return (
      <div className="flex w-83 max-w-full flex-col gap-3 rounded-xl bg-surface-raised p-4 shadow-soft-4">
        <h3 id="booking-title" className="text-body-lg-semibold text-text">
          Book a call
        </h3>
        <p className="text-body-sm text-text-muted">Tuesday, 29 December</p>
        <TimePicker
          type="slots"
          variant="plain"
          aria-labelledby="booking-title"
          slots={slots}
          value={time}
          onValueChange={setTime}
          className="p-0"
        />
        <Button size="md" disabled={time === null} onClick={() => setBooked(time)}>
          {time === null ? 'Confirm' : `Confirm ${time}`}
        </Button>
        <p role="status" className="text-body-xs text-text-muted empty:hidden">
          {booked ? `Booked for ${booked}` : ''}
        </p>
      </div>
    );
  },
};

/** Another day has other free times; the grid cross-fades and eases its height. */
export const SlotsChange: Story = {
  render: function SlotsChange() {
    const days = [slots, ['08:00', '08:30', '15:00', '16:45'], []];
    const [day, setDay] = useState(0);
    return (
      <div className="flex w-75 max-w-full flex-col items-start gap-3">
        <Button variant="secondary" onClick={() => setDay((day + 1) % days.length)}>
          Next day
        </Button>
        <TimePicker type="slots" aria-label="Free times" slots={days[day]!} />
        <p className="text-body-sm text-text-muted">Text below the panel.</p>
      </div>
    );
  },
};

/** Every quarter of an hour: the list scrolls, and opens at the chosen time. */
export const ManySlots: Story = {
  render: () => (
    <TimePicker type="slots" aria-label="Time" minuteStep={15} defaultValue="14:30" />
  ),
};

/** `min`, `max` and `isTimeDisabled` hold for all three types. */
export const Limits: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8">
      {types.map((type) => (
        <TimePicker
          key={type}
          type={type}
          label={`Office hours, ${type}`}
          helper="09:00 to 17:30, closed for lunch"
          min="09:00"
          max="17:30"
          minuteStep={type === 'slots' ? 30 : 15}
          isTimeDisabled={(time) => time >= '12:00' && time < '13:00'}
          defaultValue="11:30"
        />
      ))}
    </div>
  ),
};

/** A 12-hour clock. */
export const TwelveHour: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8">
      {types.map((type) => (
        <TimePicker
          key={type}
          type={type}
          hourCycle="h12"
          locale="en-US"
          aria-label={type}
          defaultValue="14:30"
          min={type === 'slots' ? '11:00' : undefined}
          max={type === 'slots' ? '15:30' : undefined}
        />
      ))}
      <div className="w-60">
        <TimeField label="Start time" hourCycle="h12" locale="en-US" defaultValue="14:30" />
      </div>
    </div>
  ),
};

/** The locale writes the digits, the words and the order. */
export const Locales: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8">
      <TimePicker label="Arabic (Egypt)" locale="ar-EG" defaultValue="14:30" />
      <TimePicker label="Korean, 12 hours" locale="ko-KR" hourCycle="h12" defaultValue="14:30" />
      <TimePicker label="Finnish" type="typed" locale="fi-FI" defaultValue="14:30" />
    </div>
  ),
};

/** Without a value, disabled and read-only. */
export const PanelStates: Story = {
  render: () => (
    <div className="flex flex-col gap-8">
      {types.map((type) => (
        <div key={type} className="flex flex-wrap items-start gap-8">
          <TimePicker type={type} label={`${type}, empty`} slots={slots} />
          <TimePicker
            type={type}
            label={`${type}, disabled`}
            slots={slots}
            defaultValue="10:30"
            disabled
          />
          <TimePicker
            type={type}
            label={`${type}, read only`}
            slots={slots}
            defaultValue="10:30"
            readOnly
          />
          <TimePicker
            type={type}
            label={`${type}, invalid`}
            slots={slots}
            error="Pick a time"
          />
        </div>
      ))}
    </div>
  ),
};

/** The field, which opens its picker from the clock or with the down arrow. */
export const FieldPlayground: Story = {
  render: () => (
    <div className="h-110 w-70 max-w-full">
      <TimeField label="Start time" size="md" defaultValue="14:30" />
    </div>
  ),
};

export const FieldTypedPopup: Story = {
  render: () => (
    <div className="h-110 w-70 max-w-full">
      <TimeField label="Start time" size="md" type="typed" defaultValue="14:30" />
    </div>
  ),
};

export const FieldSlotsPopup: Story = {
  render: () => (
    <div className="h-110 w-70 max-w-full">
      <TimeField label="Start time" size="md" type="slots" slots={slots} />
    </div>
  ),
};

/** Every size and state of the field. */
export const FieldStates: Story = {
  render: () => (
    <div data-matrix="" className="flex flex-wrap items-start gap-6">
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <div key={size} className="flex w-70 max-w-full flex-col gap-4">
          <TimeField size={size} label={`${size} empty`} />
          <TimeField size={size} label={`${size} filled`} defaultValue="14:30" />
          <TimeField size={size} label={`${size} loading`} defaultValue="14:30" loading />
          <TimeField size={size} label={`${size} helper`} helper="Your local time" />
          <TimeField size={size} label={`${size} error`} error="Pick a time" />
          <TimeField size={size} label={`${size} disabled`} defaultValue="14:30" disabled />
          <TimeField size={size} label={`${size} read only`} defaultValue="14:30" readOnly />
        </div>
      ))}
    </div>
  ),
};

/** The phone example: the wheel in a bottom sheet with a title and "Done". */
export const MobileSheet: Story = {
  render: () => (
    <div className="min-h-120 w-70 max-w-full">
      <TimeField
        popup="sheet"
        size="md"
        label="Reminder"
        popupTitle="Reminder time"
        defaultValue="14:30"
      />
    </div>
  ),
};

export const SheetTypes: Story = {
  render: () => (
    <div className="flex min-h-120 w-70 max-w-full flex-col gap-4">
      <TimeField popup="sheet" type="typed" label="Typed" defaultValue="14:30" />
      <TimeField popup="sheet" type="slots" label="Slots" slots={slots} />
    </div>
  ),
};

/** Native validation, submission as "HH:mm" and reset. */
export const InForm: Story = {
  render: function InForm() {
    const [sent, setSent] = useState('');
    const submit = (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setSent(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
    };
    return (
      <form onSubmit={submit} className="flex w-70 max-w-full flex-col items-start gap-4">
        <TimeField name="start" label="Start" required min="09:00" max="17:00" />
        <TimePicker name="end" label="End" type="typed" defaultValue="17:00" />
        <TimePicker name="call" label="Call" type="slots" slots={slots} required />
        <div className="flex gap-2">
          <Button type="submit">Send</Button>
          <Button type="reset" variant="secondary">
            Reset
          </Button>
        </div>
        <output className="text-body-sm wrap-anywhere text-text-muted">{sent}</output>
      </form>
    );
  },
};

/** With Base UI's `Form` and a `Field`, which show what is wrong under the control. */
export const InBaseForm: Story = {
  render: function InBaseForm() {
    const [sent, setSent] = useState('');
    return (
      <Form
        className="flex w-70 max-w-full flex-col items-start gap-4"
        onFormSubmit={(values) => setSent(JSON.stringify(values))}
      >
        <TimeField name="start" label="Start" required />
        <TimePicker name="call" label="Call" type="slots" slots={slots} required />
        <Field label="Reminder" message="Optional" name="reminder">
          <TimeField min="09:00" />
        </Field>
        <Button type="submit">Send</Button>
        <output className="text-body-sm wrap-anywhere text-text-muted">{sent}</output>
      </Form>
    );
  },
};

/** Popups stack over a dialog, and Escape closes the popup first. */
export const InDialog: Story = {
  render: () => (
    <Modal>
      <ModalTrigger render={<Button>New meeting</Button>} />
      <ModalContent title="New meeting">
        <div className="flex flex-col gap-4">
          <TimeField label="Start time" defaultValue="14:30" />
          <TimeField label="Reminder" popup="sheet" defaultValue="14:00" />
          <TimePicker type="typed" variant="plain" label="End" defaultValue="15:00" />
        </div>
      </ModalContent>
    </Modal>
  ),
};
