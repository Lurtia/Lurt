import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { LineChart, type LineChartProps } from './line-chart';
import * as stories from './line-chart.stories';

const data = [
  { label: 'Mon', values: { done: 0, plan: 0 } },
  { label: 'Tue', values: { done: 3, plan: 5 } },
  { label: 'Wed', values: { done: null, plan: 10 } },
];
const series = [
  { key: 'done', label: 'Done', area: true },
  { key: 'plan', label: 'Plan', dashed: true },
];

const Example = (props: Partial<LineChartProps>) => (
  <LineChart aria-label="Progress" data={data} series={series} {...props} />
);

const slider = () => screen.getByRole('slider', { name: 'Progress' });
const path = (key: string) => document.querySelector(`[data-chart-line=${key}]`)!;

describe('LineChart', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('draws a line a series, which stops where the values do', () => {
    render(<Example />);
    expect(
      path('done')
        .getAttribute('d')
        ?.match(/[ML]?\d+ \d+/g),
    ).toHaveLength(2);
    expect(path('plan').getAttribute('d')).toContain('L 100 ');
    expect(path('plan')).toHaveClass('chart-stroke-dashed');
    expect(document.querySelectorAll('[data-chart-area]')).toHaveLength(1);
  });

  it('fills an area that is turned on after the values changed', () => {
    const plain = [{ key: 'done', label: 'Done' }];
    const later = [
      { label: 'Mon', values: { done: 4 } },
      { label: 'Tue', values: { done: 1 } },
    ];
    const filled = [{ ...plain[0]!, area: true }];
    const { rerender, unmount } = render(<Example series={plain} />);
    rerender(<Example series={plain} data={later} />);
    rerender(<Example series={filled} data={later} />);
    const area = () => document.querySelector('[data-chart-area=done]')!.getAttribute('d');
    const turnedOn = area();
    unmount();
    render(<Example series={filled} data={later} />);
    expect(turnedOn).toBe(area());
  });

  it('dots a value that has no neighbours', () => {
    render(
      <Example
        data={[
          { label: 'a', values: { done: 1 } },
          { label: 'b', values: { done: null } },
          { label: 'c', values: { done: 2 } },
        ]}
      />,
    );
    expect(document.querySelectorAll('.chart-dot')).toHaveLength(2);
  });

  it('starts the keys where the progress ends, not where the plan does', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    expect(slider()).toHaveAttribute('aria-valuetext', 'Tue: Done 3, Plan 5');
    await user.keyboard('{ArrowRight}');
    expect(slider()).toHaveAttribute('aria-valuetext', 'Wed: Done –, Plan 10');
    // A dot for each value there is.
    expect(document.querySelectorAll('[data-chart-dot]:not([data-ending-style])').length).toBe(1);
  });

  it('keeps references in view and says them', () => {
    render(<Example references={[{ value: 40, label: 'Target' }]} />);
    expect(screen.getByRole('table')).toHaveTextContent('Progress. Target: 40');
    expect(document.querySelector('[data-chart-reference]')).toHaveTextContent('Target');
    expect(document.querySelector('[data-slot=chart-plot]')).toHaveTextContent('40');
  });

  it('holds the values in a table', () => {
    render(<Example categoryLabel="Day" />);
    const table = screen.getByRole('table', { name: 'Progress' });
    expect(within(table).getByRole('row', { name: /Wed/ })).toHaveTextContent('Wed–10');
  });

  it('picks a point', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Example onSelect={onSelect} />);
    await user.tab();
    await user.keyboard('{Home}{Enter}');
    expect(onSelect).toHaveBeenCalledWith(data[0], 0);
  });

  it('is empty with no values at all', () => {
    render(<Example data={[{ label: 'Mon', values: { done: null } }]} />);
    expect(screen.getByText('No data')).toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  });

  it('draws a single point', () => {
    render(<Example data={data.slice(0, 1)} />);
    expect(slider()).toHaveAttribute('aria-valuemax', '0');
    expect(path('done').getAttribute('d')).toMatch(/^M 50 /);
  });

  it('leaves the height to its container with height="fill"', () => {
    render(<Example height="fill" />);
    const plot = slider().parentElement!;
    expect(plot.style.height).toBe('');
    expect(plot.parentElement!.style.flexBasis).toBe('240px');
  });
});
