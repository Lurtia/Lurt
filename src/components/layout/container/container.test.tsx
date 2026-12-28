import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { Container } from './container';
import * as stories from './container.stories';

// jsdom has no layout, so the widths are measured in container.e2e.ts. A
// container holds no state, takes no focus and has no role of its own.

const container = () => screen.getByTestId('container');

describe('Container', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is XS by default and centred', () => {
    render(<Container data-testid="container">Page</Container>);
    expect(container().tagName).toBe('DIV');
    expect(container()).toHaveClass('mx-auto', 'w-full', 'max-w-page-xs', 'px-4');
    expect(container()).not.toHaveAttribute('role');
  });

  it.each([
    ['xs', 'px-4'],
    ['sm', 'px-4'],
    ['md', 'px-6'],
    ['lg', 'px-6'],
    ['xl', 'px-6'],
    ['2xl', 'px-6'],
  ] as const)('has the width and padding of %s', (size, padding) => {
    render(<Container data-testid="container" size={size} />);
    expect(container()).toHaveClass(`max-w-page-${size}`, padding);
  });

  it('becomes a landmark with render', () => {
    render(<Container render={<main />}>Page</Container>);
    expect(screen.getByRole('main')).toHaveTextContent('Page');
  });

  it('forwards the ref and every prop, and lets the caller’s classes win', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Container ref={ref} data-testid="container" id="page" className="max-w-none px-0" />);
    expect(ref.current).toBe(container());
    expect(container()).toHaveAttribute('id', 'page');
    expect(container()).toHaveClass('max-w-none', 'px-0');
    expect(container()).not.toHaveClass('max-w-page-xs', 'px-4');
  });
});
