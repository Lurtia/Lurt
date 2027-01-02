import type { Meta, StoryObj } from '@storybook/react-vite';
import { Download } from 'lucide-react';
import { useState } from 'react';

import { Card } from '../../data/card/card';
import { Button } from '../../forms/button/button';
import { Tooltip } from '../../overlays/tooltip/tooltip';
import { Heading } from './heading';
import { Text, type TextSize, type TextTone, type TextWeight } from './text';

const sizes: TextSize[] = ['xl', 'lg', 'md', 'sm', 'xs', '2xs'];
const weights: TextWeight[] = ['regular', 'medium', 'semibold'];
const tones: TextTone[] = [
  'default',
  'muted',
  'subtle',
  'accent',
  'success',
  'warning',
  'danger',
  'disabled',
];

const meta = {
  title: 'Typography/Text',
  component: Text,
  args: {
    size: 'xl',
    weight: 'regular',
    tone: 'default',
    children: 'Few borders, depth from shadows.',
  },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    weight: { control: 'inline-radio', options: weights },
    tone: { control: 'select', options: tones },
    children: { control: 'text' },
  },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => (
    <div className="grid grid-cols-[2rem_repeat(3,minmax(0,1fr))] items-center gap-x-4 gap-y-3 rounded-xl bg-surface p-6">
      <span />
      {weights.map((weight) => (
        <Text key={weight} size="xs" weight="semibold" tone="muted" className="capitalize">
          {weight}
        </Text>
      ))}
      {sizes.map((size) => (
        <div key={size} className="contents">
          <Text size="2xs" tone="muted" className="uppercase">
            {size}
          </Text>
          {weights.map((weight) => (
            <Text key={weight} size={size} weight={weight}>
              Few borders, depth from shadows.
            </Text>
          ))}
        </div>
      ))}
    </div>
  ),
};

export const Tones: Story = {
  render: () => (
    <div className="flex flex-wrap gap-x-8 gap-y-4 rounded-xl bg-surface p-6">
      {tones.map((tone) => (
        <div key={tone} className="flex flex-col gap-2">
          <Text size="xs" weight="semibold" tone="muted" className="capitalize">
            {tone}
          </Text>
          {/* Disabled text is exempt from the contrast rule, which axe learns here. */}
          <Text size="md" tone={tone} aria-disabled={tone === 'disabled' || undefined}>
            Saved two minutes ago
          </Text>
        </div>
      ))}
    </div>
  ),
};

const rows = [
  {
    href: '#report',
    title: 'Quarterly report, final version with all the comments',
    detail: 'Shared with the whole design team and two guests',
  },
  {
    href: '#notes',
    title: 'Notes from the onboarding interviews, second round',
    detail: 'Edited yesterday by Marek Nowak and Julia Kowalska',
  },
];

/** The page's examples: an article, a settings header and truncated lines. */
export const Examples: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8 rounded-xl bg-surface p-6">
      <Card className="w-130 max-w-full gap-3 p-8">
        <Text size="xs" tone="accent" className="text-overline-md">
          Guide · 6 min read
        </Text>
        <Heading level="display-xs" render={<h2 />}>
          Designing with fewer borders
        </Heading>
        <Text size="lg" tone="muted">
          A surface, a shadow and some space separate things better than a line around every box.
        </Text>
        <Heading level="h3">Start with depth</Heading>
        <Text size="md">
          Give the page one background and lift the things people act on. Two steps of shadow are
          usually enough, and both should follow the same light.
        </Text>
        <Heading level="h3">Then group by space</Heading>
        <Text size="md">
          Related things sit close together. Unrelated things get room. When the gap already says
          it, a divider only adds noise.
        </Text>
        <Text
          render={<pre />}
          className="rounded-md bg-row px-4 py-3 font-mono text-code-md whitespace-pre-wrap"
        >
          box-shadow: var(--elevation-2);
        </Text>
      </Card>
      <div className="flex w-90 max-w-full flex-col gap-8">
        <Card className="items-start gap-4 p-6">
          <Text tone="muted" className="text-overline-sm">
            Workspace
          </Text>
          <Heading level="h2">Billing</Heading>
          <Text size="sm" tone="muted">
            Invoices go to the owner on the first day of each month.
          </Text>
          <div className="flex flex-col gap-1">
            <Text className="text-display-sm">€ 240.00</Text>
            <Text size="sm" weight="medium" tone="success">
              Due 1 June 2027
            </Text>
          </div>
          <Button variant="soft" size="md" leadingIcon={<Download />}>
            Download invoice
          </Button>
        </Card>
        <Card className="p-6">
          <Heading level="h5" render={<h2 />}>
            Truncated lines
          </Heading>
          <ul className="flex flex-col gap-2">
            {rows.map((row) => (
              <li key={row.href}>
                <Tooltip label={`${row.title}. ${row.detail}`}>
                  <a
                    href={row.href}
                    className="block rounded-[16px] bg-row px-4 py-2.5 outline-hidden motion-state hover:bg-row-hover focus-visible:shadow-focus-accent"
                  >
                    <Text render={<span />} size="md" weight="medium" className="block truncate">
                      {row.title}
                    </Text>
                    <Text render={<span />} size="sm" tone="muted" className="block truncate">
                      {row.detail}
                    </Text>
                  </a>
                </Tooltip>
              </li>
            ))}
          </ul>
          <Text size="xs" tone="muted">
            One line keeps a list even. The full text stays one hover away.
          </Text>
        </Card>
      </div>
    </div>
  ),
};

/** Long text and a long word, in a narrow box. */
export const LongContent: Story = {
  render: () => (
    <div className="flex w-60 max-w-full flex-col gap-4 rounded-xl bg-surface p-6">
      <Text>
        A surface, a shadow and some space separate things better than a line around every box, and
        a paragraph wraps onto as many lines as it needs.
      </Text>
      <Text size="md">https://example.com/a/very/long/address/without/any/space/to/break/at</Text>
      <Text size="md" className="line-clamp-2">
        Two lines at most: the rest of this sentence is cut off with an ellipsis, however long the
        sentence goes on for.
      </Text>
      <Text size="md">{''}</Text>
    </div>
  ),
};

/** A tone, size or weight that changes eases into the next. */
export const Motion: Story = {
  render: function Motion() {
    const [changed, setChanged] = useState(false);
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <Button variant="secondary" onClick={() => setChanged((value) => !value)}>
          Change style
        </Button>
        <Text
          size={changed ? 'xl' : 'sm'}
          weight={changed ? 'semibold' : 'regular'}
          tone={changed ? 'accent' : 'default'}
          data-testid="text"
        >
          Saved two minutes ago
        </Text>
      </div>
    );
  },
};
