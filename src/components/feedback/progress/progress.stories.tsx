import type { Meta, StoryObj } from '@storybook/react-vite';
import { Progress } from '@base-ui/react/progress';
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
    <div className="flex w-full max-w-80 flex-col items-center gap-6">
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

/** The bar, the arc and the figure move to each new value and tone. */
export const Changing: Story = {
  render: function Render() {
    const [value, setValue] = useState(25);
    const [tone, setTone] = useState<ProgressTone>('accent');
    return (
      <div className="flex w-full max-w-80 flex-col items-center gap-6">
        <ProgressBar value={value} tone={tone} aria-label="Upload" />
        <div className="flex items-center gap-6">
          <ProgressCircle value={value} tone={tone} aria-label="Upload ring" />
          <ProgressCircle
            value={value}
            tone={tone}
            size="lg"
            caption="done"
            aria-label="Upload large ring"
          />
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {values.map((next) => (
            <Button key={next} variant="secondary" onClick={() => setValue(next)}>
              {next}
            </Button>
          ))}
          <Button
            variant="secondary"
            onClick={() => setTone(tones[(tones.indexOf(tone) + 1) % tones.length]!)}
          >
            Next tone
          </Button>
        </div>
      </div>
    );
  },
};

const gigabytes: Intl.NumberFormatOptions = { style: 'unit', unit: 'gigabyte' };
const drives = [
  { used: 41, size: 50 },
  { used: 10, size: 200 },
] as const;
const captions = ['used', 'of your plan', ''];

/**
 * A ring whose range and caption change. The figure counts from the value on
 * show to the new one, and the caption eases in, out and over.
 */
export const Quota: Story = {
  render: function Render() {
    const [drive, setDrive] = useState(0);
    const [doubled, setDoubled] = useState(false);
    const [caption, setCaption] = useState(0);
    const { used, size } = drives[drive]!;
    return (
      <div className="flex w-full max-w-80 flex-col items-center gap-6">
        <ProgressCircle
          size="lg"
          value={used}
          max={doubled ? size * 2 : size}
          format={gigabytes}
          locale="en-US"
          caption={captions[caption]}
          aria-label="Storage used"
        />
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="secondary" onClick={() => setDoubled(!doubled)}>
            Change plan
          </Button>
          <Button variant="secondary" onClick={() => setDrive(1 - drive)}>
            Switch drive
          </Button>
          <Button variant="secondary" onClick={() => setCaption((caption + 1) % captions.length)}>
            Next caption
          </Button>
        </div>
      </div>
    );
  },
};

/** The ends of the range, a sliver, and values outside it or not a number. */
export const Edges: Story = {
  render: () => (
    <div className="flex w-full max-w-80 flex-col gap-4">
      {(
        [
          ['Nothing', 0],
          ['A sliver', 1],
          ['Nearly done', 99],
          ['Done', 100],
          ['Below the range', -20],
          ['Above the range', 140],
          ['Not a number', Number.NaN],
        ] as const
      ).map(([label, value]) => (
        <div key={label} className="flex items-center gap-4">
          <ProgressCircle value={value} aria-label={`${label}, ring`} />
          <ProgressBar value={value} aria-label={label} />
        </div>
      ))}
    </div>
  ),
};

/** A long label wraps above the bar, a long caption inside the ring. */
export const LongContent: Story = {
  render: () => (
    <div className="flex w-full max-w-80 flex-col items-center gap-6">
      <ProgressBar value={64}>
        <Progress.Label className="mb-2 block text-body-sm-medium wrap-anywhere">
          Uploading quarterly-report-final-reviewed-by-everyone-version-27.pdf to the shared drive
        </Progress.Label>
      </ProgressBar>
      <ProgressCircle value={64} caption="downloaded" aria-label="Download" />
      <ProgressCircle value={64} size="lg" caption="of your monthly allowance" aria-label="Data" />
      <ProgressCircle
        value={41}
        max={50}
        size="lg"
        format={{ style: 'unit', unit: 'gigabyte' }}
        locale="en-US"
        caption="used"
        aria-label="Storage used"
      />
    </div>
  ),
};
