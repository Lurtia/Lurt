import type { Meta, StoryObj } from '@storybook/react-vite';

import { FigmaMatrix } from '../story-matrix';
import { Pagination, PaginationItem, type PaginationItemType } from './pagination';

const meta = {
  title: 'Navigation/Pagination',
  component: Pagination,
  args: { count: 12, defaultPage: 1, siblingCount: 1, disabled: false },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllStates: Story = {
  parameters: { pseudo: { hover: ["[data-matrix='hover'] button"] } },
  render: () => (
    <FigmaMatrix
      title="Page item"
      columns={['Default', 'Hover', 'Current', 'Disabled']}
      rows={['number', 'previous', 'next'] satisfies PaginationItemType[]}
      render={(type, state) => (
        <PaginationItem
          type={type}
          current={state === 'Current'}
          disabled={state === 'Disabled'}
          aria-label={`${type} ${state}`}
        >
          {type === 'number' ? '1' : undefined}
        </PaginationItem>
      )}
    />
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex w-max flex-col gap-5 rounded-xl bg-surface p-6">
      <Pagination count={12} />
      <Pagination count={12} defaultPage={6} aria-label="Pagination, in the middle" />
      <Pagination count={3} defaultPage={2} aria-label="Pagination, few pages" />
      <Pagination count={12} defaultPage={4} disabled aria-label="Pagination, disabled" />
    </div>
  ),
};
