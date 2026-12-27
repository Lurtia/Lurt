import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '../../forms/button/button';
import { pseudoStates } from '../../../stories/state-matrix';
import { Card, CardActions, CardDescription, CardTitle, type CardVariant } from './card';

const variants: CardVariant[] = ['elevated', 'soft', 'outlined', 'flat'];

const meta = {
  title: 'Data/Card',
  component: Card,
  args: { variant: 'elevated' },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    render: { control: false },
  },
  render: (args) => (
    <Card {...args} className="w-70">
      <CardTitle>Card title</CardTitle>
      <CardDescription>A short description of what is inside this card.</CardDescription>
      <CardActions>
        <Button>Open</Button>
        <Button variant="ghost">Dismiss</Button>
      </CardActions>
    </Card>
  ),
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: pseudoStates,
  render: () => (
    <section className="w-max rounded-xl bg-surface p-6">
      <div className="grid grid-cols-[100px_repeat(2,280px)] items-center gap-8">
        <span />
        <span className="text-body-xs-semibold text-text-muted">Default</span>
        <span className="text-body-xs-semibold text-text-muted">Hover</span>
        {variants.map((variant) => (
          <div key={variant} className="contents">
            <span className="text-body-2xs text-text-muted capitalize">{variant}</span>
            {(['default', 'hover'] as const).map((state) => (
              <div key={state} data-matrix={state} className="flex">
                <Card variant={variant}>
                  <CardTitle>Card title</CardTitle>
                  <CardDescription>
                    A short description of what is inside this card.
                  </CardDescription>
                  <CardActions>
                    <Button>Open</Button>
                    <Button variant="ghost">Dismiss</Button>
                  </CardActions>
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
    <Card render={<a href="#card" />} variant="soft" className="w-70">
      <CardTitle>Documentation</CardTitle>
      <CardDescription>The whole card is a link. Tab to it to see the focus ring.</CardDescription>
    </Card>
  ),
};
