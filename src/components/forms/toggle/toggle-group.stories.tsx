import type { Meta, StoryObj } from '@storybook/react-vite';
import { Calendar, LayoutGrid, List, Table } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../button';
import { Toggle } from './toggle';
import { ToggleGroup, type ToggleGroupSize, type ToggleGroupVariant } from './toggle-group';

const types: ToggleGroupVariant[] = ['joined', 'separate'];
const sizes: ToggleGroupSize[] = ['sm', 'md', 'lg'];
const orientations = ['horizontal', 'vertical'] as const;

const views = (
  <>
    <Toggle value="list" icon={<List />}>
      List
    </Toggle>
    <Toggle value="board" icon={<LayoutGrid />}>
      Board
    </Toggle>
    <Toggle value="calendar" icon={<Calendar />}>
      Calendar
    </Toggle>
  </>
);

const meta = {
  title: 'Forms/ToggleGroup',
  component: ToggleGroup,
  args: {
    'aria-label': 'View',
    variant: 'joined',
    size: 'sm',
    orientation: 'horizontal',
    multiple: false,
    disabled: false,
  },
  argTypes: {
    variant: { control: 'inline-radio', options: types },
    size: { control: 'inline-radio', options: sizes },
    orientation: { control: 'inline-radio', options: orientations },
  },
} satisfies Meta<typeof ToggleGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => (
    <ToggleGroup {...args} defaultValue={['board']}>
      {views}
    </ToggleGroup>
  ),
};

export const AllTypes: Story = {
  render: () => (
    <div className="flex w-max flex-col gap-8 rounded-xl bg-surface p-6">
      {orientations.map((orientation) => (
        <div key={orientation} className="flex items-center gap-6">
          {types.map((type) =>
            sizes.map((size) => (
              <ToggleGroup
                key={`${type} ${size}`}
                aria-label={`${type} ${size} ${orientation}`}
                variant={type}
                size={size}
                orientation={orientation}
                defaultValue={['board']}
              >
                {views}
              </ToggleGroup>
            )),
          )}
        </div>
      ))}
    </div>
  ),
};

export const Disabled: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4 rounded-xl bg-surface p-6">
      {types.map((type) => (
        <ToggleGroup
          key={type}
          aria-label={`Disabled ${type}`}
          variant={type}
          size="md"
          defaultValue={['board']}
          disabled
        >
          {views}
        </ToggleGroup>
      ))}
      <ToggleGroup aria-label="One disabled" size="md" defaultValue={['board']}>
        <Toggle value="list">List</Toggle>
        <Toggle value="board">Board</Toggle>
        <Toggle value="table" disabled>
          Table
        </Toggle>
      </ToggleGroup>
    </div>
  ),
};

const many = Array.from({ length: 40 }, (_, index) => `Tag ${index + 1}`);

export const LongContent: Story = {
  render: () => (
    <div className="flex max-w-72 flex-col items-start gap-4 rounded-xl bg-surface p-4">
      {orientations.map((orientation) => (
        <ToggleGroup
          key={orientation}
          aria-label={`Long labels, ${orientation}`}
          size="md"
          orientation={orientation}
          defaultValue={['all']}
        >
          <Toggle value="all">Everything that was ever shared with the team</Toggle>
          <Toggle value="word">Donaudampfschifffahrtsgesellschaft</Toggle>
          <Toggle value="one">A</Toggle>
        </ToggleGroup>
      ))}
      <ToggleGroup aria-label="Many" variant="separate" multiple>
        {many.map((tag) => (
          <Toggle key={tag} value={tag}>
            {tag}
          </Toggle>
        ))}
      </ToggleGroup>
      <ToggleGroup aria-label="One">
        <Toggle value="one">Only one</Toggle>
      </ToggleGroup>
      <ToggleGroup aria-label="None" />
    </div>
  ),
};

function MotionDemo({ type }: { type: ToggleGroupVariant }) {
  const [table, setTable] = useState(false);
  const [board, setBoard] = useState(true);
  const [long, setLong] = useState(false);

  return (
    <div className="flex flex-col items-start gap-6 rounded-xl bg-surface p-6">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setTable((now) => !now)}>
          Toggle table
        </Button>
        <Button variant="outline" onClick={() => setBoard((now) => !now)}>
          Toggle board
        </Button>
        <Button variant="outline" onClick={() => setLong((now) => !now)}>
          Rename list
        </Button>
      </div>
      {orientations.map((orientation) => (
        <ToggleGroup
          key={orientation}
          aria-label={`View, ${orientation}`}
          variant={type}
          size="md"
          orientation={orientation}
          defaultValue={['list']}
          data-testid={orientation}
        >
          <Toggle value="list" icon={<List />} data-view="list">
            {long ? 'Everything in one list' : 'List'}
          </Toggle>
          {board ? (
            <Toggle value="board" icon={<LayoutGrid />} data-view="board">
              Board
            </Toggle>
          ) : null}
          <Toggle value="calendar" icon={<Calendar />} data-view="calendar">
            Calendar
          </Toggle>
          {table ? (
            <Toggle value="table" icon={<Table />} data-view="table">
              Table
            </Toggle>
          ) : null}
        </ToggleGroup>
      ))}
    </div>
  );
}

export const Motion: Story = {
  render: (args) => <MotionDemo type={args.variant ?? 'joined'} />,
};
