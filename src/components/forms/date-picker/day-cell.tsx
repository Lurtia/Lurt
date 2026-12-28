'use client';

import type { ComponentProps } from 'react';

import { cn } from '../../../lib/cn';
import { rowFocusRing } from '../../../lib/focus-ring';

const cell = [
  'relative z-10 flex aspect-square w-full max-w-10 items-center justify-center justify-self-center',
  'rounded-control border-2 border-transparent text-body-md-medium select-none motion-state',
  // Not outline-hidden, whose outline forced colours draw round every day.
  ...rowFocusRing,
  // Forced colours paint a transparent border too.
  'forced-colors:border-[Canvas]',
];

export interface DayCellState {
  today?: boolean;
  /** The one date picked, or an end of a range. */
  picked?: boolean;
  /** Between the ends of a range. */
  inside?: boolean;
  /** Where the range would end. */
  previewed?: boolean;
  /** A day of the month before or after. */
  outside?: boolean;
  /** Cannot be picked. */
  out?: boolean;
}

/** A day of the Figma "Day" component. The band of a range lies behind it. */
export function DayCell({
  today,
  picked,
  inside,
  previewed,
  outside,
  out,
  className,
  ...props
}: ComponentProps<'div'> & DayCellState) {
  return (
    <div
      {...props}
      data-outside={outside ? '' : undefined}
      data-selected={picked ? '' : undefined}
      data-range-middle={inside ? '' : undefined}
      data-preview={previewed ? '' : undefined}
      className={cn(
        cell,
        out ? 'cursor-default' : 'cursor-pointer',
        outside ? 'text-text-subtle' : 'text-text',
        !out && !picked && 'hover:bg-surface-hover',
        inside && 'text-accent',
        inside && !out && 'hover:bg-accent-soft-hover',
        today && 'border-accent text-body-md-semibold text-accent',
        today && 'forced-colors:border-[CanvasText]',
        previewed && 'bg-accent-soft-hover text-accent hover:bg-accent-soft-hover',
        previewed && 'forced-colors:border-[Highlight]',
        out && 'text-disabled-text forced-colors:text-[GrayText]',
        picked && [
          'border-accent bg-accent text-body-md-semibold text-on-accent',
          !out && 'hover:border-accent-hover hover:bg-accent-hover',
          'forced-color-adjust-none forced-colors:border-[Highlight] forced-colors:bg-[Highlight]',
          'forced-colors:text-[HighlightText]',
        ],
        className,
      )}
    />
  );
}
