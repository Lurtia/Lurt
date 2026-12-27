import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Badge } from './badge';

const badge = () => screen.getByTestId('badge');

describe('Badge', () => {
  it('is soft and neutral by default, without a dot', () => {
    render(<Badge data-testid="badge">Draft</Badge>);
    expect(badge()).toHaveTextContent('Draft');
    expect(badge()).toHaveClass('bg-neutral-soft', 'text-text', 'h-6', 'text-label-xs');
    expect(badge().querySelector('[aria-hidden]')).not.toBeInTheDocument();
  });

  it.each([
    ['soft', 'success', 'bg-success-soft'],
    ['solid', 'accent', 'bg-accent'],
    ['solid', 'warning', 'bg-warning'],
    ['outline', 'neutral', 'border-line-input'],
    ['outline', 'danger', 'border-danger'],
  ] as const)('styles %s %s', (variant, tone, expected) => {
    render(
      <Badge data-testid="badge" variant={variant} tone={tone}>
        Label
      </Badge>,
    );
    expect(badge()).toHaveClass(expected, 'motion-state');
  });

  it('adds and removes the dot', async () => {
    const { rerender } = render(
      <Badge data-testid="badge" dot>
        Live
      </Badge>,
    );
    expect(badge().querySelector('.motion-collapse-x')).toBeInTheDocument();
    rerender(<Badge data-testid="badge">Live</Badge>);
    await waitFor(() =>
      expect(badge().querySelector('.motion-collapse-x')).not.toBeInTheDocument(),
    );
  });

  it('takes text put together from several parts as one label', async () => {
    const count = (n: number) => <Badge data-testid="badge">{n} seats</Badge>;
    const { rerender } = render(count(3));
    expect(badge()).toHaveTextContent(/^3 seats$/);
    rerender(count(4));
    await waitFor(() => expect(badge()).toHaveTextContent(/^4 seats$/));
  });

  it('is never wider than its container, and ends a long label in an ellipsis', () => {
    render(<Badge data-testid="badge">A long label</Badge>);
    expect(badge()).toHaveClass('max-w-full', 'overflow-clip');
    expect(screen.getByText('A long label')).toHaveClass('truncate');
  });

  it('keeps elements and the spaces between them in one label', () => {
    render(
      <Badge>
        <strong>3</strong> seats
      </Badge>,
    );
    const label = screen.getByText('3').parentElement!;
    expect(label).toHaveTextContent('3 seats');
    expect(label).toHaveClass('truncate');
  });

  it('replaces a changed label', async () => {
    const { rerender } = render(<Badge data-testid="badge">Pending</Badge>);
    rerender(<Badge data-testid="badge">Deployed</Badge>);
    await waitFor(() => expect(badge()).toHaveTextContent(/^Deployed$/));
  });
});
