import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { Heading, type HeadingLevel } from './heading';
import { Text } from './text';

const levels: HeadingLevel[] = [
  'display-2xl',
  'display-xl',
  'display-lg',
  'display-md',
  'display-sm',
  'display-xs',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
];

// The names the Figma "Level" property uses.
const figmaName = (level: HeadingLevel) => level.toUpperCase().replace('-', ' ');

const meta = {
  title: 'Typography/Heading',
  component: Heading,
  args: { level: 'display-2xl', children: 'Calm interfaces' },
  argTypes: {
    level: { control: 'select', options: levels },
    children: { control: 'text' },
  },
} satisfies Meta<typeof Heading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Levels: Story = {
  render: () => (
    <div className="grid justify-items-start gap-x-8 gap-y-5 rounded-xl bg-surface p-6 sm:grid-cols-[6rem_minmax(0,1fr)] sm:items-center">
      {levels.map((level) => (
        <div key={level} className="contents">
          <Text render={<span />} size="2xs" tone="muted">
            {figmaName(level)}
          </Text>
          <Heading level={level}>Calm interfaces</Heading>
        </div>
      ))}
    </div>
  ),
};

/** Long titles and a long word, in a narrow box. */
export const LongContent: Story = {
  render: () => (
    <div className="flex w-60 max-w-full flex-col gap-4 rounded-xl bg-surface p-6">
      <Heading level="display-2xl" render={<h2 />}>
        Internationalization
      </Heading>
      <Heading level="h2">A title that goes on for long enough to take several lines</Heading>
      <Heading level="h4" render={<h3 />}>
        Quarterly-report-final-version-with-all-the-comments.pdf
      </Heading>
    </div>
  ),
};

/** A level that changes eases into the next. */
export const Motion: Story = {
  render: function Motion() {
    const [big, setBig] = useState(false);
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl bg-surface p-6">
        <Button variant="secondary" onClick={() => setBig((value) => !value)}>
          Change level
        </Button>
        <Heading level={big ? 'display-md' : 'h4'} render={<h2 />} data-testid="heading">
          Calm interfaces
        </Heading>
      </div>
    );
  },
};
