import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Table, TableHeader } from '../table/table';
import { TableCell, TableHead } from '../table/table-cell';
import { TableRow } from '../table/table-row';
import { VirtualList, type VirtualListActions, type VirtualListProps } from './virtual-list';
import * as stories from './virtual-list.stories';

const items = Array.from({ length: 1000 }, (_, index) => `Item ${index + 1}`);

const Example = (props: Partial<VirtualListProps<string>>) => (
  <VirtualList
    aria-label="Items"
    items={items}
    getKey={(item) => item}
    renderItem={(item, row) => <div {...row}>{item}</div>}
    {...props}
  />
);

const list = () => screen.getByRole('list', { name: 'Items' });
const row = (name: string) => screen.getByText(name, { exact: true });
const names = () => screen.getAllByRole('listitem').map((each) => each.textContent);
const viewport = () => document.querySelector<HTMLElement>('[data-slot=scroll-area-viewport]')!;

/** jsdom lays nothing out: says how far the list has been scrolled. */
function scrollTo(y: number) {
  Object.defineProperty(viewport(), 'scrollTop', { configurable: true, get: () => y, set() {} });
  list().getBoundingClientRect = () => new DOMRect(0, -y, 100, 0);
  fireEvent.scroll(viewport());
}

describe('VirtualList', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('draws only the rows near the view, each saying where it is', () => {
    render(<Example />);
    expect(screen.getAllByRole('listitem').length).toBeLessThan(30);
    expect(row('Item 1')).toHaveAttribute('aria-posinset', '1');
    expect(row('Item 1')).toHaveAttribute('aria-setsize', '1000');
    expect(list()).toHaveStyle({ height: '49998px' });
  });

  it('draws other rows as it scrolls', () => {
    const onScroll = vi.fn();
    render(<Example onScroll={onScroll} />);
    scrollTo(25_000);
    expect(onScroll).toHaveBeenCalled();
    expect(names()).toContain('Item 501');
    expect(names()).not.toContain('Item 100');
    // The row Tab stops at stays, however far away.
    expect(names()).toContain('Item 1');
  });

  it('copies no row for another array of the same items', () => {
    const { rerender } = render(<Example />);
    const copy = vi.spyOn(Element.prototype, 'cloneNode');
    const clone = vi.spyOn(Node.prototype, 'cloneNode');
    rerender(<Example items={[...items]} />);
    expect([...copy.mock.calls, ...clone.mock.calls]).toHaveLength(0);
    copy.mockRestore();
    clone.mockRestore();
  });

  it('takes another estimate for the rows it has not measured', () => {
    const { rerender } = render(<Example estimateSize={48} />);
    expect(list()).toHaveStyle({ height: '49998px' });
    rerender(<Example estimateSize={100} />);
    expect(list()).toHaveStyle({ height: '101998px' });
    rerender(<Example estimateSize={() => 20} />);
    expect(list()).toHaveStyle({ height: '21998px' });
  });

  it('does not keep the heights of rows long gone', () => {
    let measured = 100;
    const height = vi
      .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
      .mockImplementation(() => measured);
    const generation = (of: number) => Array.from({ length: 10 }, (_, index) => `${of}-${index}`);
    const { rerender } = render(<Example items={generation(0)} />);
    expect(list()).toHaveStyle({ height: '1018px' });
    for (let of = 1; of <= 20; of++) rerender(<Example items={generation(of)} />);
    // Not laid out any more, so nothing is measured anew.
    measured = 0;
    rerender(<Example items={generation(0)} />);
    expect(list()).toHaveStyle({ height: '498px' });
    height.mockRestore();
  });

  it('is one Tab stop, moved with the keys', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Example />
        <button type="button">After</button>
      </>,
    );
    await user.tab();
    expect(row('Item 1')).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(row('Item 3')).toHaveFocus();
    expect(row('Item 3')).toHaveAttribute('tabindex', '0');
    expect(row('Item 1')).toHaveAttribute('tabindex', '-1');
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
    expect(row('Item 1')).toHaveFocus();
    await user.keyboard('{End}');
    expect(row('Item 1000')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(row('Item 1000')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(row('Item 1')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(row('Item 1')).toHaveFocus();
  });

  it('acts on a click, Enter and Space, not on a control inside a row', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(
      <Example
        onAction={onAction}
        renderItem={(item, props) => (
          <div {...props}>
            <span>{item}</span>
            <button type="button">Star {item}</button>
          </div>
        )}
      />,
    );
    await user.click(row('Item 2'));
    expect(onAction).toHaveBeenLastCalledWith('Item 2', 1);
    await user.click(screen.getByRole('button', { name: 'Star Item 3' }));
    expect(onAction).toHaveBeenCalledTimes(1);
    act(() => row('Item 4').parentElement!.focus());
    await user.keyboard('{Enter}');
    expect(onAction).toHaveBeenLastCalledWith('Item 4', 3);
    await user.keyboard(' ');
    expect(onAction).toHaveBeenCalledTimes(3);
  });

  it('passes over rows that are not to be focused', async () => {
    const user = userEvent.setup();
    render(<Example isItemFocusable={(_, index) => index % 3 !== 0} />);
    await user.tab();
    expect(row('Item 2')).toHaveFocus();
    expect(row('Item 1')).not.toHaveAttribute('tabindex');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(row('Item 5')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(row('Item 3')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(row('Item 2')).toHaveFocus();
  });

  it('takes its active row from outside, and asks for another', async () => {
    const user = userEvent.setup();
    const onActiveKeyChange = vi.fn();
    const { rerender } = render(
      <Example activeKey="Item 3" onActiveKeyChange={onActiveKeyChange} />,
    );
    await user.tab();
    expect(row('Item 3')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(onActiveKeyChange).toHaveBeenLastCalledWith('Item 4');
    // Refused: the Tab stop stays, though the focus moved.
    expect(row('Item 3')).toHaveAttribute('tabindex', '0');
    rerender(<Example activeKey="Item 500" />);
    expect(row('Item 500')).toHaveAttribute('tabindex', '0');
  });

  it('keeps the row with the focus while it is scrolled away', async () => {
    const user = userEvent.setup();
    render(<Example defaultActiveKey="Item 3" />);
    await user.tab();
    scrollTo(30_000);
    expect(row('Item 3')).toHaveFocus();
  });

  it('gives the focus of a removed row to the one that takes its place', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Example defaultActiveKey="Item 3" />);
    await user.tab();
    rerender(<Example items={items.filter((item) => item !== 'Item 3')} />);
    await waitFor(() => expect(row('Item 4')).toHaveFocus());
    expect(row('Item 4')).toHaveAttribute('tabindex', '0');
  });

  it('keeps the focus in place when everything goes, and says so', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Example empty="Nothing here" />);
    await user.tab();
    rerender(<Example empty="Nothing here" items={[]} />);
    await waitFor(() => expect(viewport()).toHaveFocus());
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });

  it('leaves the focus alone when it is elsewhere', async () => {
    const user = userEvent.setup();
    const page = (all: string[]) => (
      <>
        <button type="button">Outside</button>
        <Example items={all} />
      </>
    );
    const { rerender } = render(page(items));
    await user.click(row('Item 1'));
    await user.click(screen.getByRole('button', { name: 'Outside' }));
    rerender(page(items.slice(1)));
    expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
  });

  it('scrolls to a row and focuses one when asked', () => {
    const actions = createRef<VirtualListActions>();
    render(<Example actionsRef={actions} />);
    act(() => actions.current!.focusIndex(700));
    expect(row('Item 701')).toHaveFocus();
    act(() => actions.current!.scrollToIndex(2000));
    expect(row('Item 701')).toHaveFocus();
  });

  it('holds the rows of a table', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <VirtualList
        role="rowgroup"
        items={items}
        getKey={(item) => item}
        render={<Table aria-label="Items" aria-rowcount={items.length + 1} />}
        renderItem={(item, props) => (
          <TableRow {...props} onClick={() => onClick(item)}>
            <TableCell>{item}</TableCell>
          </TableRow>
        )}
      />,
    );
    const first = screen.getByRole('row', { name: 'Item 1' });
    expect(first).toHaveAttribute('aria-rowindex', '2');
    await user.tab();
    expect(first).toHaveFocus();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onClick).toHaveBeenLastCalledWith('Item 2');
    expect(onClick).toHaveBeenCalledTimes(1);
    await expectNoA11yViolations();
  });

  it('selects every row of a table, not only those that are drawn', async () => {
    const user = userEvent.setup();
    const onSelectedKeysChange = vi.fn();
    render(
      <VirtualList
        role="rowgroup"
        items={items}
        getKey={(item) => item}
        render={
          <Table
            aria-label="Items"
            aria-rowcount={items.length + 1}
            allKeys={items}
            onSelectedKeysChange={onSelectedKeysChange}
            renderCheckbox={({ indeterminate, onCheckedChange, ...props }) => (
              <input
                {...props}
                type="checkbox"
                data-indeterminate={indeterminate || undefined}
                onChange={(event) => onCheckedChange(event.target.checked)}
              />
            )}
          />
        }
        header={
          <TableHeader>
            <TableRow aria-rowindex={1}>
              <TableHead>Name</TableHead>
            </TableRow>
          </TableHeader>
        }
        renderItem={(item, props) => (
          <TableRow {...props} value={item}>
            <TableCell>{item}</TableCell>
          </TableRow>
        )}
      />,
    );
    const all = screen.getByRole('checkbox', { name: 'Select all rows' });
    await user.click(all);
    expect(onSelectedKeysChange).toHaveBeenLastCalledWith(items);
    expect(all).toBeChecked();
    await user.click(screen.getByRole('checkbox', { name: 'Select Item 2' }));
    expect(onSelectedKeysChange.mock.lastCall![0]).toHaveLength(999);
    expect(all).toHaveAttribute('data-indeterminate');
  });

  it('passes ref, className and attributes on to the box', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Example ref={ref} id="items" data-kind="plain" className="max-h-80" />);
    expect(ref.current).toHaveAttribute('id', 'items');
    expect(ref.current).toHaveAttribute('data-kind', 'plain');
    expect(ref.current).toHaveClass('max-h-80');
    expect(ref.current).toContainElement(list());
  });
});
