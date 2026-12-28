import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Presence } from './presence';

const Note = ({ present, text }: { present: boolean; text?: string }) => (
  <Presence present={present}>
    <p>{text}</p>
  </Presence>
);

/** jsdom has no transitions: stand in one that we finish by hand. */
function fakeTransition() {
  let finish = () => {};
  const finished = new Promise<void>((resolve) => (finish = resolve));
  HTMLElement.prototype.getAnimations = () => [
    { finished, effect: { getComputedTiming: () => ({ endTime: 180 }) } } as unknown as Animation,
  ];
  return () => finish();
}

afterEach(() => {
  delete (HTMLElement.prototype as Partial<HTMLElement>).getAnimations;
  vi.restoreAllMocks();
});

describe('Presence', () => {
  it('starts in the starting style and then drops it', async () => {
    const { rerender } = render(<Note present={false} text="Saved" />);
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();

    rerender(<Note present text="Saved" />);
    expect(screen.getByText('Saved')).toHaveAttribute('data-starting-style');
    await waitFor(() =>
      expect(screen.getByText('Saved')).not.toHaveAttribute('data-starting-style'),
    );
  });

  it('stays, inert and with its last content, until the exit finishes', async () => {
    const finish = fakeTransition();
    const { rerender } = render(<Note present text="Saved" />);

    rerender(<Note present={false} />);
    expect(screen.getByText('Saved')).toHaveAttribute('data-ending-style');
    expect(screen.getByText('Saved')).toHaveAttribute('inert');

    finish();
    await waitFor(() => expect(screen.queryByText('Saved')).not.toBeInTheDocument());
  });

  it('runs the cleanup a ref of the child returns, and hands it no null', async () => {
    const cleanup = vi.fn();
    const ref = vi.fn(() => cleanup);
    const tree = (present: boolean) => (
      <Presence present={present}>
        <p ref={ref}>Saved</p>
      </Presence>
    );
    const { rerender } = render(tree(true));
    rerender(tree(false));
    await waitFor(() => expect(screen.queryByText('Saved')).not.toBeInTheDocument());
    expect(cleanup).toHaveBeenCalledOnce();
    expect(ref).toHaveBeenCalledOnce();
  });

  it('cancels the exit when it becomes present again', async () => {
    const finish = fakeTransition();
    const { rerender } = render(<Note present text="Saved" />);
    rerender(<Note present={false} text="Saved" />);
    rerender(<Note present text="Saved" />);
    finish();
    await Promise.resolve();
    expect(screen.getByText('Saved')).not.toHaveAttribute('data-ending-style');
  });
});
