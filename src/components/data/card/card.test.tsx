import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Card, CardActions, CardDescription, CardTitle } from './card';

describe('Card', () => {
  it('has a title, a description and actions', () => {
    render(
      <Card>
        <CardTitle>Storage</CardTitle>
        <CardDescription>6.2 GB used.</CardDescription>
        <CardActions>
          <button type="button">Open</button>
        </CardActions>
      </Card>,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Storage' })).toBeInTheDocument();
    expect(screen.getByText('6.2 GB used.')).toHaveClass('text-text-muted');
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument();
  });

  it.each([
    [undefined, 'shadow-elevation-1'],
    ['soft', 'shadow-soft-3'],
    ['outlined', 'border-line'],
    ['flat', 'bg-surface-hover'],
  ] as const)('styles the %s variant', (variant, expected) => {
    render(
      <Card {...(variant ? { variant } : {})} data-testid="card">
        x
      </Card>,
    );
    expect(screen.getByTestId('card')).toHaveClass(expected, 'motion-state', 'rounded-xl');
  });

  it('can be a link that takes focus', async () => {
    render(<Card render={<a href="/docs" />}>Documentation</Card>);
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'Documentation' })).toHaveFocus();
  });

  it('lets the title be another heading level', () => {
    render(<CardTitle render={<h2 />}>Plan</CardTitle>);
    expect(screen.getByRole('heading', { level: 2, name: 'Plan' })).toBeInTheDocument();
  });
});
