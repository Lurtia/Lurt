import type { Meta, StoryObj } from '@storybook/react-vite';
import { Copy, Share2, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { IconButton } from '../../forms/button/icon-button';
import { Card } from '../card/card';
import { Divider, type DividerVariant } from './divider';

const variants: DividerVariant[] = ['full', 'inset', 'label'];

const meta = {
  title: 'Data/Divider',
  component: Divider,
  args: { variant: 'full', children: 'Label' },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    children: { control: 'text' },
  },
  render: ({ children, ...args }) => (
    <div className="flex w-60 max-w-full justify-center rounded-xl bg-surface p-6">
      <Divider {...args}>{args.variant === 'label' ? children : null}</Divider>
    </div>
  ),
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8 rounded-xl bg-surface p-6">
      {variants.map((variant) => (
        <div key={variant} className="flex w-60 max-w-full flex-col gap-5">
          <span className="text-body-xs-semibold text-text-muted capitalize">{variant}</span>
          <Divider variant={variant}>{variant === 'label' ? 'Label' : null}</Divider>
        </div>
      ))}
      <div className="flex w-60 max-w-full flex-col gap-5">
        <span className="text-body-xs-semibold text-text-muted">Vertical</span>
        <Divider orientation="vertical" />
      </div>
    </div>
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8 rounded-xl bg-surface p-6">
      <Card variant="soft" className="w-90 max-w-full gap-3.5 shadow-soft-4">
        {[
          ['Plan', 'Team'],
          ['Seats', '12 of 20'],
          ['Renews', '14 March'],
        ].map(([name, value], index) => (
          <div key={name} className="contents">
            {index > 0 ? <Divider /> : null}
            <div className="flex justify-between text-body-md">
              <span className="text-text-muted">{name}</span>
              <span className="text-body-md-medium">{value}</span>
            </div>
          </div>
        ))}
      </Card>
      <Card variant="soft" className="w-90 max-w-full gap-4 shadow-soft-4">
        <Button size="md">Sign in with email</Button>
        <Divider>or continue with</Divider>
        <Button size="md" variant="outline">
          GitHub
        </Button>
      </Card>
      <div className="flex items-center gap-2 rounded-full bg-surface-raised p-2 shadow-soft-4">
        <IconButton size="md" variant="ghost" aria-label="Copy" className="text-text">
          <Copy />
        </IconButton>
        <IconButton size="md" variant="ghost" aria-label="Share" className="text-text">
          <Share2 />
        </IconButton>
        <Divider orientation="vertical" />
        <IconButton size="md" variant="ghost" aria-label="Delete" className="text-text">
          <Trash2 />
        </IconButton>
      </div>
    </div>
  ),
};

/** Labels that wrap, in a narrow box. */
export const LongContent: Story = {
  render: () => (
    <div className="flex w-60 max-w-full flex-col gap-5 rounded-xl bg-surface p-6">
      <Divider>or continue with an account your organisation has already connected</Divider>
      <Divider>Donaudampfschifffahrtsgesellschaftskapitaensmuetzenhalter</Divider>
    </div>
  ),
};

/** A label divider with nothing to say is a full line. */
export const EmptyLabel: Story = {
  render: () => (
    <div className="flex w-60 max-w-full flex-col gap-5 rounded-xl bg-surface p-6">
      <Divider variant="label" />
      <Divider>{''}</Divider>
      <Divider>{0}</Divider>
    </div>
  ),
};

const labels = ['', 'or', 'or continue with', 'or continue with an account your organisation has'];

/** A label that arrives, changes and leaves while the divider stays. */
export const ChangingLabel: Story = {
  render: function ChangingLabel() {
    const [index, setIndex] = useState(0);
    return (
      <div className="flex w-60 max-w-full flex-col gap-5 rounded-xl bg-surface p-6">
        <div className="flex flex-wrap gap-2">
          {labels.map((label, to) => (
            <Button key={label} size="sm" variant="outline" onClick={() => setIndex(to)}>
              {['None', 'Short', 'Long', 'Wrapped'][to]}
            </Button>
          ))}
        </div>
        <Divider>{labels[index]}</Divider>
        <p className="text-body-md text-text">Below the divider</p>
      </div>
    );
  },
};
