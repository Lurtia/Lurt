import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Reactions, type Reaction, type ReactionsProps } from './reactions';

const some: Reaction[] = [
  { emoji: '👍', count: 3, reacted: true, users: ['Ada', 'Grace', 'You'] },
  { emoji: '🎉', count: 1, users: ['Alan'] },
  { emoji: '👀', count: 9, users: ['Ada', 'Grace', 'Alan'] },
];

const meta = {
  title: 'Data/Reactions',
  component: Reactions,
  args: { readOnly: false, disabled: false },
  argTypes: { readOnly: { control: 'boolean' }, disabled: { control: 'boolean' } },
  render: (args: ReactionsProps) => (
    <div className="w-96 max-w-full pt-24">
      <Reactions defaultValue={some} {...args} />
      <p data-testid="below" className="mt-3 text-body-sm text-text-muted">
        Press a reaction to add yours.
      </p>
    </div>
  ),
} satisfies Meta<typeof Reactions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Controlled: Story = {
  render: function ControlledReactions(args) {
    const [reactions, setReactions] = useState(some);
    const [last, setLast] = useState('');
    return (
      <div className="w-96 max-w-full pt-24">
        <Reactions
          {...args}
          value={reactions}
          onValueChange={(next, { emoji, action }) => {
            setReactions(next);
            setLast(`${action} ${emoji}`);
          }}
        />
        <p data-testid="last" className="mt-3 text-body-sm text-text-muted">
          Last: {last}
        </p>
      </div>
    );
  },
};

/** A row that wraps. */
export const Narrow: Story = {
  render: (args) => (
    <div className="w-52 pt-24">
      <Reactions defaultValue={some} {...args} />
      <p data-testid="below" className="mt-3 text-body-sm text-text-muted">
        Below the reactions.
      </p>
    </div>
  ),
};

export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <Reactions aria-label="Editable" defaultValue={some} />
      <Reactions aria-label="Read-only" readOnly defaultValue={some} />
      <Reactions aria-label="Disabled" disabled defaultValue={some} />
      <Reactions aria-label="Empty" />
    </div>
  ),
};
