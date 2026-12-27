import type { Meta, StoryObj } from '@storybook/react-vite';
import { LayoutGrid, List, Monitor, Moon, Sun } from 'lucide-react';
import { useState } from 'react';

import { FigmaMatrix } from '../story-matrix';
import { Segment, SegmentedControl, type SegmentedControlSize } from './segmented-control';

const meta = {
  title: 'Navigation/SegmentedControl',
  component: SegmentedControl,
  args: { size: 'md', fullWidth: false, disabled: false, defaultValue: 'Week' },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

const periods = ['Day', 'Week', 'Month', 'Year'];

const Periods = ({ size, label }: { size?: SegmentedControlSize; label: string }) => (
  <SegmentedControl size={size} defaultValue="Week" aria-label={label}>
    {periods.map((period) => (
      <Segment key={period} value={period}>
        {period}
      </Segment>
    ))}
  </SegmentedControl>
);

export const Playground: Story = {
  render: (args) => (
    <SegmentedControl {...args} aria-label="Period">
      {periods.map((period) => (
        <Segment key={period} value={period}>
          {period}
        </Segment>
      ))}
    </SegmentedControl>
  ),
};

export const AllStates: Story = {
  parameters: { pseudo: { hover: ["[data-matrix='hover'] button"] } },
  render: () => (
    <FigmaMatrix
      title="Segment"
      columns={['Default', 'Hover', 'Active', 'Disabled']}
      rows={['state']}
      render={(_, state) => (
        <SegmentedControl
          aria-label={state}
          value={state === 'Active' ? 'Month' : ''}
          className="bg-transparent p-0"
        >
          <Segment value="Month" disabled={state === 'Disabled'}>
            Month
          </Segment>
        </SegmentedControl>
      )}
    />
  ),
};

export const Examples: Story = {
  render: function Render() {
    const [billing, setBilling] = useState('yearly');
    return (
      <div className="flex w-max items-start gap-12 rounded-xl bg-surface p-6">
        <div className="flex flex-col items-start gap-4">
          {(['sm', 'md', 'lg'] as const).map((size) => (
            <div key={size} className="flex flex-col items-start gap-4">
              <span className="text-body-xs-medium text-text-muted uppercase">{size}</span>
              <Periods size={size} label={`Period ${size}`} />
            </div>
          ))}
        </div>
        <div className="flex flex-col items-start gap-4">
          <span className="text-body-xs-medium text-text-muted">With icons</span>
          <SegmentedControl defaultValue="grid" aria-label="Layout">
            <Segment value="grid" icon={<LayoutGrid />}>
              Grid
            </Segment>
            <Segment value="list" icon={<List />}>
              List
            </Segment>
          </SegmentedControl>
          <span className="text-body-xs-medium text-text-muted">Icons only</span>
          <SegmentedControl defaultValue="light" aria-label="Theme">
            <Segment value="light" icon={<Sun />} aria-label="Light" />
            <Segment value="dark" icon={<Moon />} aria-label="Dark" />
            <Segment value="system" icon={<Monitor />} aria-label="System" />
          </SegmentedControl>
        </div>
        <div className="flex flex-col gap-4">
          <span className="text-body-xs-medium text-text-muted">Full width in a card</span>
          <div className="flex w-80 flex-col gap-4 rounded-xl bg-surface-raised p-5 shadow-soft-4">
            <SegmentedControl
              fullWidth
              value={billing}
              onValueChange={setBilling}
              aria-label="Billing"
            >
              <Segment value="monthly">Monthly</Segment>
              <Segment value="yearly">Yearly</Segment>
            </SegmentedControl>
            <p className="flex items-baseline gap-1.5">
              <span className="text-display-xs">{billing === 'yearly' ? '$96' : '$10'}</span>
              <span className="text-body-md text-text-muted">
                {billing === 'yearly' ? 'per year' : 'per month'}
              </span>
            </p>
            <p className="text-body-sm text-text-muted">Two months free compared to monthly.</p>
          </div>
        </div>
      </div>
    );
  },
};
