import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { Avatar } from '../avatar/avatar';
import { Badge } from '../badge/badge';
import { SortableItem, SortableList, type SortableListProps } from './sortable-list';

const tasks = [
  { id: 'design', title: 'Design the login screen' },
  { id: 'notes', title: 'Write release notes' },
  { id: 'upload', title: 'Fix upload progress' },
  { id: 'tokens', title: 'Review colour tokens' },
];

const rows = (items = tasks) =>
  items.map((task) => (
    <SortableItem key={task.id} value={task.id} data-testid={task.id}>
      {task.title}
    </SortableItem>
  ));

const meta = {
  title: 'Data/SortableList',
  component: SortableList,
  args: { 'aria-label': 'Tasks', disabled: false },
  argTypes: { disabled: { control: 'boolean' } },
  render: (args: SortableListProps) => (
    <div className="w-96 max-w-full">
      <SortableList {...args}>{rows()}</SortableList>
      <p data-testid="below" className="mt-3 text-body-sm text-text-muted">
        Drag a handle to change the order.
      </p>
    </div>
  ),
} satisfies Meta<typeof SortableList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Rows of any height and content. */
export const RichRows: Story = {
  render: (args) => (
    <SortableList {...args} className="w-96 max-w-full">
      <SortableItem value="ada">
        <Avatar initials="AL" alt="" />
        <span className="flex-1">Ada Lovelace</span>
        <Badge tone="accent">Owner</Badge>
      </SortableItem>
      <SortableItem value="grace" label="Grace Hopper">
        <Avatar initials="GH" alt="" />
        <span className="flex flex-1 flex-col">
          <span>Grace Hopper</span>
          <span className="text-body-xs text-text-muted">
            Wrote the first compiler, and a great many notes about it that run over several lines
          </span>
        </span>
      </SortableItem>
      <SortableItem value="alan" disabled>
        <Avatar initials="AT" alt="" />
        <span className="flex-1">Alan Turing, who stays put</span>
      </SortableItem>
      <SortableItem value="long">
        <span className="min-w-0 flex-1">
          Averyveryveryveryveryveryveryveryveryveryveryverylongword
        </span>
      </SortableItem>
    </SortableList>
  ),
};

/** Items that are added and removed, and an order set from outside. */
export const Controlled: Story = {
  render: function Render(args) {
    const [items, setItems] = useState(tasks);
    const [order, setOrder] = useState<string[]>(tasks.map((task) => task.id));
    const extra = { id: 'sprint', title: 'Plan the next sprint' };
    return (
      <div className="flex w-96 max-w-full flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="soft"
            onClick={() =>
              setItems((all) =>
                all.some((task) => task.id === extra.id)
                  ? all.filter((task) => task.id !== extra.id)
                  : [...all, extra],
              )
            }
          >
            Toggle item
          </Button>
          <Button size="sm" variant="soft" onClick={() => setOrder((ids) => [...ids].reverse())}>
            Reverse
          </Button>
        </div>
        <SortableList {...args} value={order} onValueChange={setOrder}>
          {rows(items)}
        </SortableList>
        <p data-testid="below" className="text-body-sm text-text-muted">
          {order.join(', ')}
        </p>
      </div>
    );
  },
};

/** More items than fit: dragging near an edge scrolls. */
export const Long: Story = {
  render: (args) => (
    <div data-testid="scroller" className="h-80 w-96 max-w-full overflow-y-auto rounded-[16px]">
      <SortableList {...args}>
        {Array.from({ length: 30 }, (_, index) => (
          <SortableItem key={index} value={`${index}`} data-testid={`item-${index}`}>
            Item {index + 1}
          </SortableItem>
        ))}
      </SortableList>
    </div>
  ),
};
