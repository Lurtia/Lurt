'use client';

import { useEffect, type ReactNode } from 'react';

import { usePresence } from '../../../lib/presence';

/**
 * A row of the list that folds away when it goes, and unfolds when it comes: an
 * option the search drops, a removed option or the empty message. On the way out
 * it shows `ghost`, a picture of the row, so the keyboard and screen readers are
 * already done with it.
 */
export function FoldRow({
  name,
  present,
  appear = false,
  instant = false,
  onExit,
  ghost,
  className,
  children,
}: {
  /** Tells the rows apart in the DOM. */
  name: string;
  present: boolean;
  /** Also unfold when already present on the first render. */
  appear?: boolean;
  /** Leaves without folding, as a row that is out of sight does. */
  instant?: boolean;
  /** Runs once the row has left. */
  onExit?: (() => void) | undefined;
  ghost: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const { mounted, status, ref } = usePresence(present, { appear });

  const left = !present && !mounted;
  useEffect(() => {
    if (left) onExit?.();
  }, [left, onExit]);

  if (!mounted || (instant && !present)) return null;

  return (
    <div
      ref={(element) => {
        ref.current = element;
      }}
      className="shrink-0 select-fold"
      data-row={name}
      inert={status === 'ending'}
      aria-hidden={present ? undefined : true}
      data-entering={status === 'starting' ? '' : undefined}
      data-ending-style={status === 'ending' ? '' : undefined}
    >
      <div>
        <div className={className}>{present ? children : ghost}</div>
      </div>
    </div>
  );
}
