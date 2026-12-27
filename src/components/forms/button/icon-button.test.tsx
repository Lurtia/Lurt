import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Plus } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { IconButton } from './icon-button';

describe('IconButton', () => {
  it('is named by aria-label', () => {
    render(
      <IconButton aria-label="Add">
        <Plus />
      </IconButton>,
    );
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });

  it.each([
    ['sm', 'size-8'],
    ['md', 'size-10'],
    ['lg', 'size-12'],
  ] as const)('sizes %s', (size, expected) => {
    render(
      <IconButton aria-label="Add" size={size}>
        <Plus />
      </IconButton>,
    );
    expect(screen.getByRole('button')).toHaveClass(expected, 'rounded-full');
  });

  it('shows the spinner and ignores clicks while loading', async () => {
    const onClick = vi.fn();
    render(
      <IconButton aria-label="Add" loading onClick={onClick}>
        <Plus />
      </IconButton>,
    );
    const button = screen.getByRole('button');
    await userEvent.click(button);
    const [icon, spinner] = [...button.querySelectorAll('.motion-swap')];
    expect(icon).toHaveAttribute('data-inactive');
    expect(spinner).not.toHaveAttribute('data-inactive');
    expect(spinner?.querySelector('svg')).toHaveClass('animate-spinner');
    expect(onClick).not.toHaveBeenCalled();
  });
});
