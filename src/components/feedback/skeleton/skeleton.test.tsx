import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { hasFocus } from '../../../lib/has-focus';
import { renderInShadow } from '../../../test/shadow';
import { Skeleton } from './skeleton';
import * as stories from './skeleton.stories';
import { SkeletonContent, type SkeletonContentProps } from './skeleton-content';

it('has accessible stories', () => expectStoriesAccessible(stories));

describe('Skeleton', () => {
  it('is a pulsing text line hidden from screen readers', () => {
    const { container } = render(<Skeleton />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.firstChild).toHaveClass('h-3', 'animate-pulse', 'motion-reduce:animate-none');
  });

  it.each([
    ['title', 'h-5'],
    ['circle', 'size-12'],
    ['button', 'h-10'],
    ['block', 'h-28'],
  ] as const)('shapes %s', (shape, className) => {
    const { container } = render(<Skeleton shape={shape} />);
    expect(container.firstChild).toHaveClass(className);
  });

  it('can be resized with className', () => {
    const { container } = render(<Skeleton className="w-33" />);
    expect(container.firstChild).toHaveClass('w-33');
    expect(container.firstChild).not.toHaveClass('w-full');
  });

  it('forwards the ref, attributes and handlers', () => {
    const ref = createRef<HTMLSpanElement>();
    const onClick = vi.fn();
    render(
      <Skeleton
        ref={ref}
        id="avatar"
        data-testid="shape"
        aria-label="Avatar"
        style={{ width: 132 }}
        onClick={onClick}
      />,
    );
    const element = screen.getByTestId('shape');
    expect(ref.current).toBe(element);
    expect(element).toHaveAttribute('id', 'avatar');
    expect(element).toHaveAttribute('aria-label', 'Avatar');
    expect(element).toHaveStyle({ width: '132px' });
    element.click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('SkeletonContent', () => {
  const view = (loading: boolean, props?: Partial<SkeletonContentProps>) => (
    <SkeletonContent data-testid="region" skeleton={<Skeleton />} {...props} loading={loading}>
      {props && 'children' in props ? props.children : <button>Open</button>}
    </SkeletonContent>
  );
  const region = () => screen.getByTestId('region');
  const busy = () => region().querySelector('[aria-busy="true"]');
  const skeleton = () => region().querySelector('[data-shape]');
  const gone = () => waitFor(() => expect(skeleton()).not.toBeInTheDocument());

  it('shows only the skeleton while loading', () => {
    render(view(true));
    expect(busy()).toBeInTheDocument();
    expect(skeleton()).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('hides whatever the skeleton is made of', () => {
    render(view(true, { skeleton: <div>Placeholder</div> }));
    expect(screen.getByText('Placeholder').closest('[aria-hidden]')).toBeInTheDocument();
  });

  it('swaps the skeleton for the content and back', async () => {
    const { rerender } = render(view(true));
    rerender(view(false));
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument();
    expect(busy()).not.toBeInTheDocument();
    await gone();

    rerender(view(true));
    await waitFor(() => expect(screen.queryByRole('button')).not.toBeInTheDocument());
    expect(skeleton()).toBeInTheDocument();
  });

  it('announces the loading from a live region that was there before the words', async () => {
    // What the server sends, and the first paint: the region, still empty.
    expect(renderToString(view(true))).toContain('<span role="status" class="sr-only"></span>');

    const { rerender } = render(view(true));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Loading'));
    expect(screen.getByRole('status').closest('[aria-busy]')).toBeNull();

    rerender(view(false));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    rerender(view(true));
    expect(screen.getByRole('status')).toHaveTextContent('Loading');
  });

  it('says nothing about content that was never loading', () => {
    render(view(false));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('takes a translated label, or none', () => {
    const { rerender } = render(view(true, { loadingLabel: 'Wczytywanie' }));
    expect(screen.getByRole('status')).toHaveTextContent('Wczytywanie');
    rerender(view(true, { loadingLabel: null }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('is accessible while loading and once loaded', async () => {
    const { rerender } = render(view(true));
    await expectNoA11yViolations();
    rerender(view(false));
    await gone();
    await expectNoA11yViolations();
  });

  it('forwards the ref, attributes and handlers to its own element', () => {
    const ref = createRef<HTMLDivElement>();
    const onClick = vi.fn();
    render(
      view(false, {
        ref,
        id: 'profile',
        className: 'p-6',
        style: { width: 320 },
        'aria-label': 'Profile',
        onClick,
      }),
    );
    expect(ref.current).toBe(region());
    expect(region()).toHaveAttribute('id', 'profile');
    expect(region()).toHaveAttribute('aria-label', 'Profile');
    expect(region()).toHaveClass('p-6');
    expect(region()).toHaveStyle({ width: '320px' });
    screen.getByRole('button').click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('keeps the content it showed while it fades out, whatever the parent clears', () => {
    // Held open, as a real transition would hold it.
    const finished = new Promise<Animation>(() => {});
    Element.prototype.getAnimations = () => [
      { finished, effect: { getComputedTiming: () => ({ endTime: 120 }) } } as never,
    ];
    try {
      const { rerender } = render(view(false, { children: <p>Ada</p> }));
      rerender(view(true, { children: <p /> }));
      expect(screen.getByText('Ada').closest('[inert]')).toBeInTheDocument();
    } finally {
      delete (Element.prototype as Partial<Element>).getAnimations;
    }
  });

  it('ends on the last state after fast toggling', async () => {
    const { rerender } = render(view(true));
    for (const loading of [false, true, false, true, false]) rerender(view(loading));
    await gone();
    expect(screen.getAllByRole('button', { name: 'Open' })).toHaveLength(1);
  });

  it('keeps focus on itself when the content it was in starts loading again', async () => {
    const { rerender } = render(view(false));
    act(() => screen.getByRole('button').focus());
    rerender(view(true));
    expect(region()).toHaveFocus();
    // A window that loses focus blurs the element, which keeps it.
    fireEvent.blur(region());
    expect(region()).toHaveAttribute('tabindex', '-1');
    act(() => region().blur());
    expect(region()).not.toHaveAttribute('tabindex');
  });

  it('keeps a tabIndex the caller gave it', () => {
    const { rerender } = render(view(false, { tabIndex: 0 }));
    act(() => screen.getByRole('button').focus());
    rerender(view(true, { tabIndex: 0 }));
    expect(region()).toHaveFocus();
    act(() => region().blur());
    expect(region()).toHaveAttribute('tabindex', '0');
  });

  it('leaves focus alone when it was somewhere else', () => {
    const page = (loading: boolean) => (
      <>
        <button>Outside</button>
        {view(loading)}
      </>
    );
    const { rerender } = render(page(false));
    const outside = screen.getByRole('button', { name: 'Outside' });
    act(() => outside.focus());
    rerender(page(true));
    expect(outside).toHaveFocus();
  });

  it('works without content or skeleton, and in Strict Mode', async () => {
    const empty = (loading: boolean) => (
      <StrictMode>
        <SkeletonContent data-testid="region" loading={loading} skeleton={null} />
      </StrictMode>
    );
    const { rerender, unmount } = render(empty(true));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Loading'));
    rerender(empty(false));
    rerender(empty(true));
    rerender(empty(false));
    unmount();
  });

  it('keeps the two stacked whatever className lays out', () => {
    render(view(true, { className: 'flex flex-col' }));
    expect(skeleton()!.closest('.grid')).toBeInTheDocument();
  });
});

describe('SkeletonContent in a shadow root', () => {
  it('keeps focus on itself when the content it was in starts loading again', () => {
    const view = (loading: boolean) => (
      <SkeletonContent data-testid="region" skeleton={<Skeleton />} loading={loading}>
        <button type="button">Open</button>
      </SkeletonContent>
    );
    const shadow = renderInShadow(view(false));
    act(() => shadow.getByRole('button').focus());
    shadow.rerender(view(true));
    const region = shadow.getByTestId('region');
    expect(hasFocus(region)).toBe(true);
    fireEvent.blur(region);
    expect(region).toHaveAttribute('tabindex', '-1');
  });
});
