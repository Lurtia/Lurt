import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { BarChart } from './bar-chart';
import { month, revenue } from '../../../stories/chart-data';
import { ChartCard } from '../../../stories/chart-card';

const one = [{ key: 'revenue', label: 'Revenue' }];
const devices = [
  { key: 'desktop', label: 'Desktop' },
  { key: 'mobile', label: 'Mobile' },
  { key: 'tablet', label: 'Tablet' },
];
const traffic = [
  month(8, { desktop: 58, mobile: 31, tablet: 11 }),
  month(9, { desktop: 52, mobile: 36, tablet: 12 }),
  month(10, { desktop: 47, mobile: 44, tablet: 9 }),
  month(11, { desktop: 49, mobile: 40, tablet: 15 }),
];
const thousands = (value: number) => `$${(value * 1000).toLocaleString('en-US')}`;

const meta = {
  title: 'Data/BarChart',
  component: BarChart,
  args: {
    data: revenue,
    series: one,
    'aria-label': 'Revenue by month',
    orientation: 'vertical',
    stacked: false,
    formatValue: thousands,
    formatTick: String,
  },
  argTypes: {
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
    data: { control: false },
    series: { control: false },
    formatValue: { control: false },
    formatTick: { control: false },
    height: { control: 'number' },
  },
  render: (args) => (
    <ChartCard title="Revenue by month" description="Last 6 months, in thousands of dollars">
      <BarChart {...args} />
    </ChartCard>
  ),
} satisfies Meta<typeof BarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-4">
      <ChartCard title="Columns" description="One series, with the tooltip of October">
        <BarChart
          aria-label="Columns"
          data={revenue}
          series={one}
          formatValue={thousands}
          formatTick={String}
          defaultActiveIndex={3}
        />
      </ChartCard>
      <ChartCard title="Grouped" description="Visits by device">
        <BarChart aria-label="Grouped columns" data={traffic} series={devices} />
      </ChartCard>
      <ChartCard title="Stacked" description="Visits by device">
        <BarChart aria-label="Stacked columns" data={traffic} series={devices} stacked />
      </ChartCard>
      <ChartCard title="Bars" description="Open issues by assignee">
        <BarChart
          aria-label="Open issues by assignee"
          orientation="horizontal"
          categoryLabel="Assignee"
          categoryWidth={128}
          data={[
            { label: 'Anna Kowalska', values: { issues: 24 } },
            { label: 'Jan Nowak', values: { issues: 17 } },
            { label: 'Maria Wiśniewska', values: { issues: 9 } },
            { label: 'Unassigned', values: { issues: 4 } },
          ]}
          series={[{ key: 'issues', label: 'Issues' }]}
        />
      </ChartCard>
      <ChartCard title="Grouped bars" description="Visits by device">
        <BarChart
          aria-label="Grouped bars"
          orientation="horizontal"
          data={traffic}
          series={devices}
        />
      </ChartCard>
      <ChartCard title="Gains and losses" description="Stacked around zero">
        <BarChart
          aria-label="Gains and losses"
          stacked
          data={[
            month(0, { new: 14, lost: -6 }),
            month(1, { new: 18, lost: -9 }),
            month(2, { new: 9, lost: -12 }),
          ]}
          series={[
            { key: 'new', label: 'New' },
            { key: 'lost', label: 'Lost', color: 'var(--lurt-chart-2)' },
          ]}
        />
      </ChartCard>
    </div>
  ),
};

export const Empty: Story = {
  render: () => (
    <ChartCard title="Revenue by month">
      <BarChart aria-label="Revenue by month" data={[]} series={one} />
    </ChartCard>
  ),
};

/** Values, categories and series that come and go. */
export const ChangingData: Story = {
  render: () => <Changing />,
};

