import type { Meta, StoryObj } from '@storybook/react-vite';

import { Radio } from './radio';
import { RadioGroup } from './radio-group';

const meta = {
  title: 'Forms/RadioGroup',
  component: RadioGroup,
  args: { defaultValue: 'pro', 'aria-labelledby': 'plan' },
  argTypes: { disabled: { control: 'boolean' } },
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="flex w-max flex-col gap-4 rounded-xl bg-surface-raised p-5 shadow-elevation-1">
      <h3 id="plan" className="text-body-md-semibold">
        Plan
      </h3>
      <RadioGroup {...args}>
        <Radio size="md" value="free" label="Free" description="One project, community help." />
        <Radio size="md" value="pro" label="Pro" description="Unlimited projects." />
        <Radio size="md" value="team" label="Team" description="Shared billing and roles." />
      </RadioGroup>
    </div>
  ),
};
