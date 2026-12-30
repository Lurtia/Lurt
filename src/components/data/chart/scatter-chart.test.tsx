import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { ScatterChart, type ScatterChartProps } from './scatter-chart';
import * as stories from './scatter-chart.stories';

const points = [
  { key: 'b', label: 'B', x: 5, y: 2, series: 'bug' },
  { key: 'a', label: 'A', x: 1, y: 8, series: 'feature' },
  { key: 'c', label: 'C', x: 9, y: 4, series: 'bug' },
  { key: 'broken', label: 'Broken', x: Number.NaN, y: 1 },
];
const series = [
  { key: 'feature', label: 'Feature' },
  { key: 'bug', label: 'Bug' },
];

const Example = (props: Partial<ScatterChartProps>) => (
  <ScatterChart aria-label="Times" points={points} xLabel="Day" yLabel="Days" {...props} />
);

const slider = () => screen.getByRole('slider', { name: 'Times' });

describe('ScatterChart', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('walks the dots from left to right', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    expect(slider()).toHaveAttribute('aria-valuetext', 'A: Day 1, Days 8');
    await user.keyboard('{ArrowRight}');
    expect(slider()).toHaveAttribute('aria-valuetext', 'B: Day 5, Days 2');
    await user.keyboard('{End}');
    expect(slider()).toHaveAttribute('aria-valuetext', 'C: Day 9, Days 4');
    expect(slider()).toHaveAttribute('aria-valuemax', '2');
  });

  it('counts the active index in the points as given', async () => {
    const user = userEvent.setup();
    const onActiveIndexChange = vi.fn();
    const onSelect = vi.fn();
    render(
      <Example
        defaultActiveIndex={0}
        onActiveIndexChange={onActiveIndexChange}
        onSelect={onSelect}
      />,
    );
    expect(slider()).toHaveAttribute('aria-valuetext', 'B: Day 5, Days 2');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(onActiveIndexChange).toHaveBeenLastCalledWith(2);
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith(points[2], 2);
  });

  it('names the series of each dot', () => {
    render(<Example series={series} />);
    expect(screen.getByRole('list', { name: 'Legend' })).toHaveTextContent('FeatureBug');
    const table = screen.getByRole('table', { name: 'Times' });
    expect(within(table).getByRole('row', { name: /^A/ })).toHaveTextContent('A18Feature');
  });

  it('takes the headers of its table from the app', () => {
    render(<Example series={series} pointLabel="Punkt" seriesLabel="Seria" />);
    const table = screen.getByRole('table', { name: 'Times' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Punkt', 'Day', 'Days', 'Seria']);
  });

  it('leaves out what it cannot place', () => {
    render(<Example />);
    expect(document.querySelectorAll('[data-chart-point]')).toHaveLength(3);
  });

  it.each([3, 10])('lights up no dot for an index with none to show (%i)', (activeIndex) => {
    render(<Example activeIndex={activeIndex} />);
    expect(document.querySelector('[data-chart-point][data-active]')).toBeNull();
  });

  it('is empty without points', () => {
    render(<Example points={[]} />);
    expect(screen.getByText('No data')).toBeInTheDocument();
  });

  it('ends the x axis at zero when the last tick is zero', () => {
    render(
      <ScatterChart
        aria-label="Lead"
        points={[
          { key: 'a', label: 'A', x: -10, y: 1 },
          { key: 'b', label: 'B', x: 0, y: 2 },
        ]}
        xTicks={[-10, -5, 0]}
      />,
    );
    const left = (key: string) =>
      document.querySelector<HTMLElement>(`[data-chart-point="${key}"]`)!.style.insetInlineStart;
    expect(left('a')).toBe('0%');
    expect(left('b')).toBe('100%');
  });

  it('leaves the height to its container with height="fill"', () => {
    render(<Example height="fill" />);
    const plot = slider().parentElement!;
    expect(plot.style.height).toBe('');
    expect(plot.parentElement!.style.flexBasis).toBe('240px');
  });
});
