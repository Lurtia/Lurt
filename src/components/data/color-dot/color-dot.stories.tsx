import type { Meta, StoryObj } from '@storybook/react-vite';

import { ColorDot } from './color-dot';

const colors = [
  ['Backlog', undefined],
  ['In progress', 'var(--lurt-accent)'],
  ['In review', 'var(--lurt-warning)'],
  ['Done', 'var(--lurt-success)'],
  ['Cancelled', 'var(--lurt-danger)'],
] as const;

const meta = {
  title: 'Data/ColorDot',
  component: ColorDot,
  args: { color: 'var(--lurt-accent)' },
  argTypes: { color: { control: 'text' } },
  render: (args) => (
    <span className="inline-flex items-center gap-2 text-body-md text-text">
      <ColorDot {...args} />
      In progress
    </span>
  ),
} satisfies Meta<typeof ColorDot>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Colors: Story = {
  render: () => (
    <ul className="flex flex-col gap-3 rounded-xl bg-surface p-6 text-body-md text-text">
      {colors.map(([name, color]) => (
        <li key={name} className="flex items-center gap-2">
          <ColorDot color={color} />
          {name}
        </li>
      ))}
    </ul>
  ),
};
