'use client';

import { Progress } from '@base-ui/react/progress';

import { cn } from '../../../lib/cn';
import { progressBg, type ProgressTone } from './tones';
import { filledShare, finiteValue } from './value';

export interface ProgressBarProps extends Omit<Progress.Root.Props, 'className' | 'value'> {
  /** Added to the root, after the component's own classes. */
  className?: string;
  /**
   * Between `min` and `max`, 0 to 100 unless set; a value outside stops at the
   * end, and one that is not a number counts as `min`. A Spinner is for work of
   * unknown length.
   * @default 0
   */
  value?: number;
  /**
   * Colour only: say in words what it means, such as "Failed" beside the bar.
   * @default 'accent'
   */
  tone?: ProgressTone;
}

/**
 * A `progressbar` that fills from the start of the line. Name it with
 * `aria-label`, `aria-labelledby` or a `Progress.Label` child. It does not
 * announce itself: mark what is loading with `aria-busy` and announce the end.
 */
export function ProgressBar({
  className,
  value = 0,
  min = 0,
  max = 100,
  tone = 'accent',
  children,
  ...props
}: ProgressBarProps) {
  const current = finiteValue(value, min);

  return (
    <Progress.Root
      {...props}
      value={current}
      min={min}
      max={max}
      data-tone={tone}
      className={cn('w-full', className)}
    >
      {children}
      {/* Forced colours drop both fills: an outlined track and a Highlight one. */}
      <Progress.Track className="h-2 w-full overflow-hidden rounded-full bg-neutral-soft forced-colors:outline-1 forced-colors:outline-solid forced-colors:outline-[CanvasText]">
        <Progress.Indicator
          data-empty={filledShare(current, min, max) === 0 ? '' : undefined}
          className={cn(
            'rounded-full motion-progress forced-colors:bg-[Highlight]',
            progressBg[tone],
          )}
        />
      </Progress.Track>
    </Progress.Root>
  );
}
