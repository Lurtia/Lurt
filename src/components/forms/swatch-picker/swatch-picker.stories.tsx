import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type FormEvent } from 'react';

import { Button } from '../button';
import { Field, Form } from '../field';
import { TextField } from '../text-field';
import { SwatchPicker } from './swatch-picker';
import { swatches } from './swatches';

const meta = {
  title: 'Forms/SwatchPicker',
  component: SwatchPicker,
  args: { label: 'Colour', defaultValue: 'blue', disabled: false, readOnly: false },
  argTypes: {
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    value: { control: false },
    options: { control: false },
  },
  decorators: [
    (Story) => (
      // The card of the design, as a popover would give it.
      <div className="w-fit max-w-full rounded-xl bg-surface-raised p-4 shadow-soft-4 has-[[data-matrix]]:max-w-none">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SwatchPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const states = ['default', 'hover', 'focus', 'disabled', 'invalid'] as const;
const two = swatches.slice(0, 2);

export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] [role='radio']"],
      focusVisible: ["[data-state-cell='focus'] [role='radio']"],
    },
  },
  render: () => (
    <div data-matrix="" className="flex flex-wrap items-start gap-10">
      {states.map((state) => (
        <div key={state} data-state-cell={state}>
          <SwatchPicker
            aria-label={`Colour, ${state}`}
            label={<span className="capitalize">{state}</span>}
            options={two}
            defaultValue="blue"
            disabled={state === 'disabled'}
            error={state === 'invalid' ? 'Pick another.' : undefined}
          />
        </div>
      ))}
    </div>
  ),
};

/** Colours of your own, with a name each, and one that is taken. */
export const OwnColours: Story = {
  args: {
    label: 'Team colour',
    defaultValue: '#0f766e',
    options: [
      { value: '#0f766e', label: 'Pine', color: '#0f766e' },
      { value: '#9a3412', label: 'Rust', color: '#9a3412' },
      { value: '#1e293b', label: 'Ink', color: '#1e293b' },
      { value: 'violet', label: 'Violet', disabled: true },
    ],
  },
};

function Controlled() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <div className="flex w-68 max-w-full flex-col items-start gap-3">
      <SwatchPicker label="Colour" value={value} onValueChange={setValue} />
      <output className="text-body-sm text-text-muted">Picked: {value ?? 'none'}</output>
      <div className="flex gap-2">
        <Button size="sm" variant="soft" onClick={() => setValue('teal')}>
          Pick teal
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setValue(null)}>
          Clear
        </Button>
      </div>
    </div>
  );
}

/** Picked by click, by key and from outside. */
export const Motion: Story = { render: () => <Controlled /> };

function NewLabel() {
  const [sent, setSent] = useState('');
  return (
    <form
      className="flex w-68 max-w-full flex-col items-start gap-3"
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSent(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
      }}
    >
      <TextField label="Name" name="name" defaultValue="Design" />
      <SwatchPicker label="Colour" name="colour" defaultValue="blue" />
      <div className="flex gap-2">
        <Button type="submit">Create label</Button>
        <Button type="reset" variant="ghost">
          Reset
        </Button>
      </div>
      <output className="text-body-sm text-text-muted">{sent}</output>
    </form>
  );
}

export const InForm: Story = { render: () => <NewLabel /> };

function Required() {
  const [sent, setSent] = useState('');
  return (
    <Form
      className="flex w-68 max-w-full flex-col items-start gap-3"
      onFormSubmit={(values) => setSent(String(values.colour))}
    >
      <Field name="colour" label="Colour">
        <SwatchPicker required />
      </Field>
      <Button type="submit">Save</Button>
      <output className="text-body-sm text-text-muted">{sent}</output>
    </Form>
  );
}

/** In a `Field` of a Lurt `Form`, which says why it was not sent. */
export const InLurtForm: Story = { render: () => <Required /> };
