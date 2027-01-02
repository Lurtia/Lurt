import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { Stack } from '../stack/stack';
import { Container, type ContainerSize } from './container';

const sizes: ContainerSize[] = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];
const widths: Record<ContainerSize, number> = {
  xs: 480,
  sm: 640,
  md: 768,
  lg: 960,
  xl: 1200,
  '2xl': 1440,
};

/** How the Figma page shows a container: its width as a tint, its content on it. */
const look = 'rounded-xl bg-row py-3';
const Content = ({ children }: { children: string }) => (
  <div
    data-testid="content"
    className="flex min-h-14 items-center justify-center rounded-lg bg-surface p-2 text-label-sm text-accent"
  >
    {children}
  </div>
);

const meta = {
  title: 'Layout/Container',
  component: Container,
  args: { size: 'xs' },
  argTypes: { size: { control: 'inline-radio', options: sizes } },
  parameters: { layout: 'fullscreen' },
  render: (args) => (
    <Container {...args} data-testid="container" className={look}>
      <Content>{`${(args.size ?? 'xs').toUpperCase()} · ${widths[args.size ?? 'xs']}px`}</Content>
    </Container>
  ),
} satisfies Meta<typeof Container>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => (
    <Stack gap={24} className="bg-surface py-6">
      {sizes.map((size) => (
        <Container key={size} data-testid={size} size={size} className={look}>
          <Content>{`${size.toUpperCase()} · ${widths[size]}px`}</Content>
        </Container>
      ))}
    </Stack>
  ),
};

export const LongContent: Story = {
  render: () => (
    <Stack gap={16} className="bg-surface py-6">
      <Container render={<main />} data-testid="container" className={look}>
        <p data-testid="content" className="rounded-lg bg-surface p-2 text-body-md">
          {'Pneumonoultramicroscopicsilicovolcanoconiosis'.repeat(3)} and a sentence that needs more
          than one line at this width.
        </p>
      </Container>
      <Container data-testid="empty" />
    </Stack>
  ),
};

function SizeDemo() {
  const [size, setSize] = useState<ContainerSize>('xs');
  return (
    <Stack gap={16} className="bg-surface py-6">
      <Stack orientation="horizontal" gap={8} justify="center">
        {sizes.map((value) => (
          <Button key={value} variant="ghost" onClick={() => setSize(value)}>
            {value.toUpperCase()}
          </Button>
        ))}
      </Stack>
      <Container data-testid="container" size={size} className={look}>
        <Content>{`${size.toUpperCase()} · ${widths[size]}px`}</Content>
      </Container>
    </Stack>
  );
}

/** A new size eases into place. */
export const ChangingSize: Story = { render: () => <SizeDemo /> };
