import type { Meta, StoryObj } from '@storybook/react-vite';
import { Plus } from 'lucide-react';
import { Fragment, useState } from 'react';

import { Avatar } from '../../data/avatar/avatar';
import { Badge } from '../../data/badge/badge';
import { Card } from '../../data/card/card';
import { Button } from '../../forms/button/button';
import { Container } from '../container/container';
import { Stack } from '../stack/stack';
import { Grid, type GridColumns, type GridGap } from './grid';

const columnCounts: GridColumns[] = [1, 2, 3, 4, 6, 12];
const gaps: GridGap[] = [8, 16, 24];

/** The placeholder of the Figma page. */
const cells = (count: number) =>
  Array.from({ length: count }, (_, index) => (
    <div key={index} className="h-10 rounded-md bg-neutral-soft" />
  ));

const meta = {
  title: 'Layout/Grid',
  component: Grid,
  args: { columns: 1, gap: 8 },
  argTypes: {
    columns: { control: 'inline-radio', options: columnCounts },
    gap: { control: 'inline-radio', options: gaps },
  },
  render: (args) => (
    <div className="w-102 max-w-full rounded-xl bg-surface p-6">
      <Grid {...args} data-testid="grid">
        {cells(Math.max(2, 2 * (typeof args.columns === 'number' ? args.columns : 1)))}
      </Grid>
    </div>
  ),
} satisfies Meta<typeof Grid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="max-w-full overflow-x-auto rounded-xl bg-surface p-6" tabIndex={0}>
      <div className="grid w-max grid-cols-[48px_repeat(3,360px)] items-center gap-x-10 gap-y-8">
        <span />
        {gaps.map((gap) => (
          <span key={gap} className="text-center text-body-xs-semibold text-text-muted">
            Gap {gap}
          </span>
        ))}
        {columnCounts.map((columns) => (
          <Fragment key={columns}>
            <span className="text-body-2xs text-text-muted">{columns} col</span>
            {gaps.map((gap) => (
              <Grid key={gap} data-testid={`${columns}-${gap}`} columns={columns} gap={gap}>
                {cells(Math.max(2, 2 * columns))}
              </Grid>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  ),
};

/** One column on a phone, two from `sm`, four from `lg`. */
export const Responsive: Story = {
  render: () => (
    <Grid data-testid="grid" columns={{ base: 1, sm: 2, lg: 4 }} gap={16}>
      {cells(8)}
    </Grid>
  ),
};

const stats = [
  { label: 'Active users', value: '12,480', change: '↑ 12%', tone: 'success' },
  { label: 'Revenue', value: '€ 48.2k', change: '↑ 12%', tone: 'success' },
  { label: 'Churn', value: '2.1%', change: '↓ 4%', tone: 'danger' },
  { label: 'Open tickets', value: '36', change: '→ 0%', tone: 'neutral' },
] as const;

const bars = ['h-14', 'h-20', 'h-18', 'h-26', 'h-24', 'h-32', 'h-38', 'h-30', 'h-22', 'h-28'];

const activity = [
  ['AK', 'Anna invited Piotr'],
  ['MN', 'Marek closed 4 tickets'],
  ['JS', 'Julia shipped 2.4'],
];

/** The example of the Figma page, built from the three layout primitives. */
export const Dashboard: Story = {
  render: () => (
    <Container size="lg" className="max-w-252 rounded-2xl bg-bg py-6">
      <Stack gap={16}>
        <Stack orientation="horizontal" gap={8} align="center" justify="between">
          <h2 className="text-heading-h3">Overview</h2>
          <Stack orientation="horizontal" gap={8}>
            <Button variant="ghost">Export</Button>
            <Button leadingIcon={<Plus />}>New report</Button>
          </Stack>
        </Stack>
        <Grid render={<ul />} columns={{ base: 1, sm: 2, lg: 4 }} gap={16}>
          {stats.map((stat) => (
            <Card key={stat.label} render={<li />} variant="soft" className="shadow-soft-4">
              <span className="text-body-xs text-text-muted">{stat.label}</span>
              <span className="text-display-xs">{stat.value}</span>
              <Stack orientation="horizontal" gap={8} align="center">
                <Badge tone={stat.tone}>{stat.change}</Badge>
                <span className="text-body-2xs text-text-muted">vs last month</span>
              </Stack>
            </Card>
          ))}
        </Grid>
        <Stack orientation="horizontal" gap={16} align="stretch">
          <Card className="min-w-0 flex-[1_1_39.5rem] gap-4 p-6">
            <h3 className="text-heading-h5">Signups per week</h3>
            <Stack orientation="horizontal" gap={12} align="end" justify="between" wrap={false}>
              {bars.map((height, index) => (
                <div
                  key={index}
                  className={`w-9 rounded-md ${index === 6 ? 'bg-accent' : 'bg-neutral-soft'} ${height}`}
                />
              ))}
            </Stack>
          </Card>
          <Card className="flex-[1_1_19.5rem] gap-4 p-6">
            <h3 className="text-heading-h5">Activity</h3>
            <Stack render={<ul />} className="gap-0.5">
              {activity.map(([initials, text]) => (
                <Stack
                  key={initials}
                  render={<li />}
                  orientation="horizontal"
                  align="center"
                  wrap={false}
                  className="min-h-10 gap-2.5 rounded-full bg-row ps-2 pe-3"
                >
                  <Avatar size="sm" initials={initials} color="blue" aria-hidden />
                  <span className="min-w-0 text-body-sm">{text}</span>
                </Stack>
              ))}
            </Stack>
          </Card>
        </Stack>
      </Stack>
    </Container>
  ),
};

export const LongContent: Story = {
  render: () => (
    <Stack gap={16} className="w-90 max-w-full rounded-xl bg-surface p-6">
      <Grid data-testid="words" columns={3} gap={8}>
        {['Short', 'Pneumonoultramicroscopicsilicovolcanoconiosis', 'A few words in a cell'].map(
          (text) => (
            <div key={text} className="rounded-md bg-row p-2 text-body-sm">
              {text}
            </div>
          ),
        )}
      </Grid>
      <Grid data-testid="many" columns={6} gap={8}>
        {cells(300)}
      </Grid>
      <Grid data-testid="one" columns={4}>
        {cells(1)}
      </Grid>
      <Grid data-testid="empty" columns={4} />
    </Stack>
  ),
};

function GapDemo() {
  const [gap, setGap] = useState<GridGap>(8);
  return (
    <Stack gap={16} className="w-102 max-w-full rounded-xl bg-surface p-6">
      <Stack orientation="horizontal" gap={8}>
        {gaps.map((value) => (
          <Button key={value} variant="ghost" onClick={() => setGap(value)}>
            Gap {value}
          </Button>
        ))}
      </Stack>
      <Grid data-testid="grid" columns={3} gap={gap}>
        {cells(9)}
      </Grid>
    </Stack>
  );
}

/** A new gap eases into place. */
export const ChangingGap: Story = { render: () => <GapDemo /> };
