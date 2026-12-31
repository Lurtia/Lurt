import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { ScatterChart, type ScatterPoint } from './scatter-chart';
import { ChartCard } from '../../../stories/chart-card';

const day = (value: number) => `${value} Dec`;
const days = (value: number) => `${value} d`;

const issues: ScatterPoint[] = Array.from({ length: 36 }, (_, index) => ({
  key: `WEB-${index + 1}`,
  label: `WEB-${index + 1}`,
  x: 1 + ((index * 11) % 28),
  y: 1 + ((index * index * 3 + index) % 17),
  series: index % 3 === 0 ? 'bug' : 'feature',
}));

const kinds = [
  { key: 'feature', label: 'Feature' },
  { key: 'bug', label: 'Bug' },
];

const references = [
  { value: 7, label: 'Median' },
  { value: 13, label: '75th percentile' },
];

const meta = {
  title: 'Data/ScatterChart',
  component: ScatterChart,
  args: {
    points: issues,
    'aria-label': 'Cycle time',
    xLabel: 'Done on',
    yLabel: 'Cycle time',
    formatX: day,
    formatValue: days,
    zero: true,
  },
  argTypes: {
    points: { control: false },
    formatX: { control: false },
    formatValue: { control: false },
    height: { control: 'number' },
  },
  render: (args) => (
    <ChartCard title="Cycle time" description="One dot per finished issue" className="w-272">
      <ScatterChart {...args} />
    </ChartCard>
  ),
} satisfies Meta<typeof ScatterChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-4">
      <ChartCard title="One series" description="With a tooltip">
        <ScatterChart
          aria-label="Cycle time"
          points={issues}
          xLabel="Done on"
          yLabel="Cycle time"
          formatX={day}
          formatValue={days}
          defaultActiveIndex={4}
        />
      </ChartCard>
      <ChartCard title="By kind" description="With the median and the 75th percentile">
        <ScatterChart
          aria-label="Cycle time by kind"
          points={issues}
          series={kinds}
          references={references}
          xLabel="Done on"
          yLabel="Cycle time"
          formatX={day}
          formatValue={days}
          xTicks={[1, 14, 28]}
        />
      </ChartCard>
    </div>
  ),
};

export const Empty: Story = {
  render: () => (
    <ChartCard title="Cycle time">
      <ScatterChart aria-label="Cycle time" points={[]} />
    </ChartCard>
  ),
};

/** Dots that move, join and leave. */
export const ChangingData: Story = {
  render: () => <Changing />,
};

function Changing() {
  const [moved, setMoved] = useState(false);
  const [few, setFew] = useState(false);
  const [cleared, setCleared] = useState(false);
  const points = issues
    .slice(0, few ? 8 : 16)
    .map((point) => ({ ...point, y: moved ? 18 - point.y : point.y }));
  return (
    <div className="flex w-134 max-w-full flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setMoved(!moved)}>
          Values
        </Button>
        <Button variant="secondary" onClick={() => setFew(!few)}>
          Points
        </Button>
        <Button variant="secondary" onClick={() => setCleared(!cleared)}>
          Clear
        </Button>
      </div>
      <ChartCard title="Cycle time">
        <ScatterChart aria-label="Cycle time" points={cleared ? [] : points} />
      </ChartCard>
    </div>
  );
}

/** With `height="fill"` the chart takes the room its card has left. */
export const FillingACard: Story = {
  render: () => <Filling />,
};

function Filling() {
  const [tall, setTall] = useState(true);
  return (
    <div className="flex w-134 max-w-full flex-col gap-3">
      <Button variant="secondary" className="self-start" onClick={() => setTall(!tall)}>
        Height
      </Button>
      <ChartCard title="Cycle time" className={tall ? 'h-120 w-full' : 'h-80 w-full'}>
        <ScatterChart aria-label="Cycle time" height="fill" points={issues} />
      </ChartCard>
    </div>
  );
}
