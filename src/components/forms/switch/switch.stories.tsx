import type { Meta, StoryObj } from '@storybook/react-vite';

import { Switch } from './switch';

const sizes = ['sm', 'md', 'lg'] as const;
const values = ['off', 'on'] as const;
const states = ['default', 'hover', 'pressed', 'focus', 'disabled'] as const;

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
      <div className="w-max rounded-xl bg-surface p-6">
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
    <div className="grid grid-cols-[120px_repeat(5,150px)] items-center gap-x-10 gap-y-6">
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
