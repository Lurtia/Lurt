// A heading is not interactive and holds no state, so keyboard, focus, controlled
// values, disabled and forms do not apply to it.
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Heading, type HeadingLevel } from './heading';
import * as stories from './heading.stories';
import { headingVariants } from './text-variants';

const displays: HeadingLevel[] = [
  'display-2xl',
  'display-xl',
  'display-lg',
  'display-md',
  'display-sm',
  'display-xs',
];

describe('Heading', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is an h1 in the largest display style by default', () => {
    render(<Heading>Calm interfaces</Heading>);
    expect(screen.getByRole('heading', { level: 1, name: 'Calm interfaces' })).toHaveClass(
      'text-display-2xl',
      'text-text',
    );
  });

  it.each(displays)('draws %s on an h1', (level) => {
    render(<Heading level={level}>Title</Heading>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass(`text-${level}`);
  });

  it.each([1, 2, 3, 4, 5, 6] as const)('draws h%i on the element of that rank', (rank) => {
    render(<Heading level={`h${rank}`}>Title</Heading>);
    expect(screen.getByRole('heading', { level: rank })).toHaveClass(`text-heading-h${rank}`);
  });

  it('leaves the element to the caller', () => {
    render(
      <Heading level="display-xs" render={<h2 />}>
        Billing
      </Heading>,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveClass('text-display-xs');
  });

  it('forwards its ref, attributes and handlers', () => {
    const ref = createRef<HTMLHeadingElement>();
    const onClick = vi.fn();
    render(
      <StrictMode>
        <Heading
          ref={ref}
          id="title"
          data-testid="title"
          aria-describedby="about"
          style={{ maxWidth: 200 }}
          className="text-display-sm text-accent"
          onClick={onClick}
        >
          Billing
        </Heading>
      </StrictMode>,
    );
    const heading = screen.getByTestId('title');
    expect(ref.current).toBe(heading);
    expect(heading).toHaveAttribute('id', 'title');
    expect(heading).toHaveAttribute('aria-describedby', 'about');
    expect(heading).toHaveStyle({ maxWidth: '200px' });
    // The caller's classes win.
    expect(heading).toHaveClass('text-display-sm', 'text-accent');
    expect(heading).not.toHaveClass('text-display-2xl', 'text-text');
    fireEvent.click(heading);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('stays the same element while its level changes', () => {
    const { rerender } = render(
      <Heading level="h2" render={<h2 />}>
        Title
      </Heading>,
    );
    const heading = screen.getByRole('heading');
    rerender(
      <Heading level="display-md" render={<h2 />}>
        Title
      </Heading>,
    );
    expect(screen.getByRole('heading')).toBe(heading);
    expect(heading).toHaveClass('text-display-md');
  });

  it('takes no room when it is empty', async () => {
    const { container } = render(<Heading>{''}</Heading>);
    expect(container.firstElementChild).toHaveClass('empty:hidden');
    // jsdom does not apply the class, so axe would still see an empty heading.
    await expectNoA11yViolations(container, { disableRules: ['empty-heading'] });
  });

  it('can style an element of the caller', () => {
    expect(headingVariants({ level: 'h3' })).toContain('text-heading-h3');
    expect(headingVariants()).toContain('text-display-2xl');
  });
});
