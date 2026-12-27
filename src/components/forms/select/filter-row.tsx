'use client';

import type { CSSProperties, ReactNode } from 'react';

import { usePresence } from '../../../lib/presence';

/**
 * A row of the searchable list that folds away when the query drops it, and back
 * when it returns. On the way out it shows `ghost`, a picture of the option, so
 * the keyboard and screen readers are already done with it.
 */
export function FilterRow({
  present,
  height,
  ghost,
  children,
}: {
  present: boolean;
  /** Of the row and the gap below it, in px. */
  height: number;
  ghost: ReactNode;
  children: ReactNode;
}) {
  const { mounted, status, ref } = usePresence(present);
  if (!mounted) return null;

  return (
    <div
      ref={(element) => {
        ref.current = element;
      }}
      className="shrink-0 motion-collapse"
      style={{ '--collapsible-panel-height': `${height}px` } as CSSProperties}
      inert={status === 'ending'}
      aria-hidden={present ? undefined : true}
      data-starting-style={status === 'starting' ? '' : undefined}
      data-ending-style={status === 'ending' ? '' : undefined}
    >
      {present ? children : ghost}
    </div>
  );
}
