import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectStoriesAccessible } from '../../../test/a11y';
import { ScrollArea } from './scroll-area';
import * as stories from './scroll-area.stories';

const part = (slot: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-slot="scroll-area${slot}"]`),
];
const root = () => part('')[0]!;
const viewport = () => part('-viewport')[0]!;
const bars = () => part('-scrollbar').map((bar) => bar.dataset.orientation);

describe('ScrollArea', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('names the element that scrolls, as a region', () => {
    render(
      <>
        <h2 id="title">Members</h2>
        <p id="hint">Six people</p>
        <ScrollArea aria-labelledby="title" aria-describedby="hint">
          content
        </ScrollArea>
      </>,
    );
    const region = screen.getByRole('region', { name: 'Members' });
    expect(region).toBe(viewport());
    expect(region).toHaveAccessibleDescription('Six people');
    expect(root()).not.toHaveAttribute('aria-labelledby');
  });

  it('has no role without a name, and takes the one it is given', () => {
    const { rerender } = render(<ScrollArea>content</ScrollArea>);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    rerender(
      <ScrollArea role="group" aria-label="Files">
        content
      </ScrollArea>,
    );
    expect(screen.getByRole('group', { name: 'Files' })).toBe(viewport());
  });

  it('is no Tab stop with nothing to scroll', () => {
    render(<ScrollArea>content</ScrollArea>);
    expect(viewport()).toHaveAttribute('tabindex', '-1');
  });

  it.each([
    ['vertical', ['vertical']],
    ['horizontal', ['horizontal']],
    ['both', ['vertical', 'horizontal']],
  ] as const)('has the scrollbars of %s, hidden from screen readers', (orientation, expected) => {
    render(<ScrollArea orientation={orientation}>content</ScrollArea>);
    expect(bars()).toEqual(expected);
    for (const bar of part('-scrollbar')) expect(bar).toHaveAttribute('aria-hidden', 'true');
  });

  it('is vertical on a surface unless told otherwise', () => {
    const { rerender } = render(<ScrollArea>content</ScrollArea>);
    expect(bars()).toEqual(['vertical']);
    expect(root()).toHaveClass('bg-surface-raised', 'rounded-xl', 'shadow-elevation-1');
    rerender(<ScrollArea surface={false}>content</ScrollArea>);
    expect(root()).not.toHaveClass('bg-surface-raised', 'rounded-xl', 'shadow-elevation-1');
  });

  it('forwards to the root, and onScroll to the viewport', () => {
    const ref = createRef<HTMLDivElement>();
    const viewportRef = createRef<HTMLDivElement>();
    const onClick = vi.fn();
    const onScroll = vi.fn();
    render(
      <ScrollArea
        ref={ref}
        id="area"
        data-kind="files"
        className="h-60"
        style={{ maxWidth: 100 }}
        onClick={onClick}
        onScroll={onScroll}
        viewportProps={{ ref: viewportRef, className: 'snap-y', style: { scrollPadding: 8 } }}
        contentProps={{ className: 'p-0', style: { display: 'flex' } }}
      >
        content
      </ScrollArea>,
    );
    expect(ref.current).toBe(root());
    expect(root()).toHaveAttribute('id', 'area');
    expect(root()).toHaveAttribute('data-kind', 'files');
    expect(root()).toHaveClass('h-60');
    expect(root()).toHaveStyle({ maxWidth: '100px' });
    expect(viewportRef.current).toBe(viewport());
    expect(viewport()).toHaveClass('snap-y');
    expect(viewport()).toHaveStyle({ scrollPadding: '8px', overflowY: 'scroll' });
    const content = part('-content')[0]!;
    expect(content).toHaveClass('p-0');
    expect(content).not.toHaveClass('p-2');
    expect(content).toHaveStyle({ display: 'flex' });
    fireEvent.click(content);
    fireEvent.scroll(viewport());
    expect(onClick).toHaveBeenCalledOnce();
    expect(onScroll).toHaveBeenCalledOnce();
  });

  it('is dragging from the press on a scrollbar to the release', () => {
    render(<ScrollArea>content</ScrollArea>);
    const bar = part('-scrollbar')[0]!;
    fireEvent.pointerDown(bar, { button: 2 });
    expect(bar).not.toHaveAttribute('data-dragging');
    for (const end of ['pointerUp', 'pointerCancel', 'lostPointerCapture'] as const) {
      fireEvent.pointerDown(bar, { button: 0 });
      expect(bar).toHaveAttribute('data-dragging');
      fireEvent[end](bar);
      expect(bar).not.toHaveAttribute('data-dragging');
    }
  });

  it('works in Strict Mode, nested', () => {
    const { unmount } = render(
      <StrictMode>
        <ScrollArea aria-label="Outer">
          <ScrollArea aria-label="Inner" orientation="horizontal">
            content
          </ScrollArea>
        </ScrollArea>
      </StrictMode>,
    );
    expect(screen.getByRole('region', { name: 'Inner' })).toBeInTheDocument();
    unmount();
  });
});
