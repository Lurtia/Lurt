import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';

import { Button } from '../button';
import { Field, Form } from '../field';
import { NumberInput } from './number-input';

const sizes = ['sm', 'md', 'lg'] as const;
const states = ['default', 'hover', 'focus', 'error', 'disabled', 'loading'] as const;

const meta = {
  title: 'Forms/NumberInput',
  component: NumberInput,
  args: {
    'aria-label': 'Quantity',
    size: 'sm',
    defaultValue: 1,
    min: 0,
    max: 20,
    step: 1,
  },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    loading: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div className="w-max max-w-full rounded-xl bg-surface p-6 has-[[data-matrix]]:max-w-none">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NumberInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => <NumberInput {...args} />,
};

/** The matrix of the Figma page. */
export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] [data-field-control]"],
      // The control shows focus through :has(input:focus).
      focus: ["[data-state-cell='focus'] input"],
    },
  },
  render: () => (
    <div data-matrix="" className="grid grid-cols-[40px_repeat(6,160px)] items-center gap-8">
      <span />
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {sizes.flatMap((size) => [
        <span key={size} className="text-body-2xs text-text-muted uppercase">
          {size}
        </span>,
        ...states.map((state) => (
          <div key={`${size}-${state}`} data-state-cell={state} data-testid={`${state}-${size}`}>
            <NumberInput
              size={size}
              aria-label={`Quantity, ${state}, ${size}`}
              defaultValue={1}
              error={state === 'error' || undefined}
              disabled={state === 'disabled'}
              loading={state === 'loading'}
              loadingLabel=""
            />
          </div>
        )),
      ])}
    </div>
  ),
};

const settings = [
  { id: 'seats', title: 'Seats', text: 'People with access', value: 12 },
  { id: 'projects', title: 'Projects', text: 'Active at the same time', value: 3 },
  { id: 'history', title: 'History', text: 'Months kept', value: 6 },
];

/** At the end of setting rows, as in the design's example. */
export const Settings: Story = {
  render: () => (
    <div className="flex w-105 max-w-full flex-col gap-3 rounded-xl bg-surface-raised p-5 shadow-soft-4">
      {settings.map(({ id, title, text, value }, index) => (
        <div key={id} className="contents">
          {index > 0 ? <div aria-hidden className="h-px bg-divider" /> : null}
          <div className="flex items-center gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span id={id} className="text-body-md-semibold text-text">
                {title}
              </span>
              <span id={`${id}-text`} className="text-body-xs text-text-muted">
                {text}
              </span>
            </div>
            <NumberInput
              size="md"
              aria-labelledby={id}
              aria-describedby={`${id}-text`}
              incrementLabel={`Increase ${title.toLowerCase()}`}
              decrementLabel={`Decrease ${title.toLowerCase()}`}
              defaultValue={value}
              min={1}
              max={99}
              name={id}
            />
          </div>
        </div>
      ))}
    </div>
  ),
};

/** A button rests at its limit; typed text is pulled back into range. */
export const Limits: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      <NumberInput label="At the minimum" size="md" min={0} max={3} defaultValue={0} />
      <NumberInput label="At the maximum" size="md" min={0} max={3} defaultValue={3} />
      <NumberInput label="Nearly there" size="md" min={0} max={3} defaultValue={2} />
      <NumberInput label="Read only" size="md" readOnly defaultValue={2} />
    </div>
  ),
};

/** Written in the user's language. A long value needs a wider field. */
export const Formats: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      <NumberInput
        label="Price"
        size="md"
        className="w-44"
        locale="de-DE"
        format={{ style: 'currency', currency: 'EUR' }}
        defaultValue={1249.5}
        min={0}
        step={0.5}
      />
      <NumberInput
        label="Share"
        size="md"
        locale="en-US"
        format={{ style: 'percent' }}
        defaultValue={0.4}
        min={0}
        max={1}
        step={0.05}
      />
      <NumberInput
        label="Offset"
        size="md"
        locale="en-US"
        format={{ signDisplay: 'exceptZero' }}
        defaultValue={-5}
        min={-12}
        max={14}
      />
      <NumberInput label="Empty" size="md" placeholder="0" />
    </div>
  ),
};

/** Helper text, an error that replaces it, and the line while a price is checked. */
function Booking() {
  const [seats, setSeats] = useState<number | null>(3);
  const [checked, setChecked] = useState<number | null>(3);
  const loading = seats !== checked;

  useEffect(() => {
    const timer = setTimeout(() => setChecked(seats), 1200);
    return () => clearTimeout(timer);
  }, [seats]);

  const error =
    seats === null ? 'Enter a number.' : seats > 8 ? 'Only 8 seats are left.' : undefined;

  return (
    <div className="flex w-70 max-w-full flex-col items-start gap-3">
      <NumberInput
        label="Seats"
        helper="Up to 8."
        error={error}
        size="md"
        min={1}
        max={99}
        value={seats}
        onValueChange={setSeats}
        loading={loading}
      />
      <Button variant="outline" onClick={() => setSeats(3)}>
        Back to three
      </Button>
    </div>
  );
}

export const Motion: Story = { render: () => <Booking /> };

/** A form takes the number, not its text, and a reset brings back the first value. */
function OrderForm() {
  const [sent, setSent] = useState('');
  return (
    <Form
      className="flex w-60 max-w-full flex-col items-start gap-4"
      onFormSubmit={(values) => setSent(JSON.stringify(values))}
    >
      <NumberInput label="Seats" name="seats" size="md" min={1} max={20} defaultValue={2} />
      <NumberInput
        label="Rooms"
        name="rooms"
        size="md"
        min={0}
        required
        helper="At least one night each."
      />
      <div className="flex gap-2">
        <Button size="md" variant="ghost" type="reset">
          Reset
        </Button>
        <Button size="md" type="submit">
          Order
        </Button>
      </div>
      <output className="text-body-xs text-text-muted">{sent}</output>
    </Form>
  );
}

export const InForm: Story = { render: () => <OrderForm /> };

/** A `Field` names it and shows its states. */
export const InField: Story = {
  render: () => (
    <div className="flex w-90 max-w-full flex-col gap-4">
      <Field label="Seats" description="People with access." message="Saved." status="valid">
        <NumberInput size="md" defaultValue={4} />
      </Field>
      <Field label="Projects" message="Checking your plan." status="validating">
        <NumberInput size="md" defaultValue={2} />
      </Field>
      <Field
        label="History"
        message="Too long for your plan."
        status="invalid"
        orientation="horizontal"
      >
        <NumberInput size="md" defaultValue={36} />
      </Field>
      <Field label="Archive" disabled>
        <NumberInput size="md" defaultValue={0} />
      </Field>
    </div>
  ),
};

export const LongContent: Story = {
  render: () => (
    <div className="flex w-60 max-w-full flex-col gap-3">
      <NumberInput
        label="The number of people who may sign in at the same time"
        helper="Supercalifragilisticexpialidocious accounts included."
        defaultValue={123456789012}
        loading
        loadingLabel=""
      />
      <NumberInput
        aria-label="Budget"
        size="lg"
        className="w-full"
        locale="en-US"
        defaultValue={9007199254740991}
      />
    </div>
  ),
};