function Changing() {
  const [months, setMonths] = useState(4);
  const [shift, setShift] = useState(false);
  const [both, setBoth] = useState(false);
  const [lying, setLying] = useState(false);
  const data = Array.from({ length: months }, (_, index) =>
    month(index, {
      now: ((index * 17) % 23) + (shift ? 40 : 8),
      before: ((index * 11) % 19) + 6,
    }),
  );
  const series = [{ key: 'now', label: '2026' }, ...(both ? [{ key: 'before', label: '2025' }] : [])];
  return (
    <div className="flex w-134 max-w-full flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setShift(!shift)}>
          Values
        </Button>
        <Button variant="secondary" onClick={() => setMonths(months === 4 ? 7 : 4)}>
          Months
        </Button>
        <Button variant="secondary" onClick={() => setBoth(!both)}>
          Series
        </Button>
        <Button variant="secondary" onClick={() => setMonths(months ? 0 : 4)}>
          Clear
        </Button>
        <Button variant="secondary" onClick={() => setLying(!lying)}>
          Orientation
        </Button>
      </div>
      <ChartCard title="Sign-ups">
        <BarChart
          aria-label="Sign-ups"
          orientation={lying ? 'horizontal' : 'vertical'}
          data={data}
          series={series}
        />
      </ChartCard>
    </div>
  );
}

export const ManyCategories: Story = {
  render: () => (
    <ChartCard title="Visits by day" className="w-90">
      <BarChart
        aria-label="Visits by day"
        data={Array.from({ length: 30 }, (_, index) => ({
          label: `${index + 1} Dec`,
          values: { visits: ((index * 37) % 101) * 120 + 40 },
        }))}
        series={[{ key: 'visits', label: 'Visits' }]}
      />
    </ChartCard>
  ),
};

/**
 * A click tells which series was clicked. With the keys, Up and Down pick a
 * series of a column, and Left and Right one of a horizontal bar.
 */
export const Selectable: Story = {
  render: () => <Picking />,
};

function Picking() {
  const [picked, setPicked] = useState('nothing yet');
  const select = (datum: { label: string }, _: number, series: { label: string } | undefined) =>
    setPicked(`${series?.label ?? 'all'} in ${datum.label}`);
  return (
    <div className="flex w-134 max-w-full flex-col gap-3">
      <ChartCard title="Stacked" description="Visits by device">
        <BarChart
          aria-label="Stacked columns"
          data={traffic}
          series={devices}
          stacked
          onSelect={select}
        />
      </ChartCard>
      <ChartCard title="Grouped bars" description="Visits by device">
        <BarChart
          aria-label="Grouped bars"
          orientation="horizontal"
          data={traffic}
          series={devices}
          onSelect={select}
        />
      </ChartCard>
      <p data-testid="picked" role="status" className="text-body-sm text-text-muted">
        Picked: {picked}
      </p>
    </div>
  );
}

/**
 * With `height="fill"` a chart takes the room its card has left, and follows the
 * card as that changes.
 */
export const FillingACard: Story = {
  render: () => <Filling />,
};

function Filling() {
  const [tall, setTall] = useState(true);
  const [both, setBoth] = useState(false);
  return (
    <div className="flex w-272 max-w-full flex-col gap-3">
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => setTall(!tall)}>
          Height
        </Button>
        <Button variant="secondary" onClick={() => setBoth(!both)}>
          Series
        </Button>
      </div>
      <div data-testid="cards" className={`grid grid-cols-2 gap-4 ${tall ? 'h-120' : 'h-80'}`}>
        <ChartCard title="Columns" className="w-full">
          <BarChart
            aria-label="Columns"
            height="fill"
            data={traffic}
            series={devices.slice(0, both ? 2 : 1)}
          />
        </ChartCard>
        <ChartCard title="Bars" className="w-full">
          <BarChart
            aria-label="Bars"
            height="fill"
            orientation="horizontal"
            data={traffic}
            series={devices.slice(0, 1)}
          />
        </ChartCard>
      </div>
    </div>
  );
}
