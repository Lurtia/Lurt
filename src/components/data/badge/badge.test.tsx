import { act, render, screen, waitFor } from '@testing-library/react';
import { createRef, StrictMode, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { Badge } from './badge';
import * as stories from './badge.stories';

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
    expect(badge()).toHaveClass(expected, 'motion-badge');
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

  it('draws a dot in a colour of its own, without `dot`', async () => {
    const dot = () => badge().querySelector<HTMLElement>('[data-slot=label-dot]');
    const { rerender } = render(
      <Badge data-testid="badge" dotColor="#d946ef">
        Design
      </Badge>,
    );
    expect(dot()).toHaveStyle({ backgroundColor: '#d946ef' });
    expect(badge()).not.toHaveAttribute('dotColor');

    rerender(<Badge data-testid="badge">Design</Badge>);
    // Its colour stays while it leaves.
    if (dot()) expect(dot()).toHaveStyle({ backgroundColor: '#d946ef' });
    await waitFor(() => expect(dot()).not.toBeInTheDocument());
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

  it('takes an empty label, zero and no label at all', () => {
    const { rerender } = render(<Badge data-testid="badge">{''}</Badge>);
    expect(badge()).toHaveTextContent(/^$/);
    rerender(<Badge data-testid="badge">{0}</Badge>);
    expect(badge()).toHaveTextContent(/0$/);
    rerender(<Badge data-testid="badge" />);
    expect(badge()).toBeInTheDocument();
  });

  it('keeps a border on every variant, clear unless outlined', () => {
    const { rerender } = render(<Badge data-testid="badge" tone="danger" />);
    expect(badge()).toHaveClass('border', 'border-transparent');
    rerender(<Badge data-testid="badge" tone="danger" variant="outline" />);
    expect(badge()).toHaveClass('border', 'border-danger');
    expect(badge()).not.toHaveClass('border-transparent');
  });

  it('forwards the ref, props and handlers to the span', () => {
    const ref = createRef<HTMLSpanElement>();
    const onClick = vi.fn();
    render(
      <Badge
        ref={ref}
        id="status"
        data-testid="badge"
        aria-label="Build status"
        className="px-4"
        style={{ marginInlineStart: 4 }}
        onClick={onClick}
      >
        Passing
      </Badge>,
    );
    expect(ref.current).toBe(badge());
    expect(ref.current?.tagName).toBe('SPAN');
    expect(badge()).toHaveAttribute('id', 'status');
    expect(badge()).toHaveAttribute('aria-label', 'Build status');
    expect(badge()).toHaveClass('px-4');
    expect(badge()).not.toHaveClass('px-[9px]');
    expect(badge()).toHaveStyle({ marginInlineStart: '4px' });
    badge().click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('keeps the dot out of the accessibility tree and adds no role or Tab stop', () => {
    render(
      <Badge data-testid="badge" dot>
        Live
      </Badge>,
    );
    expect(badge().querySelector('.motion-collapse-x')).toHaveAttribute('aria-hidden', 'true');
    expect(badge()).not.toHaveAttribute('role');
    expect(badge()).not.toHaveAttribute('tabindex');
  });

  it('replaces a changed label', async () => {
    const { rerender } = render(<Badge data-testid="badge">Pending</Badge>);
    rerender(<Badge data-testid="badge">Deployed</Badge>);
    await waitFor(() => expect(badge()).toHaveTextContent(/^Deployed$/));
  });

  it('has one label after changes in Strict Mode', async () => {
    const label = (text: string) => (
      <StrictMode>
        <Badge data-testid="badge">{text}</Badge>
      </StrictMode>
    );
    const { rerender } = render(label('One'));
    for (const text of ['Two', 'Three', 'One']) rerender(label(text));
    await waitFor(() => expect(badge()).toHaveTextContent(/^One$/));
  });

  describe('while labels are still fading', () => {
    const finish: (() => void)[] = [];
    const original = Element.prototype.getAnimations;

    afterEach(() => {
      Element.prototype.getAnimations = original;
      finish.length = 0;
    });

    // jsdom has no transitions: stand in one that the test ends.
    const holdExits = () => {
      Element.prototype.getAnimations = function () {
        if (!this.hasAttribute('data-ending-style')) return [];
        const finished = new Promise<void>((resolve) => finish.push(resolve));
        return [
          { finished, effect: { getComputedTiming: () => ({ endTime: 100 }) } },
        ] as unknown as Animation[];
      };
    };

    const layer = (text: string) => screen.getByText(text).parentElement!;

    it('fades a label of elements when what it reads changes, and only then', () => {
      holdExits();
      const Icon = () => <svg aria-hidden />;
      const Other = () => <svg aria-hidden />;
      const label = (icon: ReactNode, text: string, className?: string) => (
        <Badge data-testid="badge">
          {icon}
          <strong className={className}>{text}</strong>
        </Badge>
      );
      const layers = () => [...badge().lastElementChild!.children];
      const { rerender } = render(label(<Icon />, 'Verified'));
      const first = layers()[0]!;

      // Another look, the same reading: the same nodes.
      rerender(label(<Icon />, 'Verified', 'italic'));
      expect(layers()).toEqual([first]);

      rerender(label(<Icon />, 'Failed', 'italic'));
      expect(layers()).toHaveLength(2);
      expect(first).toHaveAttribute('inert');
      expect(first).toHaveTextContent('Verified');

      // The icon alone.
      rerender(label(<Other />, 'Failed', 'italic'));
      expect(layers()).toHaveLength(3);
    });

    it('keeps each until it has faded, in its place', async () => {
      holdExits();
      const { rerender } = render(<Badge data-testid="badge">One</Badge>);
      const first = layer('One');
      rerender(<Badge data-testid="badge">Two</Badge>);
      rerender(<Badge data-testid="badge">Three</Badge>);
      expect(first).toBeInTheDocument();
      expect(layer('One')).toHaveAttribute('inert');
      expect(layer('Two')).toHaveAttribute('inert');
      expect(layer('Three')).not.toHaveAttribute('inert');

      // Back to the first: the same node, which did not move.
      rerender(<Badge data-testid="badge">One</Badge>);
      expect(layer('One')).toBe(first);
      expect(first).not.toHaveAttribute('inert');
      expect(first.parentElement!.firstElementChild).toBe(first);

      await act(async () => finish.forEach((end) => end()));
      expect(badge()).toHaveTextContent(/^One$/);
    });
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));
});
