import type { Meta, StoryObj } from '@storybook/react-vite';

import { Radio } from './radio';
import { RadioGroup } from './radio-group';

const sizes = ['sm', 'md'] as const;
const values = ['off', 'on'] as const;
const states = ['default', 'hover', 'focus', 'disabled', 'invalid'] as const;

const meta = {
  title: 'Forms/Radio',
  component: Radio,
  args: { value: 'one', label: 'Radio label', size: 'sm' },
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
} satisfies Meta<typeof Radio>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <RadioGroup aria-label="Choice">
      <Radio {...args} value="one" />
      <Radio {...args} value="two" />
    </RadioGroup>
  ),
};

export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] label"],
      focusVisible: ["[data-state-cell='focus'] [role='radio']"],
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
              <RadioGroup
                aria-label={`${size} ${value} ${state}`}
                value={value}
                aria-invalid={state === 'invalid' || undefined}
              >
                <Radio size={size} value="on" label="Radio label" disabled={state === 'disabled'} />
              </RadioGroup>
            </div>
          )),
        ]),
      )}
    </div>
  ),
};
