import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { FigmaMatrix } from '../story-matrix';
import { Button } from '../../forms/button';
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
          aria-label={type === 'number' ? `Page 1, ${state}` : `${type} page, ${state}`}
        >
          {type === 'number' ? '1' : undefined}
        </PaginationItem>
      )}
    />
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex w-max max-w-full flex-col gap-5 rounded-xl bg-surface p-6">
      <Pagination count={12} />
      <Pagination count={12} defaultPage={6} aria-label="Pagination, in the middle" />
      <Pagination count={3} defaultPage={2} aria-label="Pagination, few pages" />
      <Pagination count={12} defaultPage={4} disabled aria-label="Pagination, disabled" />
    </div>
  ),
};

/** A single page, no pages at all, and numbers wider than the round items. */
export const LongContent: Story = {
  render: () => (
    <div className="flex w-max max-w-full flex-col gap-5">
      <Pagination count={1} aria-label="Pagination, one page" />
      <Pagination count={0} aria-label="Pagination, no pages" />
      <Pagination count={500} defaultPage={250} aria-label="Pagination, hundreds of pages" />
      <Pagination count={25000} defaultPage={12345} aria-label="Pagination, thousands of pages" />
      <Pagination count={40} defaultPage={20} siblingCount={2} aria-label="Pagination, wide" />
    </div>
  ),
};

function MotionDemo() {
  const [page, setPage] = useState(6);
  const [count, setCount] = useState(12);
  const [disabled, setDisabled] = useState(false);

  return (
    <div className="flex w-max max-w-full flex-col items-start gap-5 p-2">
      <Pagination
        count={count}
        page={page}
        onPageChange={setPage}
        disabled={disabled}
        data-testid="pager"
      />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => setCount(count === 12 ? 3 : 12)}>
          Toggle count
        </Button>
        <Button size="sm" variant="outline" onClick={() => setCount(count === 12 ? 1200 : 12)}>
          Toggle long numbers
        </Button>
        <Button size="sm" variant="outline" onClick={() => setDisabled(!disabled)}>
          Toggle disabled
        </Button>
        <Button size="sm" variant="outline" onClick={() => setPage(1)}>
          Jump to first
        </Button>
        <Button size="sm" variant="outline" onClick={() => setPage(count)}>
          Jump to last
        </Button>
      </div>
    </div>
  );
}

/** Paging, jumping, disabling and a result set that changes size. */
export const Motion: Story = {
  render: () => <MotionDemo />,
};

function LinksDemo() {
  const [page, setPage] = useState(1);
  const getPageHref = (number: number) => `#page-${number}`;

  return (
    <div className="flex w-max max-w-full flex-col gap-5 p-2">
      <Pagination count={12} getPageHref={getPageHref} aria-label="Pagination, plain links" />
      <Pagination
        count={12}
        page={page}
        onPageChange={(next, event) => {
          event.preventDefault();
          setPage(next);
        }}
        getPageHref={getPageHref}
        // A router's link goes here: (props) => <Link {...props} to={props.href!} />
        renderLink={(props) => <a {...props} data-router="" />}
        aria-label="Pagination, router"
      />
    </div>
  );
}

/**
 * With `getPageHref` the items are links. Above, the browser follows them;
 * below, the app takes the click, as a router's link would.
 */
export const Links: Story = { render: () => <LinksDemo /> };
