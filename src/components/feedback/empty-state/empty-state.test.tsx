import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { EmptyState } from './empty-state';

const icon = (container: HTMLElement) =>
  container
    .querySelector('svg')
    ?.getAttribute('class')
    ?.match(/lucide-([a-z-]+)/)?.[1];

describe('EmptyState', () => {
  it('shows its title and description', () => {
    render(<EmptyState title="No projects yet" description="Create your first project." />);
    expect(screen.getByText('No projects yet')).toBeInTheDocument();
    expect(screen.getByText('Create your first project.')).toBeInTheDocument();
  });

  it.each([
    ['no-data', 'folder'],
    ['no-results', 'search'],
    ['error', 'triangle-exclamation-point'],
  ] as const)('has the icon of type %s', (type, name) => {
    const { container } = render(<EmptyState type={type} title="Title" />);
    expect(icon(container)).toBe(name);
  });

  it('takes its own icon', () => {
    render(<EmptyState title="Title" icon={<span data-testid="mine" />} />);
    expect(screen.getByTestId('mine')).toBeInTheDocument();
  });

  it('runs its action', async () => {
    const onClick = vi.fn();
    render(<EmptyState title="Title" action={<button onClick={onClick}>Try again</button>} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('sizes default and compact', () => {
    const { rerender } = render(<EmptyState data-testid="empty" title="Title" />);
    expect(screen.getByTestId('empty')).toHaveClass('p-8');
    expect(screen.getByText('Title')).toHaveClass('text-heading-h4');
    rerender(<EmptyState data-testid="empty" size="compact" title="Title" />);
    expect(screen.getByTestId('empty')).toHaveClass('p-5');
    expect(screen.getByText('Title')).toHaveClass('text-body-md-semibold');
  });

  it('leaves only the new content after a change of type', async () => {
    const { rerender } = render(<EmptyState type="no-data" title="No projects yet" />);
    rerender(<EmptyState type="error" title="Something went wrong" />);
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('No projects yet')).not.toBeInTheDocument());
  });
});
