'use client';

import { Progress } from '@base-ui/react/progress';

import { cn } from '../../../lib/cn';
import { progressBg, type ProgressTone } from './tones';
import { finiteValue } from './value';

export interface ProgressBarProps extends Omit<Progress.Root.Props, 'className' | 'value'> {
  className?: string;
  /** Between `min` and `max`, 0 to 100 unless set. A Spinner is for work of unknown length. @default 0 */
  value?: number;
  /** @default 'accent' */
  tone?: ProgressTone;
}

/** Name it with `aria-label`, `aria-labelledby` or a `Progress.Label` child. */
export function ProgressBar({
  className,
  value = 0,
  min = 0,
  tone = 'accent',
  children,
  ...props
}: ProgressBarProps) {
  return (
    <Progress.Root
      {...props}
      value={finiteValue(value, min)}
      min={min}
      data-tone={tone}
      className={cn('w-full', className)}
    >
      {children}
      <Progress.Track className="h-2 w-full overflow-hidden rounded-full bg-neutral-soft">
        <Progress.Indicator className={cn('rounded-full motion-progress', progressBg[tone])} />
      </Progress.Track>
    </Progress.Root>
  );
}
