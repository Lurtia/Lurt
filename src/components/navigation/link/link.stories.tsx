import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button';
import { FigmaMatrix } from '../story-matrix';
import { Link, type LinkVariant } from './link';

const variants = ['inline', 'quiet', 'external', 'arrow'] satisfies LinkVariant[];

const meta = {
  title: 'Navigation/Link',
  component: Link,
  args: { children: 'Read the docs', href: '#docs', variant: 'inline', disabled: false },
  argTypes: { variant: { control: 'inline-radio', options: variants } },
} satisfies Meta<typeof Link>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-matrix='hover'] a"],
      focusVisible: ["[data-matrix='focus'] a"],
    },
  },
  render: () => (
    <FigmaMatrix
      title="Link"
      columns={['Default', 'Hover', 'Focus', 'Disabled']}
      rows={variants}
      columnWidth={140}
      render={(variant, state) => (
        <Link href="#docs" variant={variant} disabled={state === 'Disabled'}>
          Read the docs
        </Link>
      )}
    />
  ),
};

const column = (title: string, links: [string, LinkVariant?][]) => (
  <div className="flex flex-col gap-0.5">
    <h3 className="px-2 pb-1.5 text-body-xs-semibold text-text-subtle">{title}</h3>
    {links.map(([label, variant = 'quiet']) => (
      <Link key={label} href={`#${label}`} variant={variant}>
        {label}
      </Link>
    ))}
  </div>
);

export const Examples: Story = {
  render: () => (
    <div className="flex w-max max-w-full flex-wrap items-start gap-8 rounded-xl bg-surface p-6">
      <div className="flex w-90 max-w-full flex-col gap-2 rounded-xl bg-surface-raised p-6 shadow-soft-4">
        <h2 className="text-body-lg-semibold">Invite your team</h2>
        <p className="text-body-sm text-text-muted">Everyone you invite can see shared projects.</p>
        <div className="flex gap-2">
          <Link href="#invite" variant="arrow">
            Invite people
          </Link>
          <Link href="#skip" variant="quiet">
            Skip for now
          </Link>
        </div>
      </div>
      <footer className="flex flex-wrap gap-12 rounded-xl bg-surface-raised p-6 shadow-soft-4">
        {column('Product', [['Components'], ['Tokens'], ['Changelog']])}
        {column('Resources', [['Docs'], ['Guides'], ['GitHub', 'external']])}
        {column('Company', [['About'], ['Privacy'], ['Terms']])}
      </footer>
    </div>
  ),
};

export const LongContent: Story = {
  render: () => (
    <div className="flex w-60 flex-col items-start gap-2">
      <Link href="#long" variant="arrow">
        Read everything about the roadmap, the budgets and the quarterly planning
      </Link>
      <Link href="#word" variant="external">
        Donaudampfschifffahrtsgesellschaftskapitänsmütze
      </Link>
      <p className="text-body-md">
        In a sentence, <Link href="#inline">a link</Link> sits on the line of its text.
      </p>
    </div>
  ),
};

function MotionDemo() {
  const [disabled, setDisabled] = useState(false);

  return (
    <div className="flex w-max flex-col items-start gap-5 p-2">
      <Link href="#plain" disabled={disabled}>
        A plain link
      </Link>
      {/* A router's link goes here. */}
      <Link render={<a href="#router" data-router="" />} variant="arrow" disabled={disabled}>
        A router link
      </Link>
      <Button size="sm" variant="outline" onClick={() => setDisabled(!disabled)}>
        Toggle disabled
      </Button>
    </div>
  );
}

/** Colours ease as a link is disabled and enabled, a router's too. */
export const Motion: Story = { render: () => <MotionDemo /> };
