import type { ReactNode } from 'react';

import type { CommandPaletteMatch } from './match-ranges';

/** `text` with the matched parts marked. Ranges are in order and do not overlap. */
export function HighlightedText({
  text,
  ranges,
}: {
  text: string;
  ranges: readonly CommandPaletteMatch[];
}) {
  if (ranges.length === 0) return text;
  const parts: ReactNode[] = [];
  let at = 0;
  for (const [start, end] of ranges) {
    const from = Math.max(start, at);
    const to = Math.min(end, text.length);
    // Ranges from a server may be stale, or cross each other.
    if (from >= to) continue;
    if (from > at) parts.push(text.slice(at, from));
    parts.push(
      <mark
        key={from}
        className="rounded-[calc(var(--lurt-radius-mark,0.375rem)/2)] bg-accent-soft text-inherit command-mark forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none"
      >
        {text.slice(from, to)}
      </mark>,
    );
    at = to;
  }
  parts.push(text.slice(at));
  return parts;
}
