import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { Card, CardActions, CardDescription, CardTitle, type CardVariant } from './card';

const variants: CardVariant[] = ['elevated', 'soft', 'outlined', 'flat'];

const meta = {
  title: 'Data/Card',
  component: Card,
  args: { variant: 'elevated', interactive: false, disabled: false },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    render: { control: false },
  },
  render: (args) => (
    <Card {...args} className="w-70">
      <CardTitle>Card title</CardTitle>
      <CardDescription>A short description of what is inside this card.</CardDescription>
      {/* An interactive card is one control: it holds no buttons. */}
      {args.interactive ? null : (
        <CardActions>
          <Button>Open</Button>
          <Button variant="ghost">Dismiss</Button>
        </CardActions>
      )}
    </Card>
  ),
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A plain card is a surface: it does not react to the pointer. */
export const Variants: Story = {
  render: () => (
    <section className="flex w-max flex-wrap gap-8 rounded-xl bg-surface p-6">
      {variants.map((variant) => (
        <div key={variant} className="flex w-70 flex-col gap-3">
          <span className="text-body-2xs text-text-muted capitalize">{variant}</span>
          <Card variant={variant}>
            <CardTitle>Card title</CardTitle>
            <CardDescription>A short description of what is inside this card.</CardDescription>
            <CardActions>
              <Button>Open</Button>
              <Button variant="ghost">Dismiss</Button>
            </CardActions>
          </Card>
        </div>
      ))}
    </section>
  ),
};

const states = ['default', 'hover', 'pressed', 'focus', 'disabled'] as const;

export const Interactive: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-matrix='hover'] > *"],
      active: ["[data-matrix='pressed'] > *"],
      focusVisible: ["[data-matrix='focus'] > *"],
    },
  },
  render: () => (
    <section className="w-max rounded-xl bg-surface p-6">
      <div className="grid grid-cols-[80px_repeat(5,200px)] items-center gap-6">
        <span />
        {states.map((state) => (
          <span key={state} className="text-body-xs-semibold text-text-muted capitalize">
            {state}
          </span>
        ))}
        {variants.map((variant) => (
          <div key={variant} className="contents">
            <span className="text-body-2xs text-text-muted capitalize">{variant}</span>
            {states.map((state) => (
              <div key={state} data-matrix={state} className="flex">
                <Card variant={variant} interactive disabled={state === 'disabled'}>
                  <CardTitle>Card title</CardTitle>
                  <CardDescription>The whole card is a button.</CardDescription>
                </Card>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-5 rounded-xl bg-surface p-6">
      {[
        ['Active users', '1,284 this week, up 12% from last week.'],
        ['Deployments', '18 successful, 1 failed.'],
        ['Storage', '6.2 GB of 10 GB used.'],
      ].map(([title, text]) => (
        <Card key={title} className="w-70">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{text}</CardDescription>
        </Card>
      ))}
    </div>
  ),
};

export const AsLink: Story = {
  render: () => (
    <div className="rounded-xl bg-surface p-6">
      <Card interactive render={<a href="#card" />} variant="soft" className="max-w-70">
        <CardTitle>Documentation</CardTitle>
        <CardDescription>The whole card is a link. Tab to it to see the focus ring.</CardDescription>
      </Card>
    </div>
  ),
};

const word = 'Internationalisationandlocalisationofeverything';
const sentence =
  'A description far longer than the design shows, which has to wrap over many lines. ';

/** Long words break and long texts wrap; the card never grows past its place. */
export const LongContent: Story = {
  render: () => (
    <div className="flex max-w-80 flex-col gap-5 rounded-xl bg-surface p-4">
      <Card>
        <CardTitle>{word}</CardTitle>
        <CardDescription>{sentence.repeat(4) + word}</CardDescription>
        <CardActions>
          <Button>Open the quarterly infrastructure report</Button>
          <Button variant="ghost">Dismiss</Button>
        </CardActions>
      </Card>
      <Card interactive variant="outlined">
        <CardTitle>{word}</CardTitle>
        <CardDescription>{sentence.repeat(2)}</CardDescription>
      </Card>
      {/* Side by side, as in a toolbar: each gives way to the other. */}
      <div className="flex items-start gap-3">
        {['First', 'Second'].map((name) => (
          <Card key={name} interactive variant="flat" render={<a href={`#${name}`} />}>
            <CardTitle>{name}</CardTitle>
            <CardDescription>{word}</CardDescription>
          </Card>
        ))}
      </div>
    </div>
  ),
};

/** A part that is missing or empty leaves no space behind. */
export const MissingParts: Story = {
  render: () => (
    <div className="flex max-w-80 flex-col gap-5 rounded-xl bg-surface p-4">
      <Card data-testid="title-only">
        <CardTitle>Title only</CardTitle>
        <CardDescription>{''}</CardDescription>
        <CardActions>{false}</CardActions>
      </Card>
      <Card data-testid="description-only">
        <CardTitle />
        <CardDescription>Description only.</CardDescription>
      </Card>
      <Card data-testid="actions-only">
        <CardActions>
          <Button>Open</Button>
        </CardActions>
      </Card>
      <Card data-testid="own-content">Text put straight into the card.</Card>
    </div>
  ),
};

function MotionDemo() {
  const [disabled, setDisabled] = useState(false);
  return (
    <div className="flex max-w-80 flex-col items-start gap-6 rounded-xl bg-surface p-6">
      <Button variant="secondary" onClick={() => setDisabled((value) => !value)}>
        Toggle disabled
      </Button>
      {variants.map((variant) => (
        <Card key={variant} variant={variant} interactive disabled={disabled} data-testid={variant}>
          <CardTitle className="capitalize">{variant}</CardTitle>
          <CardDescription>Hover, press and tab to this card.</CardDescription>
        </Card>
      ))}
      <Card interactive render={<a href="#card" />} data-testid="link">
        <CardTitle>Link</CardTitle>
        <CardDescription>The same card as a link.</CardDescription>
      </Card>
    </div>
  );
}

/** Hover, press, focus and disabling are all transitioned. */
export const Motion: Story = { render: () => <MotionDemo /> };
