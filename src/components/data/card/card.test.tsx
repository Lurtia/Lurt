import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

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

  it('is a plain surface by default: no control and no hover', () => {
    render(<Card data-testid="card">x</Card>);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByTestId('card').tagName).toBe('DIV');
    expect(screen.getByTestId('card').className).not.toMatch(/hover:|active:|cursor-pointer/);
  });

  it.each([
    ['elevated', 'not-disabled:hover:shadow-elevation-4'],
    ['soft', 'not-disabled:hover:shadow-soft-5'],
    ['outlined', 'not-disabled:hover:border-line-input'],
    ['flat', 'not-disabled:hover:bg-row-hover'],
  ] as const)('gives an interactive %s card a hover', (variant, expected) => {
    render(
      <Card interactive variant={variant}>
        x
      </Card>,
    );
    expect(screen.getByRole('button')).toHaveClass(expected, 'cursor-pointer');
  });

  it('is a button when interactive, pressed by pointer and keyboard', async () => {
    const onClick = vi.fn();
    render(
      <Card interactive onClick={onClick}>
        <CardTitle>Storage</CardTitle>
        <CardDescription>6.2 GB used.</CardDescription>
      </Card>,
    );
    const card = screen.getByRole('button', { name: /Storage/ });
    expect(card).toHaveAttribute('type', 'button');
    // Only phrasing content inside a button.
    expect(card.querySelector('h3, p, div')).not.toBeInTheDocument();

    await userEvent.tab();
    expect(card).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await userEvent.click(card);
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('cannot be pressed while disabled', async () => {
    const onClick = vi.fn();
    render(
      <Card interactive disabled onClick={onClick}>
        x
      </Card>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('can be a link that takes focus', async () => {
    render(
      <Card interactive render={<a href="/docs" />}>
        <CardTitle>Documentation</CardTitle>
      </Card>,
    );
    await userEvent.tab();
    const link = screen.getByRole('link', { name: 'Documentation' });
    expect(link).toHaveFocus();
    expect(link).not.toHaveAttribute('type');
    expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument();
  });

  it('lets the title be another heading level', () => {
    render(<CardTitle render={<h2 />}>Plan</CardTitle>);
    expect(screen.getByRole('heading', { level: 2, name: 'Plan' })).toBeInTheDocument();
  });
});
