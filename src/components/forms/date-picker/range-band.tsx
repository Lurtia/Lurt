'use client';

import { useState, type CSSProperties } from 'react';

import { cn } from '../../../lib/cn';

export interface Band {
  /** Where it begins and ends, in days from the start of the week: 0 to 7. */
  from: number;
  to: number;
  /** An end with no day of the range on it, such as where the week wraps. */
  capStart: boolean;
  capEnd: boolean;
}

const percent = (days: number) => `${(days / 7) * 100}%`;

/**
 * The part of a range's band in one week. `band` is `null` where the week has
 * none, and `rest` is then the side the range is on: 0 the start, 7 the end.
 */
export function RangeBand({ band, rest }: { band: Band | null; rest: number }) {
  // What it showed last: without motion it fades out where it was.
  const [last, setLast] = useState<Band>(
    band ?? { from: 0, to: 0, capStart: false, capEnd: false },
  );
  if (
    band &&
    (band.from !== last.from ||
      band.to !== last.to ||
      band.capStart !== last.capStart ||
      band.capEnd !== last.capEnd)
  ) {
    setLast(band);
  }
  const shown = band ?? last;

  return (
    <span
      aria-hidden
      data-range-band=""
      data-empty={band ? undefined : ''}
      className={cn(
        'pointer-events-none absolute inset-y-0 bg-accent-soft motion-range-band',
        // Forced colours drop the fill.
        'forced-colors:border-y forced-colors:border-[Highlight]',
        shown.capStart && 'rounded-s-control',
        shown.capEnd && 'rounded-e-control',
      )}
      style={
        {
          '--band-start': percent(shown.from),
          '--band-width': percent(shown.to - shown.from),
          '--band-rest': percent(rest),
        } as CSSProperties
      }
    />
  );
}
