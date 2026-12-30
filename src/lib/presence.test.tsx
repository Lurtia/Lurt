import { render, screen, waitFor } from '@testing-library/react';
import { startTransition, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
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
  vi.unstubAllGlobals();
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

  it('stays when its exit ends while a transition is rendering it back', async () => {
    // Outside act, React renders a transition in slices, as it does in an app.
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
    const finish = fakeTransition();
    let ending = false;
    // Holds the render open, so that the exit ends between two of its slices.
    function Slow(_: { present: boolean }) {
      if (ending) {
        ending = false;
        queueMicrotask(finish);
      }
      const until = performance.now() + 20;
      while (performance.now() < until);
      return null;
    }
    let show!: (present: boolean) => void;
    function App() {
      const [present, setPresent] = useState(true);
      show = setPresent;
      return (
        <>
          <Note present={present} text="Saved" />
          <Slow present={present} />
          <Slow present={present} />
        </>
      );
    }
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);
    flushSync(() => root.render(<App />));
    flushSync(() => show(false));
    expect(container.querySelector('p')).toHaveAttribute('data-ending-style');

    ending = true;
    startTransition(() => show(true));
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(container.querySelector('p')).toHaveTextContent('Saved');
    expect(container.querySelector('p')).not.toHaveAttribute('data-ending-style');

    // And it can still leave.
    flushSync(() => show(false));
    await waitFor(() => expect(container.querySelector('p')).not.toBeInTheDocument());
    root.unmount();
    container.remove();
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
