'use client';

// The second line of a row in a menu, a palette or a picker: what it is, or why
// it cannot be used now.

import { useState, type ReactNode } from 'react';

import { Presence } from '../../lib/presence';
import { Crossfade } from '../feedback/shared/crossfade';

export function RowDetail({
  id,
  text,
  reason = false,
  render,
}: {
  /** The row points at it as its description: it is no part of the name. */
  id?: string | undefined;
  /** Nothing closes the line. */
  text: string | undefined;
  /** It says why the row cannot be used, not what it is. */
  reason?: boolean;
  /** The text with marks of its own, such as what a search found in it. */
  render?: ((text: string) => ReactNode) | undefined;
}) {
  // What the line said, while it folds away.
  const [kept, setKept] = useState({ text, reason });
  if (text && (kept.text !== text || kept.reason !== reason)) setKept({ text, reason });

  return (
    <Presence present={Boolean(text)}>
      <span aria-hidden className="motion-fold">
        <span>
          <span
            id={id}
            data-detail=""
            className="block pt-0.5 text-body-xs wrap-anywhere text-text-muted forced-colors:in-data-disabled:text-[GrayText]"
          >
            <Crossfade as="span" resize swapKey={kept.reason ? 'reason' : 'description'}>
              {!kept.reason && render ? render(kept.text ?? '') : kept.text}
            </Crossfade>
          </span>
        </span>
      </span>
    </Presence>
  );
}
