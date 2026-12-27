import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Checkbox } from './checkbox';

const sizes = ['sm', 'md'] as const;
const values = ['off', 'on', 'indeterminate'] as const;
const states = ['default', 'hover', 'focus', 'disabled'] as const;

const meta = {
  title: 'Forms/Checkbox',
  component: Checkbox,
  args: { label: 'Checkbox label', size: 'sm' },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    label: { control: 'text' },
    description: { control: 'text' },
    disabled: { control: 'boolean' },
    indeterminate: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div className="w-max rounded-xl bg-surface p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] > label"],
      focusVisible: ["[data-state-cell='focus'] [role='checkbox']"],
    },
  },
  render: () => (
    <div className="grid grid-cols-[120px_repeat(4,150px)] items-center gap-x-10 gap-y-6">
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
              <Checkbox
                size={size}
                label="Checkbox label"
                defaultChecked={value === 'on'}
                indeterminate={value === 'indeterminate'}
                disabled={state === 'disabled'}
              />
            </div>
          )),
        ]),
      )}
    </div>
  ),
};

export const Examples: Story = {
  render: function Render() {
    const [email, setEmail] = useState(true);
    const [push, setPush] = useState(false);
    const all = email && push;
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl bg-surface-raised p-5 shadow-elevation-1">
        <h3 className="text-body-md-semibold">Notifications</h3>
        <Checkbox
          size="md"
          label="Email"
          description="A summary every morning."
          checked={email}
          onCheckedChange={setEmail}
        />
        <Checkbox
          size="md"
          label="Push"
          description="Only for mentions."
          checked={push}
          onCheckedChange={setPush}
        />
        <Checkbox
          size="md"
          label="All channels"
          description="Some channels are on."
          checked={all}
          indeterminate={!all && (email || push)}
          onCheckedChange={(checked) => {
            setEmail(checked);
            setPush(checked);
          }}
        />
      </div>
    );
  },
};
