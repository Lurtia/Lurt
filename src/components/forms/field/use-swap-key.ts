'use client';

import { isValidElement, useState, type ReactNode } from 'react';

/**
 * A name for what a node is, so that another one in its place cross-fades and
 * one that returns halfway comes back from where it was.
 */
export function useSwapKey(node: ReactNode) {
  const type: unknown = isValidElement(node) ? node.type : typeof node;
  const key = isValidElement(node) ? node.key : String(node);
  const [known, setKnown] = useState<{ type: unknown; key: string | null }[]>([]);
  const index = known.findIndex((other) => other.type === type && other.key === key);
  if (index < 0 && node) setKnown([...known, { type, key }]);
  return String(index < 0 ? known.length : index);
}
