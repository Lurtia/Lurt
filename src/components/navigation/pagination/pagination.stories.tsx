import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { FigmaMatrix } from '../story-matrix';
import { Button } from '../../forms/button';
import { Pagination, PaginationItem, type PaginationItemVariant } from './pagination';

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
      rows={['number', 'previous', 'next'] satisfies PaginationItemVariant[]}
      render={(type, state) => (
        <PaginationItem
          variant={type}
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

const tight = { count: 100, defaultPage: 50, siblingCount: 2 };

function LayoutsDemo() {
  const [count, setCount] = useState(1);

  return (
    <div className="flex flex-col gap-5 text-body-md text-text">
      <div data-testid="grid" className="grid gap-4">
        <Pagination {...tight} aria-label="Pagination, in a grid" />
      </div>
      <div data-testid="fit" className="w-fit max-w-full">
        <Pagination {...tight} aria-label="Pagination, in a box as wide as it" />
      </div>
      <table data-testid="table">
        <tbody>
          <tr>
            <td>
              <Pagination
                {...tight}
                count={12}
                defaultPage={6}
                aria-label="Pagination, in a table"
              />
            </td>
          </tr>
        </tbody>
      </table>
      <div data-testid="inline">
        <div className="inline-block max-w-full">
          <Pagination {...tight} aria-label="Pagination, inline" />
        </div>
      </div>
      <div data-testid="absolute" className="relative h-9">
        <div className="absolute start-0 top-0">
          <Pagination {...tight} aria-label="Pagination, absolute" />
        </div>
      </div>
      <div data-testid="flex" className="flex">
        <div>
          <Pagination {...tight} aria-label="Pagination, in a flex item" />
        </div>
      </div>
      <div data-testid="row" className="flex items-center justify-between">
        <span className="whitespace-nowrap">50 of 100</span>
        <Pagination {...tight} aria-label="Pagination, in a tight row" />
      </div>
      {/* A box of its own around the pager, or a column of a grid. */}
      <div data-testid="boxed" className="flex items-center justify-between">
        <span className="whitespace-nowrap">50 of 100</span>
        <div>
          <Pagination {...tight} aria-label="Pagination, in a box in a tight row" />
        </div>
      </div>
      <div data-testid="columns" className="grid grid-cols-[auto_1fr] items-center">
        <span className="whitespace-nowrap">50 of 100</span>
        <Pagination {...tight} aria-label="Pagination, in a tight column" />
      </div>
      {/* A summary that wraps takes the room that long page numbers need. */}
      <div data-testid="long" className="flex items-center justify-between gap-2">
        <span>Rows 1 to 10 of all the rows there are in this list</span>
        <Pagination
          count={25000}
          defaultPage={12345}
          aria-label="Pagination, long numbers in a tight row"
        />
      </div>
      {/* The least width a pager keeps grows as pages arrive. */}
      <div className="flex items-center gap-2">
        <Pagination count={count} aria-label="Pagination, growing" />
        <Button size="sm" variant="outline" onClick={() => setCount(count === 1 ? 12 : 1)}>
          More pages
        </Button>
      </div>
    </div>
  );
}

/** Containers that are sized by what they hold, and a row with no room to spare. */
export const Layouts: Story = { render: () => <LayoutsDemo /> };
