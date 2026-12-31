'use client';

import { cn } from '../../../lib/cn';
import { Crossfade } from '../../feedback/shared/crossfade';
import { Button } from '../button/button';
import type { DatePickerLabels } from './types';

/** How much of a range is picked, and the two answers. */
export function RangeFooter({
  start,
  end,
  labels,
  disabled,
  blocked = false,
  onCancel,
  onApply,
  className,
}: {
  start: number | null;
  end: number | null;
  labels: DatePickerLabels;
  disabled: boolean;
  /** The range shown may not be taken. */
  blocked?: boolean;
  onCancel: () => void;
  onApply: () => void;
  className?: string;
}) {
  const status =
    start === null
      ? labels.selectStart
      : end === null
        ? labels.selectEnd
        : labels.dayCount(end - start + 1);

  return (
    <div
      data-range-footer=""
      className={cn('flex flex-wrap items-center justify-between gap-2', className)}
    >
      <div aria-live="polite" aria-atomic className="min-w-0 text-body-sm text-text-muted">
        <Crossfade swapKey={status}>{status}</Crossfade>
      </div>
      <div className="ms-auto flex max-w-full flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={disabled}>
          {labels.cancel}
        </Button>
        <Button onClick={onApply} disabled={disabled || end === null || blocked} focusableWhenDisabled>
          {labels.apply}
        </Button>
      </div>
    </div>
  );
}
