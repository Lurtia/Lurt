import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { Badge, type BadgeTone, type BadgeVariant } from './badge';

const variants: BadgeVariant[] = ['soft', 'solid', 'outline'];
const tones: BadgeTone[] = ['neutral', 'accent', 'success', 'warning', 'danger', 'info'];

const meta = {
  title: 'Data/Badge',
  component: Badge,
  args: { children: 'Badge', variant: 'soft', tone: 'neutral', dot: false },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    tone: { control: 'inline-radio', options: tones },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <section className="w-max max-w-full overflow-x-auto rounded-xl bg-surface p-6">
      <div className="grid grid-cols-[100px_repeat(6,86px)] items-center gap-y-7">
        <span />
        {tones.map((tone) => (
          <span key={tone} className="text-body-xs-semibold text-text-muted capitalize">
            {tone}
          </span>
        ))}
        {variants.map((variant) => (
          <div key={variant} className="contents">
            <span className="text-body-2xs text-text-muted capitalize">{variant}</span>
            {tones.map((tone) => (
              <div key={tone}>
                <Badge variant={variant} tone={tone}>
                  Badge
                </Badge>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex w-max max-w-full flex-wrap gap-3 rounded-xl bg-surface p-6">
      <Badge dot tone="success">
        Deployed
      </Badge>
      <Badge dot tone="warning">
        Pending
      </Badge>
      <Badge dot tone="danger">
        Failed
      </Badge>
      <Badge dot tone="info">
        Building
      </Badge>
      <Badge dot>Draft</Badge>
      <Badge dot tone="accent">
        New
      </Badge>
    </div>
  ),
};

const statuses = [
  { label: 'Pending', tone: 'warning', dot: true },
  { label: 'Building', tone: 'info', dot: true },
  { label: 'Deployed to production', tone: 'success', dot: false },
] as const;

const long = 'Deployed to production in the Frankfurt region after three retries';

/** In a narrow place a long label ends in an ellipsis; the badge stays a pill. */
export const LongLabel: Story = {
  render: function Render() {
    const [isLong, setLong] = useState(true);
    return (
      <div className="flex w-90 max-w-full flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <Button variant="secondary" onClick={() => setLong(!isLong)}>
          Toggle the long label
        </Button>
        <Badge data-testid="badge" dot tone="success">
          {isLong ? long : 'Deployed'}
        </Badge>
      </div>
    );
  },
};

/** Empty, one letter, numbers, elements, an icon and a word with nowhere to break. */
export const Content: Story = {
  render: () => (
    <div className="flex w-90 max-w-full flex-col items-start gap-3 rounded-xl bg-surface p-6">
      <Badge data-testid="empty">{''}</Badge>
      <Badge data-testid="empty-dot" dot tone="success">
        {''}
      </Badge>
      <Badge data-testid="letter">A</Badge>
      <Badge data-testid="number" tone="accent">
        {0}
      </Badge>
      <Badge data-testid="elements">
        <strong>3</strong> seats
      </Badge>
      <Badge data-testid="icon" tone="success">
        <Check aria-hidden className="size-3" /> Verified
      </Badge>
      <Badge data-testid="word" variant="outline" tone="danger">
        Donaudampfschifffahrtsgesellschaftskapitaensmuetzenhalterung
      </Badge>
      <p className="text-body-sm text-text">
        In a line of text <Badge data-testid="inline">Draft</Badge> it shares the baseline.
      </p>
      <div className="flex flex-wrap gap-1">
        {Array.from({ length: 200 }, (_, index) => (
          <Badge key={index}>{index + 1}</Badge>
        ))}
      </div>
    </div>
  ),
};

/** An icon and elements cross-fade like text when what they read changes. */
export const ElementLabel: Story = {
  render: function Render() {
    const [failed, setFailed] = useState(false);
    return (
      <div className="flex w-max max-w-full flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <Button variant="secondary" onClick={() => setFailed(!failed)}>
          Toggle the result
        </Button>
        <Badge data-testid="badge" tone={failed ? 'danger' : 'success'}>
          {failed ? (
            <>
              <X aria-hidden className="size-3" /> Failed to verify
            </>
          ) : (
            <>
              <Check aria-hidden className="size-3" /> Verified
            </>
          )}
        </Badge>
      </div>
    );
  },
};

// Colours of the user's own, as the labels of an issue tracker have them.
const labels = [
  { name: 'Design', color: '#d946ef' },
  { name: 'Backend', color: '#0ea5e9' },
  { name: 'Customer request', color: '#f97316' },
];

/** A dot in a colour the user picked, which is not one of the tones. */
export const CustomDot: Story = {
  render: function Render() {
    const [shown, setShown] = useState(true);
    return (
      <div className="flex w-max max-w-full flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <Button variant="secondary" aria-pressed={shown} onClick={() => setShown(!shown)}>
          Show colours
        </Button>
        <div className="flex gap-1.5">
          {labels.map(({ name, color }) => (
            <Badge
              key={name}
              data-testid={name}
              variant="outline"
              {...(shown ? { dotColor: color } : {})}
            >
              {name}
            </Badge>
          ))}
        </div>
      </div>
    );
  },
};

/** The label cross-fades, the width and colours ease, the dot slides in and out. */
export const Motion: Story = {
  render: function Render() {
    const [index, setIndex] = useState(0);
    const [style, setStyle] = useState(0);
    const [dotToggled, setDotToggled] = useState(false);
    const status = statuses[index % statuses.length]!;
    return (
      <div className="flex w-max max-w-full flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setIndex(index + 1)}>
            Next status
          </Button>
          <Button variant="secondary" onClick={() => setDotToggled(!dotToggled)}>
            Toggle dot
          </Button>
          <Button variant="secondary" onClick={() => setStyle(style + 1)}>
            Next style
          </Button>
        </div>
        <p className="text-body-sm text-text">
          Build{' '}
          <Badge
            data-testid="badge"
            variant={variants[style % variants.length]}
            tone={status.tone}
            dot={status.dot !== dotToggled}
          >
            {status.label}
          </Badge>{' '}
          today
        </p>
      </div>
    );
  },
};
