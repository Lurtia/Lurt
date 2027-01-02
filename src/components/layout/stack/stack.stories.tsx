import type { Meta, StoryObj } from '@storybook/react-vite';
import { Plus } from 'lucide-react';
import { Fragment, useState } from 'react';

import { Alert } from '../../feedback/alert/alert';
import { Button } from '../../forms/button/button';
import { TextField } from '../../forms/text-field/text-field';
import { Presence } from '../../../lib/presence';
import {
  Stack,
  type StackAlign,
  type StackOrientation,
  type StackGap,
  type StackJustify,
} from './stack';

const directions: StackOrientation[] = ['vertical', 'horizontal'];
const gaps: StackGap[] = [4, 8, 12, 16, 24, 32];
const aligns: StackAlign[] = ['start', 'center', 'end', 'stretch'];
const justifications: StackJustify[] = ['start', 'center', 'between'];

/** The placeholder of the Figma page. */
const Slot = ({ className }: { className: string }) => (
  <div className={`shrink-0 rounded-lg bg-neutral-soft ${className}`} />
);

const meta = {
  title: 'Layout/Stack',
  component: Stack,
  args: { orientation: 'vertical', gap: 4, justify: 'start', wrap: true },
  argTypes: {
    orientation: { control: 'inline-radio', options: directions },
    gap: { control: 'inline-radio', options: gaps },
    align: { control: 'inline-radio', options: aligns },
    justify: { control: 'inline-radio', options: justifications },
    wrap: { control: 'boolean' },
  },
  render: (args) => (
    <div className="w-120 max-w-full rounded-xl bg-surface p-6">
      <Stack {...args} data-testid="stack" className="min-h-30">
        {['first', 'second', 'third'].map((name) => (
          <Slot key={name} className={args.orientation === 'horizontal' ? 'size-12' : 'h-8 w-30'} />
        ))}
      </Stack>
    </div>
  ),
} satisfies Meta<typeof Stack>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="max-w-full overflow-x-auto rounded-xl bg-surface p-6" tabIndex={0}>
      <div className="grid w-max grid-cols-[80px_repeat(6,224px)] items-center justify-items-center gap-y-8">
        <span />
        {gaps.map((gap) => (
          <span key={gap} className="text-body-xs-semibold text-text-muted">
            {gap}
          </span>
        ))}
        {directions.map((direction) => (
          <Fragment key={direction}>
            <span className="text-body-2xs text-text-muted capitalize">{direction}</span>
            {gaps.map((gap) => (
              <Stack
                key={gap}
                data-testid={`${direction}-${gap}`}
                orientation={direction}
                gap={gap}
                align="start"
              >
                {[1, 2, 3].map((slot) => (
                  <Slot
                    key={slot}
                    className={direction === 'horizontal' ? 'size-12' : 'h-8 w-30'}
                  />
                ))}
              </Stack>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  ),
};

const alignments: [string, StackAlign, StackJustify][] = [
  ['Align start', 'start', 'start'],
  ['Align center', 'center', 'start'],
  ['Align end', 'end', 'start'],
  ['Justify center', 'center', 'center'],
  ['Space between', 'center', 'between'],
];

export const Alignment: Story = {
  render: () => (
    <Stack orientation="horizontal" gap={24} className="rounded-xl bg-surface p-6">
      {alignments.map(([name, align, justify]) => (
        <Stack key={name} gap={8} align="center" className="w-50 max-w-full">
          <Stack
            data-testid={name}
            orientation="horizontal"
            gap={8}
            align={align}
            justify={justify}
            className="h-30 w-full rounded-xl bg-bg p-3"
          >
            <Slot className="h-6 w-8" />
            <Slot className="h-10 w-8" />
            <Slot className="size-8" />
          </Stack>
          <span className="text-body-xs-medium text-text-muted">{name}</span>
        </Stack>
      ))}
    </Stack>
  ),
};

export const Examples: Story = {
  render: () => (
    <Stack gap={24} className="w-150 max-w-full rounded-2xl bg-surface p-6">
      <Stack
        render={<header />}
        data-testid="header"
        orientation="horizontal"
        gap={8}
        align="center"
        justify="between"
      >
        <h2 className="text-heading-h3">Overview</h2>
        <Stack orientation="horizontal" gap={8}>
          <Button variant="ghost">Export</Button>
          <Button leadingIcon={<Plus />}>New report</Button>
        </Stack>
      </Stack>
      <Stack render={<form onSubmit={(event) => event.preventDefault()} />} gap={16}>
        <TextField label="Name" name="name" />
        <TextField label="Email" name="email" type="email" />
        <Stack orientation="horizontal" gap={8}>
          <Button type="submit">Save</Button>
          <Button type="reset" variant="ghost">
            Reset
          </Button>
        </Stack>
      </Stack>
    </Stack>
  ),
};

const unbroken = 'Pneumonoultramicroscopicsilicovolcanoconiosis'.repeat(2);

export const LongContent: Story = {
  render: () => (
    <Stack gap={16} className="w-90 max-w-full rounded-xl bg-surface p-6">
      <Stack data-testid="column" gap={8} align="start">
        <span>{unbroken}</span>
        <span>A sentence that is long enough to need more than the one line it has here.</span>
      </Stack>
      <Stack data-testid="row" orientation="horizontal" gap={8}>
        <span className="rounded-full bg-row px-3">{unbroken}</span>
        {Array.from({ length: 40 }, (_, index) => (
          <span key={index} className="rounded-full bg-row px-3">
            Item {index + 1}
          </span>
        ))}
      </Stack>
      <Stack data-testid="beside" orientation="horizontal" gap={12} align="center">
        <Slot className="size-12" />
        <span className="flex-1">
          Text beside a picture shrinks and wraps inside its own column when it takes the rest of
          the row.
        </span>
      </Stack>
      <Stack data-testid="empty" />
    </Stack>
  ),
};

function GapDemo({ direction }: { direction: StackOrientation }) {
  const [gap, setGap] = useState<StackGap>(4);
  return (
    <Stack gap={16} align="start">
      <Stack orientation="horizontal" gap={8}>
        {gaps.map((value) => (
          <Button key={value} variant="ghost" onClick={() => setGap(value)}>
            Gap {value}
          </Button>
        ))}
      </Stack>
      <Stack data-testid={direction} orientation={direction} gap={gap}>
        {[1, 2, 3].map((slot) => (
          <Slot key={slot} className={direction === 'horizontal' ? 'size-12' : 'h-8 w-30'} />
        ))}
      </Stack>
    </Stack>
  );
}

/** A new gap eases into place. */
export const ChangingGap: Story = {
  render: () => (
    <Stack gap={32} className="rounded-xl bg-surface p-6">
      <GapDemo direction="horizontal" />
    </Stack>
  ),
};

export const ChangingGapInAColumn: Story = {
  render: () => (
    <Stack gap={32} className="rounded-xl bg-surface p-6">
      <GapDemo direction="vertical" />
    </Stack>
  ),
};

/** An item that folds shut takes its gap with it, so nothing jumps after it. */
export const DismissingAnItem: Story = {
  render: () => (
    <Stack gap={24} className="w-110 max-w-full rounded-xl bg-surface p-6">
      <Alert title="First message" description="Dismiss me." appear={false} />
      <Alert title="Second message" description="Or me." appear={false} />
      <p data-testid="after" className="text-body-md">
        What follows moves up smoothly.
      </p>
    </Stack>
  ),
};

function FoldingDemo() {
  const [present, setPresent] = useState(true);
  return (
    <Stack gap={16} align="start" className="rounded-xl bg-surface p-6">
      <Button variant="ghost" onClick={() => setPresent((shown) => !shown)}>
        Toggle the middle item
      </Button>
      <Stack orientation="horizontal" gap={16}>
        <Slot className="size-12" />
        <Presence present={present}>
          <div className="size-12 shrink-0 rounded-lg bg-neutral-soft motion-collapse-x" />
        </Presence>
        <div data-testid="after" className="size-12 rounded-lg bg-neutral-soft" />
      </Stack>
    </Stack>
  );
}

/** The same along a row, for an item with `motion-collapse-x`. */
export const FoldingAnItemInARow: Story = { render: () => <FoldingDemo /> };
