import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { BarChart, type BarChartProps } from './bar-chart';
import * as stories from './bar-chart.stories';

const data = [
  { label: 'Oct', title: 'October', values: { sales: 42, returns: 3 } },
  { label: 'Nov', title: 'November', values: { sales: 39, returns: null } },
  { label: 'Dec', title: 'December', values: { sales: 48, returns: 5 } },
];
const sales = [{ key: 'sales', name: 'Sales' }];
const both = [...sales, { key: 'returns', name: 'Returns' }];

const Example = (props: Partial<BarChartProps>) => (
  <BarChart aria-label="Sales" data={data} series={sales} {...props} />
);

const slider = () => screen.getByRole('slider', { name: 'Sales' });
const tooltip = () => document.querySelector('[data-slot=chart-tooltip]');
const bars = () => document.querySelectorAll('[data-chart-bar]');

describe('BarChart', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('holds every value in a table for screen readers', () => {
    render(<Example series={both} />);
    const table = screen.getByRole('table', { name: 'Sales' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent),
    ).toEqual(['Category', 'Sales', 'Returns']);
    const row = within(table).getByRole('row', { name: /November/ });
    expect(row).toHaveTextContent('November39–');
  });

  it('draws no bar for a missing value', () => {
    render(<Example series={both} />);
    expect(bars()).toHaveLength(5);
  });

  it('shows a legend for two series or more', () => {
    const fold = () => document.querySelector('.chart-reveal')!;
    const { rerender } = render(<Example />);
    // Folded shut, and out of reach, until there is a second series to tell apart.
    expect(fold()).toHaveAttribute('inert');
    expect(fold()).not.toHaveAttribute('data-open');
    rerender(<Example series={both} />);
    expect(fold()).not.toHaveAttribute('inert');
    expect(screen.getByRole('list', { name: 'Legend' })).toHaveTextContent('SalesReturns');
  });

  it('keeps a series in its colour when another leaves', () => {
    const { rerender } = render(<Example series={both} />);
    const colour = () =>
      (
        document.querySelector('[data-chart-bar="Oct|returns"]') as HTMLElement
      ).style.getPropertyValue('--chart-color');
    const before = colour();
    rerender(<Example series={[both[1]!]} />);
    expect(colour()).toBe(before);
  });

  it('is one Tab stop read with the arrow keys', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Example series={both} />
        <button type="button">After</button>
      </>,
    );
    await user.tab();
    expect(slider()).toHaveFocus();
    expect(slider()).toHaveAttribute('aria-valuetext', 'October: Sales 42, Returns 3');
    expect(tooltip()).toHaveTextContent('October');
    await user.keyboard('{ArrowRight}');
    expect(slider()).toHaveAttribute('aria-valuetext', 'November: Sales 39, Returns –');
    await user.keyboard('{End}');
    expect(slider()).toHaveAttribute('aria-valuenow', '2');
    await user.keyboard('{ArrowRight}{Home}{ArrowLeft}');
    expect(slider()).toHaveAttribute('aria-valuenow', '0');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(tooltip()).toBeNull());
    await user.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('keeps Escape to itself only while there is a tooltip', async () => {
    const user = userEvent.setup();
    const onKeyDown = vi.fn();
    render(
      <div onKeyDown={onKeyDown}>
        <Example />
      </div>,
    );
    await user.tab();
    await user.keyboard('{Escape}');
    expect(onKeyDown).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it('picks with Enter and Space', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Example onSelect={onSelect} />);
    await user.tab();
    await user.keyboard('{ArrowRight}{Enter} ');
    expect(onSelect.mock.calls).toEqual([
      [data[1], 1],
      [data[1], 1],
    ]);
  });

  it('shows the active category it is told to, and asks for another', async () => {
    const user = userEvent.setup();
    const onActiveIndexChange = vi.fn();
    render(<Example activeIndex={2} onActiveIndexChange={onActiveIndexChange} />);
    expect(tooltip()).toHaveTextContent('December48');
    await user.tab();
    await user.keyboard('{Home}');
    expect(onActiveIndexChange).toHaveBeenLastCalledWith(0);
    expect(slider()).toHaveAttribute('aria-valuenow', '2');
  });

  it('keeps the picked category in range when the data shrinks', () => {
    const { rerender } = render(<Example defaultActiveIndex={2} />);
    rerender(<Example data={data.slice(0, 1)} />);
    expect(slider()).toHaveAttribute('aria-valuetext', 'October: 42');
  });

  it('closes on a press outside', async () => {
    render(
      <>
        <Example defaultActiveIndex={0} />
        <p>Elsewhere</p>
      </>,
    );
    fireEvent.pointerDown(screen.getByText('Elsewhere'));
    await waitFor(() => expect(tooltip()).toBeNull());
  });

  it('writes values as asked', () => {
    render(
      <Example formatValue={(value) => `$${value}`} categoryLabel="Month" defaultActiveIndex={0} />,
    );
    expect(tooltip()).toHaveTextContent('October$42');
    expect(screen.getByRole('table')).toHaveTextContent('Month');
  });

  it('says when there is nothing, and keeps the focus', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Example />);
    await user.tab();
    rerender(<Example data={[]} />);
    expect(screen.getByRole('group', { name: 'Sales' })).toHaveFocus();
    expect(screen.getByText('No data')).toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    await waitFor(() => expect(bars()).toHaveLength(0));
  });

  it('takes its own words for nothing, one category and many', () => {
    const { rerender } = render(<Example data={[]} emptyLabel="Nic" />);
    expect(screen.getByText('Nic')).toBeInTheDocument();
    rerender(<Example data={data.slice(0, 1)} />);
    expect(bars()).toHaveLength(1);
    rerender(
      <Example
        data={Array.from({ length: 300 }, (_, index) => ({
          label: `${index}`,
          values: { sales: index },
        }))}
      />,
    );
    expect(slider()).toHaveAttribute('aria-valuemax', '299');
  });

  it('turns on its side', async () => {
    const user = userEvent.setup();
    render(<Example orientation="horizontal" />);
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(slider()).toHaveAttribute('aria-valuetext', 'November: 39');
    await user.keyboard('{ArrowUp}');
    expect(slider()).toHaveAttribute('aria-valuetext', 'October: 42');
  });

  it('passes ref, className and attributes on, and names itself by another element', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <>
        <h2 id="title">Revenue</h2>
        <BarChart
          ref={ref}
          id="chart"
          data-kind="revenue"
          className="max-w-100"
          aria-labelledby="title"
          data={data}
          series={sales}
        />
      </>,
    );
    expect(ref.current).toHaveAttribute('id', 'chart');
    expect(ref.current).toHaveAttribute('data-kind', 'revenue');
    expect(ref.current).toHaveClass('max-w-100');
    expect(screen.getByRole('slider', { name: 'Revenue' })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Revenue' })).toBeInTheDocument();
  });

  it('is accessible with a tooltip', async () => {
    render(<Example series={both} stacked />);
    act(() => slider().focus());
    fireEvent.keyDown(slider(), { key: 'ArrowRight' });
    await expectNoA11yViolations();
  });
});
