'use client';

import { useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';

/** The text in the trigger. A new one fades in; the first one is just there. */
export function ValueText({ id, children }: { id: string; children: ReactNode }) {
  const [first] = useState(id);
  const [changed, setChanged] = useState(false);
  if (!changed && id !== first) setChanged(true);

  return (
    <span key={id} className={cn('block truncate motion-state', changed && 'starting:opacity-0')}>
      {children}
    </span>
  );
}
