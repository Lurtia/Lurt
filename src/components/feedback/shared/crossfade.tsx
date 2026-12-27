'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';

interface Layer {
  key: string;
  node: ReactNode;
}

/**
 * Cross-fades its content whenever `swapKey` changes: the old content stays,
 * inert, while it fades out behind the new one.
 */
export function Crossfade({
  swapKey,
  className,
  children,
}: {
  swapKey: string;
  className?: string;
  children: ReactNode;
}) {
  const shown = useRef(children);
  const [state, setState] = useState<{ key: string; previous: Layer | null }>({
    key: swapKey,
    previous: null,
  });

  if (state.key !== swapKey) {
    setState({ key: swapKey, previous: { key: state.key, node: shown.current } });
  }
  useLayoutEffect(() => {
    shown.current = children;
  });

  const current = { key: swapKey, node: children };
  const { previous } = state;
  // Ordered by key, not by age: a node React moves loses its running transition,
  // so swapping straight back would jump to full opacity.
  const layers =
    previous && previous.key !== swapKey
      ? [previous, current].sort((a, b) => a.key.localeCompare(b.key))
      : [current];

  return (
    <span className={cn('grid grid-cols-[minmax(0,1fr)]', className)}>
      {layers.map((layer) => (
        <Presence key={layer.key} present={layer.key === swapKey} appear={previous !== null}>
          <span className="col-start-1 row-start-1 motion-fade">{layer.node}</span>
        </Presence>
      ))}
    </span>
  );
}
