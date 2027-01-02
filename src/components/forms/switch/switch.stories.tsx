import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../button';
import { Field } from '../field';
import { Switch } from './switch';

const sizes = ['sm', 'md', 'lg'] as const;
const values = ['off', 'on'] as const;
const states = ['default', 'hover', 'pressed', 'focus', 'disabled', 'invalid'] as const;

const meta = {
  title: 'Forms/Switch',
  component: Switch,
  args: { label: 'Switch label', size: 'sm' },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    label: { control: 'text' },
    description: { control: 'text' },
    disabled: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div className="w-fit rounded-xl bg-surface p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] > label"],
      active: ["[data-state-cell='pressed'] > label"],
      focusVisible: ["[data-state-cell='focus'] [role='switch']"],
    },
  },
  render: () => (
    <div className="grid grid-cols-[120px_repeat(6,150px)] items-center gap-x-10 gap-y-6">
      <span />
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {sizes.flatMap((size) =>
        values.flatMap((value) => [
          <span key={`${size}-${value}`} className="text-body-2xs text-text-muted capitalize">
            {size.toUpperCase()} · {value}
          </span>,
          ...states.map((state) => (
            <div key={`${size}-${value}-${state}`} data-state-cell={state} className="flex">
              <Switch
                size={size}
                label="Switch label"
                defaultChecked={value === 'on'}
                disabled={state === 'disabled'}
                aria-invalid={state === 'invalid' || undefined}
              />
            </div>
          )),
        ]),
      )}
    </div>
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4 rounded-xl bg-surface-raised p-5 shadow-elevation-1">
      <h3 className="text-body-md-semibold">Settings</h3>
      <Switch size="md" label="Dark mode" description="Follow the system theme." defaultChecked />
      <Switch size="md" label="Sounds" description="Play a sound on new messages." />
      <Switch
        size="md"
        label="Auto update"
        description="Install updates in the background."
        defaultChecked
      />
    </div>
  ),
};

function Outside() {
  const [checked, setChecked] = useState(false);
  const [disabled, setDisabled] = useState(false);
  return (
    <div className="flex flex-col items-start gap-6">
      {sizes.map((size) => (
        <Switch
          key={size}
          size={size}
          data-testid={size}
          label={`Size ${size.toUpperCase()}`}
          checked={checked}
          onCheckedChange={setChecked}
          disabled={disabled}
        />
      ))}
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => setChecked((on) => !on)}>
          Flip from outside
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setDisabled((off) => !off)}>
          Toggle disabled
        </Button>
      </div>
    </div>
  );
}

/** Flipped by click, by key and from outside, and disabled while on or off. */
export const Motion: Story = {
  render: () => <Outside />,
};

function Refused() {
  const [invalid, setInvalid] = useState(false);
  const [checked, setChecked] = useState(false);
  return (
    <div className="flex w-72 max-w-full flex-col items-start gap-4">
      <Field
        status={invalid ? 'invalid' : 'default'}
        {...(invalid && { message: 'Turn it on to go on.' })}
      >
        <Switch size="lg" label="Two-step sign-in" checked={checked} onCheckedChange={setChecked} />
      </Field>
      <div className="flex gap-2">
        <Button size="sm" variant="soft" onClick={() => setInvalid((on) => !on)}>
          Toggle invalid
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setChecked((on) => !on)}>
          Flip
        </Button>
      </div>
    </div>
  );
}

/** Invalid as the field around it is, on and off. */
export const Invalid: Story = { render: () => <Refused /> };

export const LongContent: Story = {
  render: () => (
    <div className="flex w-full max-w-80 flex-col items-start gap-4">
      <Switch
        label="Send me a summary of everything that happened in the workspace while I was away"
        description="It arrives on Monday morning, in the time zone set in your profile, and lists what changed."
      />
      <Switch label={'Unbreakable'.repeat(8)} description={'word'.repeat(30)} defaultChecked />
    </div>
  ),
};

/** Every part of the text is optional. Without a label, name it with `aria-label`. */
export const OptionalText: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      <Switch aria-label="Wi-Fi" />
      <Switch label="Only a label" />
      <Switch aria-label="Bluetooth" description="Only a description." />
    </div>
  ),
};

/** A long list of named switches in a box that scrolls by itself. */
export const InAScrollBox: Story = {
  render: () => (
    <div className="flex h-50 flex-col items-start gap-4 overflow-auto p-1">
      {Array.from({ length: 30 }, (_, index) => (
        <Switch key={index} name={`item-${index}`} label={`Item ${index + 1}`} />
      ))}
    </div>
  ),
};

/** Submits `on` under its `name`, and goes back to where it started on reset. */
export const InAForm: Story = {
  render: () => (
    <form className="flex flex-col items-start gap-4" onSubmit={(event) => event.preventDefault()}>
      <Switch name="newsletter" label="Newsletter" />
      <Switch name="updates" label="Updates" defaultChecked />
      <Switch name="terms" label="I accept the terms" required />
      <div className="flex gap-2">
        <Button type="submit" size="sm">
          Save
        </Button>
        <Button type="reset" size="sm" variant="ghost">
          Reset
        </Button>
      </div>
    </form>
  ),
};
