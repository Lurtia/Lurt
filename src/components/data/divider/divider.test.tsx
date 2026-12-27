import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Divider } from './divider';

describe('Divider', () => {
  it('is a horizontal separator', () => {
    render(<Divider />);
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it('insets its line', () => {
    render(<Divider variant="inset" />);
    expect(screen.getByRole('separator')).toHaveClass('px-4');
  });

  it('can be vertical', () => {
    render(<Divider variant="vertical" />);
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical');
    expect(screen.getByRole('separator')).toHaveClass('w-px', 'h-10', 'bg-divider');
  });

  it('keeps its label readable between two hidden lines', () => {
    const { container } = render(<Divider>or continue with</Divider>);
    expect(screen.getByText('or continue with')).toHaveClass('text-label-xs', 'text-text-muted');
    expect(container.querySelectorAll('[aria-hidden]')).toHaveLength(2);
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
  });
});
