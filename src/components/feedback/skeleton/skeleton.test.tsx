import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Skeleton } from './skeleton';
import { SkeletonContent } from './skeleton-content';

describe('Skeleton', () => {
  it('is a pulsing text line hidden from screen readers', () => {
    const { container } = render(<Skeleton />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.firstChild).toHaveClass('h-3', 'animate-pulse', 'motion-reduce:animate-none');
  });

  it.each([
    ['title', 'h-5'],
    ['circle', 'size-12'],
    ['button', 'h-10'],
    ['block', 'h-28'],
  ] as const)('shapes %s', (shape, className) => {
    const { container } = render(<Skeleton shape={shape} />);
    expect(container.firstChild).toHaveClass(className);
  });

  it('can be resized with className', () => {
    const { container } = render(<Skeleton className="w-33" />);
    expect(container.firstChild).toHaveClass('w-33');
    expect(container.firstChild).not.toHaveClass('w-full');
  });
});

describe('SkeletonContent', () => {
  const view = (loading: boolean) => (
    <SkeletonContent data-testid="region" loading={loading} skeleton={<Skeleton />}>
      <button>Open</button>
    </SkeletonContent>
  );

  const busy = () => screen.getByTestId('region').querySelector('[aria-busy="true"]');

  it('shows only the skeleton while loading', () => {
    render(view(true));
    expect(busy()).toBeInTheDocument();
    expect(screen.getByTestId('region').querySelector('[data-shape]')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('swaps the skeleton for the content and back', async () => {
    const { rerender } = render(view(true));
    rerender(view(false));
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument();
    expect(busy()).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId('region').querySelector('[data-shape]')).not.toBeInTheDocument(),
    );

    rerender(view(true));
    await waitFor(() => expect(screen.queryByRole('button')).not.toBeInTheDocument());
    expect(screen.getByTestId('region').querySelector('[data-shape]')).toBeInTheDocument();
  });

  it('keeps the two stacked whatever className lays out', () => {
    render(
      <SkeletonContent className="flex flex-col" loading skeleton={<Skeleton />}>
        Done
      </SkeletonContent>,
    );
    expect(document.querySelector('[data-shape]')!.closest('.grid')).toBeInTheDocument();
  });
});
