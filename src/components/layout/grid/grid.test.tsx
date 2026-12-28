import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { Grid } from './grid';
import * as stories from './grid.stories';

// jsdom has no layout, so the columns themselves are measured in grid.e2e.ts. A
// grid holds no state, takes no focus and has no role of its own.

const grid = () => screen.getByTestId('grid');
const columnClasses = () => [...grid().classList].filter((name) => name.includes('grid-cols'));

describe('Grid', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is one column with a gap of 8 by default', () => {
    render(<Grid data-testid="grid" />);
    expect(grid().tagName).toBe('DIV');
    expect(grid()).toHaveClass('grid', 'gap-2');
    expect(columnClasses()).toEqual(['grid-cols-1']);
    expect(grid()).not.toHaveAttribute('role');
  });

  it.each([1, 2, 3, 4, 6, 12] as const)('has %i columns', (columns) => {
    render(<Grid data-testid="grid" columns={columns} />);
    expect(columnClasses()).toEqual([`grid-cols-${columns}`]);
  });

  it.each([
    [8, 'gap-2'],
    [16, 'gap-4'],
    [24, 'gap-6'],
  ] as const)('spaces its cells %ipx apart', (gap, name) => {
    render(<Grid data-testid="grid" gap={gap} />);
    expect(grid()).toHaveClass(name);
  });

  it('changes its columns at breakpoints, from the narrowest', () => {
    render(<Grid data-testid="grid" columns={{ lg: 4, sm: 2 }} />);
    expect(columnClasses()).toEqual(['grid-cols-1', 'sm:grid-cols-2', 'lg:grid-cols-4']);
  });

  it('takes every breakpoint of the theme', () => {
    render(
      <Grid
        data-testid="grid"
        columns={{ base: 2, xs: 3, sm: 4, md: 6, lg: 12, xl: 6, '2xl': 4 }}
      />,
    );
    expect(columnClasses()).toEqual([
      'grid-cols-2',
      'xs:grid-cols-3',
      'sm:grid-cols-4',
      'md:grid-cols-6',
      'lg:grid-cols-12',
      'xl:grid-cols-6',
      '2xl:grid-cols-4',
    ]);
  });

  it('takes the meaning of its content with render', () => {
    render(
      <Grid render={<ul />} aria-label="Plans">
        <li>One</li>
      </Grid>,
    );
    expect(screen.getByRole('list', { name: 'Plans' })).toHaveClass('grid');
  });

  it('forwards the ref and every prop, and lets the caller’s classes win', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Grid ref={ref} data-testid="grid" id="plans" columns={4} className="grid-cols-5 gap-x-10" />,
    );
    expect(ref.current).toBe(grid());
    expect(grid()).toHaveAttribute('id', 'plans');
    expect(columnClasses()).toEqual(['grid-cols-5']);
    expect(grid()).toHaveClass('gap-2', 'gap-x-10');
  });
});
