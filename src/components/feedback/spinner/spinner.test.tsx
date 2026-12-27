import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Presence } from '../../../lib/presence';
import { Spinner } from './spinner';

describe('Spinner', () => {
  it('is a status that says it is loading', () => {
    render(<Spinner />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading');
  });

  it('takes its own label', () => {
    render(<Spinner label="Saving" />);
    expect(screen.getByRole('status')).toHaveTextContent('Saving');
  });

  it('is hidden from screen readers without a label', () => {
    const { container } = render(<Spinner label={null} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });

  it.each([
    ['sm', 'size-4', '2'],
    ['md', 'size-6', '3'],
    ['lg', 'size-8', '4'],
    ['xl', 'size-12', '5'],
  ] as const)('draws size %s with its line width', (size, className, line) => {
    render(<Spinner size={size} />);
    const spinner = screen.getByRole('status');
    expect(spinner).toHaveClass(className);
    expect(spinner.querySelector('[stroke-linecap="round"]')).toHaveAttribute('stroke-width', line);
    expect(spinner.querySelector('svg')).toHaveClass('animate-spinner');
  });

  it('is accent by default and can be neutral', () => {
    const { rerender } = render(<Spinner />);
    expect(screen.getByRole('status')).toHaveClass('text-accent');
    rerender(<Spinner tone="neutral" />);
    expect(screen.getByRole('status')).toHaveClass('text-text-muted');
  });

  it('keeps its hidden label inside itself', () => {
    render(<Spinner />);
    expect(screen.getByRole('status')).toHaveClass('relative');
  });

  it('can be animated out with Presence', async () => {
    const { rerender } = render(
      <Presence present>
        <Spinner />
      </Presence>,
    );
    rerender(
      <Presence present={false}>
        <Spinner />
      </Presence>,
    );
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
  });
});
