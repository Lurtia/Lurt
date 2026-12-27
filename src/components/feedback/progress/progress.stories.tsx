import type { Meta, StoryObj } from '@storybook/react-vite';
import { File } from 'lucide-react';
import { Fragment, useState } from 'react';

import { Button } from '../../forms/button';
import { ProgressBar } from './progress-bar';
import { ProgressCircle } from './progress-circle';
import type { ProgressTone } from './tones';

const tones: ProgressTone[] = ['accent', 'success', 'warning', 'danger'];
const values = [0, 25, 50, 75, 100];

const meta = {
  title: 'Feedback/Progress',
  component: ProgressBar,
  args: { value: 50, tone: 'accent', 'aria-label': 'Progress' },
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 100 } },
    tone: { control: 'inline-radio', options: tones },
  },
} satisfies Meta<typeof ProgressBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <div className="flex w-80 flex-col items-center gap-6">
      <ProgressBar {...args} />
      <ProgressCircle value={args.value} tone={args.tone} aria-label="Progress" />
    </div>
  ),
};

export const Bar: Story = {
  render: () => (
    <div className="grid w-max grid-cols-[100px_repeat(5,200px)] items-center gap-x-8 gap-y-7 rounded-xl bg-surface p-6">
      <span />
      {values.map((value) => (
        <span key={value} className="text-body-xs-semibold text-text-muted">
          {value}
        </span>
      ))}
      {tones.map((tone) => (
        <Fragment key={tone}>
          <span className="text-body-2xs text-text-muted capitalize">{tone}</span>
          {values.map((value) => (
            <ProgressBar key={value} tone={tone} value={value} aria-label={`${tone} ${value}`} />
          ))}
        </Fragment>
      ))}
    </div>
  ),
};

export const Circle: Story = {
  render: () => (
    <div className="flex w-max gap-12 rounded-xl bg-surface p-6">
      {values.map((value) => (
        <ProgressCircle key={value} value={value} aria-label={`${value}%`} />
      ))}
    </div>
  ),
};

const files = [
  { name: 'design-system.fig', value: 100, tone: 'success', status: 'Done', color: 'text-success' },
  { name: 'brand-video.mp4', value: 64, tone: 'accent', status: '64%', color: 'text-text-muted' },
  { name: 'archive.zip', value: 38, tone: 'danger', status: 'Failed', color: 'text-danger' },
] as const;

export const Examples: Story = {
  render: () => (
    <div className="flex w-max items-start gap-6 rounded-xl bg-surface p-6">
      <div className="flex w-90 flex-col gap-4 rounded-xl bg-surface-raised p-6 shadow-soft-4">
        <div className="text-body-lg-semibold leading-[19px]">Uploading 3 files</div>
        {files.map((file) => (
          <div key={file.name} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <File aria-hidden className="size-4 text-text-muted" />
              <span className="flex-1 text-body-sm-medium leading-4">{file.name}</span>
              <span className={`text-body-xs leading-[15px] ${file.color}`}>{file.status}</span>
            </div>
            <ProgressBar value={file.value} tone={file.tone} aria-label={file.name} />
          </div>
        ))}
      </div>
      <div className="flex w-70 flex-col gap-4 rounded-xl bg-surface-raised p-6 shadow-soft-4">
        <div className="text-body-lg-semibold leading-[19px]">Storage</div>
        <ProgressCircle
          className="self-center"
          size="lg"
          tone="warning"
          value={82}
          caption="used"
          aria-label="Storage used"
        />
        <div className="text-body-sm leading-4 text-text-muted">41 GB of 50 GB used</div>
      </div>
    </div>
  ),
};

/** The bar, the arc and the figure move to each new value. */
export const Changing: Story = {
  render: function Render() {
    const [value, setValue] = useState(25);
    return (
      <div className="flex w-80 flex-col items-center gap-6">
        <ProgressBar value={value} aria-label="Upload" />
        <div className="flex gap-6">
          <ProgressCircle value={value} aria-label="Upload" />
          <ProgressCircle value={value} size="lg" caption="done" aria-label="Upload" />
        </div>
        <div className="flex gap-2">
          {values.map((next) => (
            <Button key={next} variant="secondary" onClick={() => setValue(next)}>
              {next}
            </Button>
          ))}
        </div>
      </div>
    );
  },
};
