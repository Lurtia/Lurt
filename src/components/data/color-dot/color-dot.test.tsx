// A dot is decoration or a small image: keyboard, focus, controlled state,
// disabled and forms do not apply to it.
import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { ColorDot } from './color-dot';
import * as stories from './color-dot.stories';

const dot = () => document.querySelector('span') as HTMLSpanElement;

describe('ColorDot', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is hidden from screen readers without a name', () => {
    render(<ColorDot color="rgb(255, 0, 0)" />);
    expect(dot()).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(dot().style.backgroundColor).toBe('rgb(255, 0, 0)');
  });

  it('is an image where it stands alone', () => {
    render(<ColorDot aria-label="Done" />);
    expect(screen.getByRole('img', { name: 'Done' })).not.toHaveAttribute('aria-hidden');
  });

  it('forwards its ref, class, style and attributes', () => {
    const ref = createRef<HTMLSpanElement>();
    render(<ColorDot ref={ref} className="size-3" style={{ marginTop: 2 }} data-testid="dot" />);
    const element = screen.getByTestId('dot');
    expect(ref.current).toBe(element);
    expect(element).toHaveClass('size-3');
    expect(element).not.toHaveClass('size-2.5');
    expect(element.style.marginTop).toBe('2px');
  });
});
