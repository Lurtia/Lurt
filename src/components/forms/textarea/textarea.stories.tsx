import type { Meta, StoryObj } from '@storybook/react-vite';

import { Textarea } from './textarea';

const states = ['default', 'hover', 'focus', 'filled', 'error', 'disabled'] as const;

const meta = {
  title: 'Forms/Textarea',
  component: Textarea,
  args: { label: 'Label', helper: 'Helper text', placeholder: 'Placeholder' },
  argTypes: {
    label: { control: 'text' },
    helper: { control: 'text' },
    error: { control: 'text' },
    disabled: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div className="w-max rounded-xl bg-surface p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-70">
      <Textarea {...args} />
    </div>
  ),
};

export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-state-cell='hover'] textarea"],
      focus: ["[data-state-cell='focus'] textarea"],
    },
  },
  render: () => (
    <div className="grid grid-cols-[repeat(6,280px)] gap-x-5 gap-y-6">
      {states.map((state) => (
        <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
          {state}
        </span>
      ))}
      {states.map((state) => (
        <div key={state} data-state-cell={state}>
          <Textarea
            label="Label"
            placeholder="Placeholder"
            helper="Helper text"
            defaultValue={
              state === 'focus' || state === 'filled'
                ? 'Lurt'
                : state === 'error'
                  ? 'Wrong value'
                  : ''
            }
            error={state === 'error' ? 'This field is required.' : undefined}
            disabled={state === 'disabled'}
          />
        </div>
      ))}
    </div>
  ),
};
