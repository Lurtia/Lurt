import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../button';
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

const plans = (
  <>
    <Radio size="md" value="free" label="Free" description="One project, community help." />
    <Radio size="md" value="pro" label="Pro" description="Unlimited projects." />
    <Radio size="md" value="team" label="Team" description="Shared billing and roles." />
  </>
);

/** Changes made by the app transition like those made by a click. */
export const Motion: Story = {
  render: function Motion() {
    const [value, setValue] = useState('pro');
    const [disabled, setDisabled] = useState(false);
    return (
      <div className="flex w-max flex-col items-start gap-6">
        <RadioGroup aria-label="Plan" value={value} onValueChange={setValue} disabled={disabled}>
          {plans}
        </RadioGroup>
        <div className="flex gap-2">
          <Button variant="soft" onClick={() => setValue('team')}>
            Pick Team
          </Button>
          <Button variant="soft" onClick={() => setDisabled(!disabled)}>
            Toggle disabled
          </Button>
        </div>
      </div>
    );
  },
};

export const Disabled: Story = {
  render: () => (
    <div className="flex w-max gap-12">
      <RadioGroup aria-label="One option unavailable" defaultValue="free">
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" disabled />
        <Radio value="team" label="Team" />
      </RadioGroup>
      <RadioGroup aria-label="Whole group disabled" defaultValue="pro" disabled>
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" />
      </RadioGroup>
    </div>
  ),
};

export const Form: Story = {
  render: function Form() {
    const [sent, setSent] = useState('nothing yet');
    return (
      <form
        className="flex w-max flex-col items-start gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setSent(String(new FormData(event.currentTarget).get('plan')));
        }}
      >
        <RadioGroup aria-label="Plan" name="plan" required>
          <Radio value="free" label="Free" />
          <Radio value="pro" label="Pro" />
        </RadioGroup>
        <div className="flex gap-2">
          <Button type="submit">Send</Button>
          <Button type="reset" variant="soft">
            Reset
          </Button>
        </div>
        {/* Not an <output>: a form reset would take its text away from React. */}
        <p role="status" className="text-body-sm text-text-muted">
          Sent: {sent}
        </p>
      </form>
    );
  },
};

export const LongContent: Story = {
  render: () => (
    <RadioGroup aria-label="Long content" defaultValue="long" className="max-w-100">
      <Radio
        value="long"
        label="A plan for teams that want every feature, including the ones we have not built yet"
        description="Unlimited projects, shared billing, roles, audit logs, priority support and a long sentence that has to wrap onto several lines."
      />
      <Radio
        value="word"
        label={'Donaudampfschifffahrtsgesellschaft'.repeat(2)}
        description="https://example.com/an/address/without/a/single/space/that/does/not/end"
      />
      <Radio value="bare" aria-label="No text" />
      <Radio value="description" aria-label="Only a description" description="No label here." />
    </RadioGroup>
  ),
};
