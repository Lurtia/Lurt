'use client';

import { useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';

/**
 * The text in the trigger. A new one cross-fades with the old one in the same
 * spot; the first one is just there.
 */
export function ValueText({
  id,
  className,
  children,
}: {
  id: string;
  /** Of each text. */
  className?: string | undefined;
  children: ReactNode;
}) {
  // Every text shown so far. Those that left render nothing.
  const [seen, setSeen] = useState([id]);
  if (!seen.includes(id)) setSeen([...seen, id]);

  return (
    <span className="grid grid-cols-[minmax(0,1fr)]">
      {seen.map((entry) => (
        // Presence shows a leaving text as it last was.
        <Presence key={entry} present={entry === id} appear={entry !== seen[0]}>
          <span
            data-text={entry}
            className={cn('col-start-1 row-start-1 truncate motion-fade', className)}
          >
            {children}
          </span>
        </Presence>
      ))}
    </span>
  );
}
