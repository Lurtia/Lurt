// Spinner is not interactive: it takes no focus, keys, pointer or value, so there
// is nothing controlled, disabled or submitted with a form to test.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Presence } from '../../../lib/presence';
import { Spinner } from './spinner';
import * as stories from './spinner.stories';

afterEach(() => vi.useRealTimers());

const wait = (milliseconds: number) => act(() => vi.advanceTimersByTime(milliseconds));

describe('Spinner', () => {
  it('is a status that says it is loading', async () => {
    render(<Spinner />);
    expect(await screen.findByText('Loading')).toBe(screen.getByRole('status').lastElementChild);
    await expectNoA11yViolations();
  });

  it('takes its own label', async () => {
    render(<Spinner label="Saving" />);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saving'));
  });

  // A region that arrives with its text in it is not announced.
  it.each([
    ['', (children: React.ReactNode) => children],
    [' in Strict Mode', (children: React.ReactNode) => <StrictMode>{children}</StrictMode>],
  ])('gets its text just after it appears%s', (_, wrap) => {
    vi.useFakeTimers();
    render(wrap(<Spinner />));
    expect(screen.getByRole('status')).toHaveTextContent('');
    wait(100);
    expect(screen.getByRole('status')).toHaveTextContent('Loading');
  });

  it('changes its text in the same region', () => {
    vi.useFakeTimers();
    const { rerender } = render(<Spinner label="Saving" />);
    wait(100);
    const region = screen.getByRole('status');
    rerender(<Spinner label="Still saving" />);
    expect(screen.getByRole('status')).toBe(region);
    expect(region).toHaveTextContent('Still saving');
  });

  // Given a label, a hidden spinner turns into a region that has just arrived.
  it.each([null, ''])('waits with its text again after the label %j', (label) => {
    vi.useFakeTimers();
    const { rerender } = render(<Spinner label="Saving" />);
    wait(100);
    rerender(<Spinner label={label} />);
    rerender(<Spinner label="Saving again" />);
    expect(screen.getByRole('status')).toHaveTextContent('');
    wait(100);
    expect(screen.getByRole('status')).toHaveTextContent('Saving again');
  });

  it('keeps its wait when the label changes during it', () => {
    vi.useFakeTimers();
    const { rerender } = render(<Spinner label="1%" />);
    wait(60);
    rerender(<Spinner label="2%" />);
    wait(40);
    expect(screen.getByRole('status')).toHaveTextContent('2%');
  });

  it('waits with its text for a label given after hydration', async () => {
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(<Spinner label={null} />);
    const root = await act(async () => hydrateRoot(container, <Spinner label={null} />));
    vi.useFakeTimers();
    act(() => root.render(<Spinner label="Saving" />));
    expect(container).toHaveTextContent('');
    wait(100);
    expect(container).toHaveTextContent('Saving');
    act(() => root.unmount());
    container.remove();
  });

  it('can be removed before it has said anything', () => {
    vi.useFakeTimers();
    const error = vi.spyOn(console, 'error');
    const { unmount } = render(<Spinner />);
    unmount();
    wait(100);
    expect(error).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([null, ''])('is hidden from screen readers with the label %j', (label) => {
    const { container } = render(<Spinner label={label} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(container).toHaveTextContent('');
  });

  it.each([
    ['sm', 'size-4', '2'],
    ['md', 'size-6', '3'],
    ['lg', 'size-8', '4'],
    ['xl', 'size-12', '5'],
  ] as const)('draws size %s with its line width', (size, className, line) => {
    render(<Spinner size={size} />);
    const spinner = screen.getByRole('status');
    expect(spinner).toHaveClass(className);
    expect(spinner.querySelector('[stroke-linecap="round"]')).toHaveAttribute('stroke-width', line);
    expect(spinner.querySelector('svg')).toHaveClass('animate-spinner');
    expect(spinner.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('is small and accent by default and can be neutral', () => {
    const { rerender } = render(<Spinner />);
    expect(screen.getByRole('status')).toHaveClass('size-4', 'text-accent');
    rerender(<Spinner tone="neutral" />);
    expect(screen.getByRole('status')).toHaveClass('text-text-muted');
  });

  it('forwards its ref, attributes and handlers to the element', () => {
    const ref = createRef<HTMLSpanElement>();
    const onClick = vi.fn();
    render(
      <Spinner
        ref={ref}
        id="sync"
        data-kind="sync"
        aria-describedby="why"
        style={{ marginBlockStart: 4 }}
        onClick={onClick}
      />,
    );
    const spinner = screen.getByRole('status');
    expect(ref.current).toBe(spinner);
    expect(spinner).toHaveAttribute('id', 'sync');
    expect(spinner).toHaveAttribute('data-kind', 'sync');
    expect(spinner).toHaveAttribute('aria-describedby', 'why');
    expect(spinner.style.marginBlockStart).toBe('4px');
    fireEvent.click(spinner);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('lets a class of the caller win', () => {
    render(<Spinner className="absolute text-on-accent" />);
    const spinner = screen.getByRole('status');
    expect(spinner).toHaveClass('absolute', 'text-on-accent', 'motion-spinner');
    expect(spinner).not.toHaveClass('relative');
    expect(spinner).not.toHaveClass('text-accent');
  });

  it('keeps its hidden label inside itself', () => {
    render(<Spinner />);
    expect(screen.getByRole('status')).toHaveClass('relative');
  });

  it('keeps the text from the server through hydration', async () => {
    const html = renderToString(<Spinner label="Saving" />);
    expect(html).toContain('>Saving</span>');

    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = html;
    const text = container.querySelector('.sr-only')!;
    const changes = vi.fn();
    const observer = new MutationObserver(changes);
    observer.observe(container, { subtree: true, childList: true, characterData: true });
    const onRecoverableError = vi.fn();
    const root = await act(async () =>
      hydrateRoot(container, <Spinner label="Saving" />, { onRecoverableError }),
    );

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(text).toHaveTextContent('Saving');
    expect(changes).not.toHaveBeenCalled();
    observer.disconnect();
    act(() => root.unmount());
    container.remove();
  });

  it('can be animated out with Presence', async () => {
    const { rerender } = render(
      <Presence present>
        <Spinner />
      </Presence>,
    );
    rerender(
      <Presence present={false}>
        <Spinner />
      </Presence>,
    );
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));
});
