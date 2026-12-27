'use client';

// The box of a checkbox. Checkbox renders Base UI's parts with these styles;
// CheckboxBox is the same picture for something else that is selectable, such
// as an option of a multiple select.
import { Check, Minus } from 'lucide-react';
import { useState, type ComponentProps } from 'react';

import { cn } from '../../../lib/cn';

export type CheckboxSize = 'sm' | 'md';

export const checkboxBox = [
  'grid shrink-0 place-items-center border-[1.5px] outline-hidden motion-state',
  'focus-visible:shadow-focus-accent',
  'data-unchecked:not-data-disabled:border-line-input data-unchecked:not-data-disabled:bg-surface',
  'data-unchecked:not-data-disabled:group-hover/choice:bg-surface-hover',
  'data-checked:not-data-disabled:border-accent data-checked:not-data-disabled:bg-accent',
  'data-checked:not-data-disabled:group-hover/choice:border-accent-hover',
  'data-checked:not-data-disabled:group-hover/choice:bg-accent-hover',
  'data-indeterminate:not-data-disabled:border-accent data-indeterminate:not-data-disabled:bg-accent',
  'data-indeterminate:not-data-disabled:group-hover/choice:border-accent-hover',
  'data-indeterminate:not-data-disabled:group-hover/choice:bg-accent-hover',
  'text-on-accent data-disabled:bg-disabled-bg data-disabled:text-disabled-text',
  'data-disabled:data-unchecked:border-line',
  'data-disabled:data-checked:border-disabled-bg data-disabled:data-indeterminate:border-disabled-bg',
];

export const checkboxSizes: Record<CheckboxSize, string> = {
  sm: 'size-4 rounded-[5px] [&_svg]:size-2.5',
  md: 'size-5 rounded-[6px] [&_svg]:size-3.5',
};

/**
 * The tick and the dash, stacked so one cross-fades into the other. While the
 * box empties, the mark that was there stays and leaves.
 */
export function CheckboxMark({
  checked,
  indeterminate,
  ...props
}: ComponentProps<'span'> & { checked: boolean; indeterminate: boolean }) {
  const [dash, setDash] = useState(indeterminate);
  if ((checked || indeterminate) && dash !== indeterminate) setDash(indeterminate);

  return (
    <span {...props} className={cn('grid *:col-start-1 *:row-start-1', props.className)}>
      <span className="motion-swap" data-inactive={dash || undefined}>
        <Check strokeWidth={3} />
      </span>
      <span className="motion-swap" data-inactive={!dash || undefined}>
        <Minus strokeWidth={3} />
      </span>
    </span>
  );
}

export function CheckboxBox({
  checked,
  size = 'sm',
  disabled = false,
}: {
  checked: boolean;
  size?: CheckboxSize;
  disabled?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={cn(checkboxBox, checkboxSizes[size])}
      data-checked={checked ? '' : undefined}
      data-unchecked={checked ? undefined : ''}
      data-disabled={disabled ? '' : undefined}
    >
      <CheckboxMark
        checked={checked}
        indeterminate={false}
        className="motion-swap"
        data-inactive={!checked || undefined}
      />
    </span>
  );
}
