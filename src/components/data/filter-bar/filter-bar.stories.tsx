import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { StateMatrix } from '../../../stories/state-matrix';
import { FilterBar, type FilterField, type FilterValues } from './filter-bar';
import { FilterChip } from './filter-chip';

const fields: FilterField[] = [
  {
    id: 'status',
    label: 'Status',
    options: [
      { value: 'backlog', label: 'Backlog', count: 12 },
      { value: 'progress', label: 'In progress', count: 5 },
      { value: 'review', label: 'In review', count: 3 },
      { value: 'done', label: 'Done', count: 28 },
    ],
  },
  {
    id: 'assignee',
    label: 'Assignee',
    options: [
      { value: 'ada', label: 'Ada Lovelace' },
      { value: 'grace', label: 'Grace Hopper' },
      { value: 'alan', label: 'Alan Turing', disabled: true },
    ],
  },
  {
    id: 'due',
    label: 'Due date',
    multiple: false,
    options: [
      { value: 'overdue', label: 'Overdue' },
      { value: 'week', label: 'Due this week' },
    ],
  },
];

const meta = {
  title: 'Data/FilterBar',
  component: FilterBar,
  args: { fields, disabled: false },
  argTypes: { disabled: { control: 'boolean' } },
  render: (args) => (
    <div className="w-160 max-w-full">
      <FilterBar {...args} />
      <p data-testid="below" className="mt-4 text-body-sm text-text-muted">
        12 tasks
      </p>
    </div>
  ),
} satisfies Meta<typeof FilterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Active: Story = {
  args: { defaultValue: { status: ['progress'], assignee: ['ada', 'grace'] } },
};

/** Little room: the chips wrap, and glide when a longer value moves one down. */
export const Narrow: Story = {
  render: function Render(args) {
    const [value, setValue] = useState<FilterValues>({});
    return (
      <div className="w-80 max-w-full">
        <FilterBar {...args} value={value} onValueChange={setValue} />
        <p data-testid="below" className="mt-4 text-body-sm text-text-muted">
          {JSON.stringify(value)}
        </p>
      </div>
    );
  },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: { status: ['done'] } },
};

/** The states of the Figma "Filter chip". */
export const ChipStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-matrix='hover'] > *"],
      focusVisible: ["[data-matrix='focus'] [data-chip-body]"],
    },
  },
  render: () => (
    <StateMatrix
      title="Filter chip"
      rows={['default', 'active']}
      states={['default', 'hover', 'focus', 'disabled']}
      render={(row, state) => (
        <FilterChip
          label="Status"
          value={row === 'active' ? 'Done' : undefined}
          onRemove={() => {}}
          disabled={state === 'disabled'}
          // The columns of the matrix are a little narrower than an active chip.
          className="max-w-none"
        />
      )}
    />
  ),
};
