import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { burnUp, burnUpSeries, signUps, signUpSeries } from '../../../stories/chart-data';
import { LineChart } from './line-chart';
import { ChartCard } from '../../../stories/chart-card';

const withArea = [{ ...signUpSeries[0]!, area: true }, signUpSeries[1]!];

const meta = {
  title: 'Data/LineChart',
  component: LineChart,
  args: { data: signUps, series: withArea, 'aria-label': 'Sign-ups', zero: true },
  argTypes: {
    data: { control: false },
    series: { control: false },
    height: { control: 'number' },
  },
  render: (args) => (
    <ChartCard title="Sign-ups" description="This year against last year" className="w-272">
      <LineChart {...args} />
    </ChartCard>
  ),
} satisfies Meta<typeof LineChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-4">
      <ChartCard title="Sign-ups" description="With the tooltip of September" className="w-272">
        <LineChart aria-label="Sign-ups" data={signUps} series={withArea} defaultActiveIndex={8} />
      </ChartCard>
      <ChartCard title="Cycle progress" description="Points at the end of each day">
        <LineChart
          aria-label="Cycle progress"
          categoryLabel="Day"
          data={burnUp}
          series={burnUpSeries}
        />
      </ChartCard>
      <ChartCard title="Response time" description="Median, in milliseconds">
        <LineChart
          aria-label="Response time"
          zero={false}
          references={[{ value: 250, label: 'Target' }]}
          data={[310, 290, null, 260, 240, 265, 230].map((value, index) => ({
            label: `W${index + 1}`,
            title: `Week ${index + 1}`,
            values: { time: value },
          }))}
          series={[{ key: 'time', label: 'Response time' }]}
        />
      </ChartCard>
    </div>
  ),
};

export const Empty: Story = {
  render: () => (
    <ChartCard title="Sign-ups">
      <LineChart aria-label="Sign-ups" data={[]} series={signUpSeries} />
    </ChartCard>
  ),
};

/** Days that pass, values that move and a series that joins. */
export const ChangingData: Story = {
  render: () => <Changing />,
};

function Changing() {
  const [days, setDays] = useState(6);
  const [high, setHigh] = useState(false);
  const [both, setBoth] = useState(false);
  const [cleared, setCleared] = useState(false);
  const data = Array.from({ length: 10 }, (_, index) => ({
    label: `${index + 1}`,
    title: `Day ${index + 1}`,
    values: {
      done: index < days ? index * (high ? 7 : 3) + (index % 2) * 2 : null,
      scope: index < days ? 30 : null,
    },
  }));
  const series = [
    { key: 'done', label: 'Completed', area: true },
    ...(both ? [{ key: 'scope', label: 'Scope' }] : []),
  ];
  return (
    <div className="flex w-134 max-w-full flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setDays(days === 6 ? 10 : 6)}>
          Days
        </Button>
        <Button variant="secondary" onClick={() => setHigh(!high)}>
          Values
        </Button>
        <Button variant="secondary" onClick={() => setBoth(!both)}>
          Series
        </Button>
        <Button variant="secondary" onClick={() => setCleared(!cleared)}>
          Clear
        </Button>
      </div>
      <ChartCard title="Progress">
        <LineChart aria-label="Progress" data={cleared ? [] : data} series={series} />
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
      <ChartCard title="Sign-ups" className={tall ? 'h-120 w-full' : 'h-80 w-full'}>
        <LineChart aria-label="Sign-ups" height="fill" data={signUps} series={withArea} />
      </ChartCard>
    </div>
  );
}
