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

  it.each([
    ['no-data', 'bg-row'],
    ['no-results', 'bg-row'],
    ['error', 'bg-danger-soft'],
  ] as const)('tones the icon of type %s by default', (type, className) => {
    const { container } = render(<EmptyState type={type} title="Title" />);
    expect(container.querySelector('[aria-hidden="true"]')).toHaveClass(className);
  });

  it('takes a tone apart from the type', () => {
    const { container } = render(<EmptyState type="error" tone="success" title="Title" />);
    const circle = container.querySelector('[aria-hidden="true"]');
    expect(circle).toHaveClass('bg-success-soft', 'text-success');
    expect(circle).not.toHaveClass('bg-danger-soft');
  });

  it('takes any colour for the icon', () => {
    const { container } = render(<EmptyState iconColor="rgb(122, 79, 208)" title="Title" />);
    expect(container.querySelector('[aria-hidden="true"]')).toHaveStyle({
      color: 'rgb(122, 79, 208)',
    });
  });

  it('can leave the icon out', () => {
    const { container } = render(<EmptyState icon={null} title="Title" />);
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument();
    expect(container.querySelector('svg')).not.toBeInTheDocument();
  });

  it('puts its own content between the description and the action', () => {
    render(
      <EmptyState title="Title" description="Description" action={<button>Act</button>}>
        <ul aria-label="Steps">
          <li>One</li>
        </ul>
      </EmptyState>,
    );
    const list = screen.getByRole('list', { name: 'Steps' });
    const following = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(screen.getByText('Description').compareDocumentPosition(list) & following).toBeTruthy();
    expect(list.compareDocumentPosition(screen.getByRole('button')) & following).toBeTruthy();
  });

  it('can be nothing but its own content', () => {
    render(
      <EmptyState data-testid="empty" icon={null}>
        <p>All of it is mine</p>
      </EmptyState>,
    );
    expect(screen.getByTestId('empty')).toHaveTextContent(/^All of it is mine$/);
  });

  it('keeps its own content working when it renders again', async () => {
    const view = (title: string) => (
      <EmptyState title={title}>
        <input aria-label="Name" />
      </EmptyState>
    );
    const { rerender } = render(view('One'));
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Lurt');
    rerender(view('Two'));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Lurt');
  });

  it('cross-fades its own states by swapKey', async () => {
    const { rerender } = render(<EmptyState swapKey="invite" title="Invite your team" />);
    rerender(<EmptyState swapKey="sent" title="Invites sent" />);
    expect(screen.getByText('Invites sent')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Invite your team')).not.toBeInTheDocument());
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
    expect(screen.getByRole('heading', { name: 'Title' })).toHaveClass('text-heading-h4');
    rerender(<EmptyState data-testid="empty" size="compact" title="Title" />);
    expect(screen.getByTestId('empty')).toHaveClass('p-5');
    expect(screen.getByRole('heading', { name: 'Title' })).toHaveClass('text-body-md-semibold');
  });

  it('leaves only the new content after a change of type', async () => {
    const { rerender } = render(<EmptyState type="no-data" title="No projects yet" />);
    rerender(<EmptyState type="error" title="Something went wrong" />);
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('No projects yet')).not.toBeInTheDocument());
  });
});
