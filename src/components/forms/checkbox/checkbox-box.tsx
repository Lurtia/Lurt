'use client';

// The box of a checkbox. Checkbox renders Base UI's parts with these styles;
// CheckboxBox is the same picture for something else that is selectable, such
// as an option of a multiple select.
import { useState, type ComponentProps } from 'react';

import { cn } from '../../../lib/cn';

/** `sm` is 16px, `md` 20px. */
export type CheckboxSize = 'sm' | 'md';

export const checkboxBox = [
  'relative grid shrink-0 border-[1.5px] outline-hidden motion-state checkbox-hold',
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
  // Forced colours keep the border but no fill, so it and the mark carry the
  // state. Over the hover and disabled colours above, whose selectors are the
  // more specific.
  'forced-colors:data-checked:not-data-disabled:border-[Highlight]!',
  'forced-colors:data-checked:not-data-disabled:text-[Highlight]!',
  'forced-colors:data-indeterminate:not-data-disabled:border-[Highlight]!',
  'forced-colors:data-indeterminate:not-data-disabled:text-[Highlight]!',
  'forced-colors:data-disabled:border-[GrayText]! forced-colors:data-disabled:text-[GrayText]!',
  // The border is the box's edge there, and the transparent outline that
  // outline-hidden leaves would be painted as a second one. At rest it takes the
  // page's colour and the focus ring's place, so focus only changes its colour.
  // Not with not-focus-visible:, which Storybook's pseudo states widen to match
  // a focused box as well.
  'forced-colors:[outline:4px_solid_Canvas] forced-colors:outline-offset-0',
  'forced-colors:focus-visible:outline-[Highlight]',
  // System colours cannot be blended: while one turns into another the browser
  // paints the text colour, which would flash a ring round a box losing focus.
  'forced-colors:transition-none',
];

export const checkboxSizes: Record<CheckboxSize, string> = {
  sm: 'size-4 rounded-[5px] [&_svg]:size-2.5',
  md: 'size-5 rounded-[6px] [&_svg]:size-3.5',
};

/**
 * One stroke of the mark. It draws itself in and takes itself back; Lucide's
 * shapes, drawn here because the tick has to start at its short end.
 */
function Stroke({ path, inactive }: { path: string; inactive: boolean }) {
  return (
    <span className="checkbox-mark" data-inactive={inactive || undefined}>
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={path} pathLength={1} className="checkbox-stroke" />
      </svg>
    </span>
  );
}

/**
 * The tick and the dash, stacked so one is taken back while the other is drawn.
 * While the box empties, the mark that was there stays and leaves.
 */
export function CheckboxMark({
  checked,
  indeterminate,
  ...props
}: ComponentProps<'span'> & { checked: boolean; indeterminate: boolean }) {
  const [dash, setDash] = useState(indeterminate);
  if ((checked || indeterminate) && dash !== indeterminate) setDash(indeterminate);

  return (
    // Out of the flow: content that comes and goes would move the box's
    // baseline, and the row around it with it.
    <span
      {...props}
      className={cn(
        'absolute inset-0 grid place-content-center *:col-start-1 *:row-start-1',
        props.className,
      )}
    >
      <Stroke path="M4 12l5 5L20 6" inactive={dash} />
      <Stroke path="M5 12h14" inactive={!dash} />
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
        className="checkbox-mark"
        data-inactive={!checked || undefined}
      />
    </span>
  );
}
