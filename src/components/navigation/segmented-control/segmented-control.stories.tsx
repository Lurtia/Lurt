import type { Meta, StoryObj } from '@storybook/react-vite';
import { LayoutGrid, List, Monitor, Moon, Sun } from 'lucide-react';
import { useState, type FormEvent } from 'react';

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


export const Disabled: Story = {
  render: () => (
    <div className="flex w-max flex-col items-start gap-4">
      <SegmentedControl disabled defaultValue="Week" aria-label="Disabled control">
        {periods.map((period) => (
          <Segment key={period} value={period}>
            {period}
          </Segment>
        ))}
      </SegmentedControl>
      <SegmentedControl defaultValue="Week" aria-label="Disabled segment">
        {periods.map((period) => (
          <Segment key={period} value={period} disabled={period === 'Month'}>
            {period}
          </Segment>
        ))}
      </SegmentedControl>
      <SegmentedControl defaultValue="Month" aria-label="Disabled selection">
        {periods.map((period) => (
          <Segment key={period} value={period} disabled={period === 'Month'}>
            {period}
          </Segment>
        ))}
      </SegmentedControl>
    </div>
  ),
};

const long = ['Billed every month', 'Billed once a year', 'Pay only for what you use'];

export const LongContent: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      <SegmentedControl defaultValue={long[0]} aria-label="Long labels">
        {long.map((label) => (
          <Segment key={label} value={label}>
            {label}
          </Segment>
        ))}
      </SegmentedControl>
      <div className="w-60 max-w-full">
        <SegmentedControl fullWidth defaultValue={long[0]} aria-label="Narrow and full width">
          {long.map((label) => (
            <Segment key={label} value={label}>
              {label}
            </Segment>
          ))}
        </SegmentedControl>
      </div>
      <SegmentedControl defaultValue="short" aria-label="One very long word">
        <Segment value="short">Short</Segment>
        <Segment value="long">{'Donaudampfschifffahrtsgesellschaft'.repeat(2)}</Segment>
      </SegmentedControl>
      <SegmentedControl defaultValue="1" aria-label="Many segments">
        {Array.from({ length: 40 }, (_, index) => String(index + 1)).map((day) => (
          <Segment key={day} value={day}>
            {day}
          </Segment>
        ))}
      </SegmentedControl>
      <SegmentedControl defaultValue="only" aria-label="One segment">
        <Segment value="only">Only</Segment>
      </SegmentedControl>
      <SegmentedControl defaultValue="empty" aria-label="Empty label">
        <Segment value="empty" aria-label="Nothing" />
        <Segment value="full">Something</Segment>
      </SegmentedControl>
      <SegmentedControl aria-label="No segments" />
    </div>
  ),
};

export const Motion: Story = {
  render: function Render() {
    const [value, setValue] = useState('');
    const [extra, setExtra] = useState(false);
    const [long, setLong] = useState(false);
    const [narrow, setNarrow] = useState(false);
    const [hidden, setHidden] = useState(false);
    const [custom, setCustom] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const control = 'cursor-pointer rounded-full bg-surface-raised px-3 py-1 text-label-sm';
    return (
      <div className="flex flex-col items-start gap-4">
        <div className="flex flex-wrap gap-2">
          {['Day', 'Year', 'None'].map((next) => (
            <button
              key={next}
              type="button"
              className={control}
              onClick={() => setValue(next === 'None' ? '' : next)}
            >
              Set {next}
            </button>
          ))}
          <button type="button" className={control} onClick={() => setExtra((on) => !on)}>
            Toggle first segment
          </button>
          <button type="button" className={control} onClick={() => setLong((on) => !on)}>
            Toggle long label
          </button>
          <button type="button" className={control} onClick={() => setNarrow((on) => !on)}>
            Toggle width
          </button>
          <button type="button" className={control} onClick={() => setHidden((on) => !on)}>
            Toggle display
          </button>
          <button
            type="button"
            className={control}
            onClick={() => {
              setCustom((on) => !on);
              setValue(custom ? 'Day' : 'Custom');
            }}
          >
            Toggle custom range
          </button>
          <button type="button" className={control} onClick={() => setLoaded((on) => !on)}>
            Toggle loaded
          </button>
        </div>
        <div className={narrow ? 'w-80' : 'w-120'} hidden={hidden}>
          <SegmentedControl fullWidth value={value} onValueChange={setValue} aria-label="Full">
            {extra ? <Segment value="Hour">Hour</Segment> : null}
            {periods.map((period) => (
              <Segment key={period} value={period}>
                {period}
              </Segment>
            ))}
            {custom ? <Segment value="Custom">Custom</Segment> : null}
          </SegmentedControl>
        </div>
        <div hidden={hidden}>
          <SegmentedControl defaultValue="Week" aria-label="Hug">
            {extra ? <Segment value="Hour">Hour</Segment> : null}
            {periods.map((period) => (
              <Segment key={period} value={period}>
                {long && period === 'Week' ? 'This whole week' : period}
              </Segment>
            ))}
          </SegmentedControl>
        </div>
        <SegmentedControl defaultValue="Week" aria-label="Loaded">
          {loaded
            ? periods.map((period) => (
                <Segment key={period} value={period}>
                  {period}
                </Segment>
              ))
            : null}
        </SegmentedControl>
      </div>
    );
  },
};

export const InAForm: Story = {
  render: function Render() {
    const [sent, setSent] = useState('');
    const submit = (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setSent(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
    };
    const button = 'cursor-pointer rounded-full bg-surface-raised px-3 py-1 text-label-sm';
    return (
      <form className="flex flex-col items-start gap-4" onSubmit={submit}>
        <SegmentedControl name="period" defaultValue="week" aria-label="Period">
          <Segment value="day">Day</Segment>
          <Segment value="week">Week</Segment>
        </SegmentedControl>
        <SegmentedControl name="plan" required aria-label="Plan">
          <Segment value="free">Free</Segment>
          <Segment value="pro">Pro</Segment>
        </SegmentedControl>
        <div className="flex gap-2">
          <button type="submit" className={button}>
            Send
          </button>
          <button type="reset" className={button}>
            Reset
          </button>
        </div>
        <output className="text-body-sm">{sent}</output>
      </form>
    );
  },
};
