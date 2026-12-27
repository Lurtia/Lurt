import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button';
import { Alert, type AlertTone, type AlertVariant } from './alert';

const tones: AlertTone[] = ['info', 'success', 'warning', 'danger'];
const variants: AlertVariant[] = ['tinted', 'card'];

const learnMore = (variant: AlertVariant) => (
  <Button variant={variant === 'card' ? 'soft' : 'secondary'}>Learn more</Button>
);

const meta = {
  title: 'Feedback/Alert',
  component: Alert,
  args: {
    title: 'Alert title',
    message: 'A short explanation of what happened and what to do.',
    variant: 'tinted',
    tone: 'info',
    dismiss: true,
  },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    tone: { control: 'inline-radio', options: tones },
    action: { control: false },
    icon: { control: false },
    open: { control: false },
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="w-110">
      <Alert {...args} action={learnMore(args.variant ?? 'tinted')} />
    </div>
  ),
};

export const Variants: Story = {
  render: () => (
    <div className="w-max rounded-xl bg-surface p-6">
      <div className="grid grid-cols-[repeat(4,440px)] gap-6">
        {variants.flatMap((variant) =>
          tones.map((tone) => (
            <Alert
              key={`${variant}-${tone}`}
              variant={variant}
              tone={tone}
              title="Alert title"
              message="A short explanation of what happened and what to do."
              action={learnMore(variant)}
            />
          )),
        )}
      </div>
    </div>
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex w-max flex-col rounded-xl bg-surface p-6 [--collapse-gap:20px] *:w-110 gap-5">
      <Alert
        tone="warning"
        title="Trial ends in 3 days"
        message="Add a payment method to keep your projects."
        action={learnMore('tinted')}
      />
      <Alert
        variant="card"
        tone="success"
        title="Changes saved"
        message="Your profile is up to date."
      />
    </div>
  ),
};

/** Dismiss and restore: the alert slides out and the text below moves up. */
export const Dismissible: Story = {
  render: function Render() {
    const [open, setOpen] = useState(true);
    return (
      <div className="flex w-110 flex-col items-start gap-3 [--collapse-gap:12px]">
        <Button variant="secondary" size="md" onClick={() => setOpen((value) => !value)}>
          {open ? 'Hide' : 'Show'} alert
        </Button>
        <div className="self-stretch">
          <Alert
            open={open}
            onOpenChange={setOpen}
            appear={false}
            variant="card"
            title="A new version is ready"
            message="Reload to get it."
          />
        </div>
        <p className="text-body-md text-text-muted">The rest of the page moves with it.</p>
      </div>
    );
  },
};
