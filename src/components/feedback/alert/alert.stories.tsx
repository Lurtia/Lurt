import type { Meta, StoryObj } from '@storybook/react-vite';
import { CloudUpload, Hourglass } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../forms/button';
import { Alert, type AlertProps, type AlertTone, type AlertVariant } from './alert';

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
    description: 'A short explanation of what happened and what to do.',
    variant: 'tinted',
    tone: 'info',
    closeButton: true,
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
              description="A short explanation of what happened and what to do."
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
        description="Add a payment method to keep your projects."
        action={learnMore('tinted')}
      />
      <Alert
        variant="card"
        tone="success"
        title="Changes saved"
        description="Your profile is up to date."
      />
    </div>
  ),
};

/**
 * Dismiss and restore: the alert slides out and the text below moves up, and the
 * gap of the column closes and opens with it.
 */
export const Dismissible: Story = {
  render: function Render() {
    const [open, setOpen] = useState(true);
    return (
      <div className="flex w-110 flex-col gap-3">
        <Button
          variant="secondary"
          size="md"
          className="self-start"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? 'Hide' : 'Show'} alert
        </Button>
        <Alert
          open={open}
          onOpenChange={setOpen}
          appear={false}
          variant="card"
          title="A new version is ready"
          description="Reload to get it."
        />
        <p className="text-body-md text-text-muted">The rest of the page moves with it.</p>
      </div>
    );
  },
};

export const TitleOnly: Story = {
  render: () => (
    <div className="flex w-110 flex-col gap-3">
      <Alert title="Saved" />
      <Alert title="Saved" closeButton={false} />
      <Alert variant="card" tone="warning" title="You are offline" description="" />
    </div>
  ),
};

/** Long words and texts wrap, and two actions that do not fit go on two lines. */
export const LongContent: Story = {
  render: () => (
    <div className="max-w-110">
      <Alert
        tone="danger"
        title="The export of Quarterly_revenue_by_region_and_product_line_final_v3.csv failed"
        description={`The server answered with ${'internal_server_error_'.repeat(5)}while it was writing the file. Nothing was changed. Try again in a few minutes, or export fewer rows at a time if it keeps happening.`}
        action={
          <>
            <Button variant="secondary">Try the export again</Button>
            <Button variant="secondary">Choose fewer rows to export</Button>
          </>
        }
      />
    </div>
  ),
};

const steps: Pick<AlertProps, 'tone' | 'title' | 'description' | 'action' | 'closeButton'>[] = [
  { tone: 'info', title: 'Uploading', description: 'Three files left.', closeButton: false },
  {
    tone: 'success',
    title: 'Upload complete',
    description:
      'All three files are in the project. Everyone with access can open them now, and you will find them under Files.',
    action: learnMore('tinted'),
  },
  { tone: 'danger', title: 'Upload failed' },
];

/** New content in an open alert cross-fades, and the height eases to it. */
export const ContentChanges: Story = {
  render: function Render() {
    const [step, setStep] = useState(0);
    return (
      <div className="flex w-110 flex-col items-start gap-3">
        <Button variant="secondary" size="md" onClick={() => setStep((step + 1) % steps.length)}>
          Next step
        </Button>
        <div className="self-stretch">
          <Alert {...steps[step]!} title={steps[step]!.title} />
        </div>
        <p className="text-body-md text-text-muted">The rest of the page moves with it.</p>
      </div>
    );
  },
};

const unsaved = 'We could not save the changes you made to this project yet.';

/**
 * The action, a link or the icon is replaced, JSX content changes size and the
 * X comes and goes. Focus stays in the alert, and the height eases.
 */
export const ReplacedContent: Story = {
  render: function Render() {
    const [step, setStep] = useState(0);
    const next = () => setStep((value) => (value + 1) % 5);
    const queue = (
      <a href="#queue" className="text-label-sm text-text underline" onClick={next}>
        Show the queue
      </a>
    );
    const states: Pick<AlertProps, 'title' | 'description' | 'action' | 'icon' | 'closeButton'>[] =
      [
        {
          title: 'Upload failed',
          description: 'The connection dropped.',
          action: <Button onClick={next}>Retry</Button>,
        },
        {
          title: 'Uploading',
          description: (
            <>
              Keep this tab open until every file has arrived, or{' '}
              <a href="#background" className="underline" onClick={next}>
                carry on in the background
              </a>
              . Large files can take a few minutes, and you will get an email when the last one is
              there.
            </>
          ),
          icon: <CloudUpload />,
          closeButton: false,
          action: queue,
        },
        {
          title: 'Uploading',
          description: <b>Almost there.</b>,
          icon: <Hourglass />,
          action: queue,
        },
        { title: 'Not saved', description: unsaved, action: queue },
        { title: 'Not saved', description: unsaved, action: queue, closeButton: false },
      ];
    return (
      <div className="flex w-110 flex-col items-start gap-3">
        <Button variant="secondary" size="md" onClick={next}>
          Next step
        </Button>
        <div className="self-stretch">
          <Alert {...states[step]!} title={states[step]!.title} />
        </div>
        <p className="text-body-md text-text-muted">The rest of the page moves with it.</p>
      </div>
    );
  },
};
