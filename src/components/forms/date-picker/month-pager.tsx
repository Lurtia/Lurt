'use client';

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

/** How many months may still be on their way out under the one shown. */
const leavingAtMost = 6;

function Month({
  month,
  shown,
  from,
  onGone,
  children,
}: {
  month: number;
  shown: number;
  /** Where a new month comes from: -1 before, 1 after. */
  from: number;
  onGone: (month: number) => void;
  children: ReactNode;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const current = month === shown;
  const side = Math.sign(month - shown);

  useLayoutEffect(() => {
    if (current) return;
    let cancelled = false;
    const gone = () => {
      if (!cancelled) onGone(month);
    };
    // Asking for them starts the transitions of the styles just set.
    const running = layer.current?.getAnimations?.() ?? [];
    if (running.length === 0) gone();
    else void Promise.allSettled(running.map((animation) => animation.finished)).then(gone);
    return () => {
      cancelled = true;
    };
  }, [current, side, month, onGone]);

  return (
    <div
      ref={layer}
      role="rowgroup"
      data-month={month}
      data-state={current ? 'current' : 'leaving'}
      data-enter={from ? '' : undefined}
      inert={!current}
      className="col-start-1 row-start-1 flex flex-col gap-1 self-start motion-calendar-month"
      style={{ '--calendar-side': side, '--calendar-from': from } as CSSProperties}
    >
      {children}
    </div>
  );
}

/**
 * The weeks of the month shown, which slide to those of another and ease to
 * their height. Months are numbers that count up.
 */
export function MonthPager({
  month,
  render,
}: {
  month: number;
  render: (month: number, current: boolean) => ReactNode;
}) {
  const [state, setState] = useState({ month, from: 0, leaving: [] as number[] });
  if (state.month !== month) {
    setState({
      month,
      from: Math.sign(month - state.month),
      leaving: [
        state.month,
        ...state.leaving.filter((other) => other !== month && other !== state.month),
      ].slice(0, leavingAtMost),
    });
  }
  const gone = useCallback((left: number) => {
    setState((last) => ({ ...last, leaving: last.leaving.filter((other) => other !== left) }));
  }, []);
  // In the order of time, so that React moves no node: one that moves loses its
  // running transition.
  const months = [...new Set([...state.leaving, month])].sort((a, b) => a - b);

  const box = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  useLayoutEffect(() => {
    const layer = box.current?.querySelector<HTMLElement>(`:scope > [data-month="${month}"]`);
    if (!layer) return;
    // offsetHeight ignores transforms, so a popup still scaling in measures right.
    const measure = () =>
      setHeight(layer.getClientRects().length > 0 ? layer.offsetHeight : undefined);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(layer);
    return () => observer.disconnect();
  }, [month]);

  return (
    // The room around is for the focus rings of the days at the edges.
    <div role="none" className="-m-1 overflow-clip p-1">
      <div ref={box} role="none" className="grid motion-calendar-height" style={{ height }}>
        {months.map((other) => (
          <Month
            key={other}
            month={other}
            shown={month}
            from={other === month ? state.from : 0}
            onGone={gone}
          >
            {render(other, other === month)}
          </Month>
        ))}
      </div>
    </div>
  );
}
