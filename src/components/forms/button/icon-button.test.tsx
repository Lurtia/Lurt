import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Plus } from 'lucide-react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { IconButton } from './icon-button';
import * as stories from './icon-button.stories';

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
    ['2xs', 'size-6'],
    ['xs', 'size-7'],
    ['sm', 'size-8'],
    ['md', 'size-10'],
    ['lg', 'size-12'],
  ] as const)('sizes %s', (size, expected) => {
    render(
      <IconButton aria-label="Add" size={size}>
        <Plus />
      </IconButton>,
    );
    expect(screen.getByRole('button')).toHaveClass(expected, 'rounded-control');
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
    const [icon, spinner] = [...button.querySelectorAll('.motion-swap:not([data-icon-layer])')];
    expect(icon).toHaveAttribute('data-inactive');
    expect(spinner).not.toHaveAttribute('data-inactive');
    expect(spinner?.querySelector('svg')).toHaveClass('animate-spinner');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('passes ref and attributes to the button', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <IconButton ref={ref} aria-label="Add" data-track="add" aria-busy="true">
        <Plus />
      </IconButton>,
    );
    const button = screen.getByRole('button');
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute('data-track', 'add');
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('keeps its name and focus while loading, and says so', async () => {
    const button = (loading: boolean) => (
      <IconButton aria-label="Add" loading={loading}>
        <Plus />
      </IconButton>
    );
    const { rerender } = render(button(false));
    await userEvent.tab();
    rerender(button(true));
    expect(screen.getByRole('button', { name: 'Add' })).toHaveFocus();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Loading'));

    // The spinner leaves with the loading.
    rerender(button(false));
    await waitFor(() => expect(screen.getByRole('button').querySelectorAll('svg')).toHaveLength(1));
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));
});
