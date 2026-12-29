'use client';

import { Radio } from '@base-ui/react/radio';
import { createContext, useContext } from 'react';

import { cn } from '../../../lib/cn';
import { forcedColorsEdge } from '../choice/forced-colors-edge';
import { defaultLabels } from './labels';
import { useTimeFormat, type TimeFormat } from './time-format';
import { toMinutes } from './time';

/** The format of the panel a slot is in. */
export const SlotFormat = createContext<TimeFormat | null>(null);

/**
 * The Figma "Time slot": a 40px pill. A pressed or checked one carries
 * `data-checked`.
 */
export const slotClass = [
  'relative flex h-10 min-w-0 cursor-pointer items-center justify-center rounded-control px-1 touch-target',
  'text-body-md-medium whitespace-nowrap select-none time-slot',
  'outline-hidden focus-visible:shadow-focus-accent',
  'bg-row text-text hover:bg-row-hover',
  'data-checked:bg-accent data-checked:font-semibold data-checked:text-on-accent',
  'data-checked:hover:bg-accent-hover',
  'data-disabled:cursor-not-allowed data-disabled:bg-disabled-bg data-disabled:text-disabled-text',
  'data-disabled:hover:bg-disabled-bg',
  // A choice that is switched off still shows which it was.
  'data-checked:data-disabled:bg-row-hover data-checked:data-disabled:text-disabled-text',
  'data-checked:data-disabled:hover:bg-row-hover',
  // Forced colours drop the fills, which are the edge and the state.
  'forced-colors:border forced-colors:border-[CanvasText]',
  'forced-colors:data-checked:border-[Highlight] forced-colors:data-checked:bg-[Highlight]',
  'forced-colors:data-checked:text-[HighlightText]',
  'forced-colors:data-checked:forced-color-adjust-none',
  'forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:text-[GrayText]',
  'forced-colors:data-checked:data-disabled:bg-[GrayText]',
  'forced-colors:data-checked:data-disabled:text-[Canvas]',
  ...forcedColorsEdge,
];

/** Besides these, takes every prop of Base UI's `Radio.Root`. */
export interface TimeSlotProps extends Omit<Radio.Root.Props<string>, 'className' | 'value'> {
  /** The time, as "HH:mm". */
  value: string;
  /** Merged with the slot's classes. */
  className?: string;
}

/**
 * One time to choose, as a pill. It goes in a `TimePicker` of type `slots`,
 * which writes the time on it unless it is given children of its own.
 */
export function TimeSlot({ value, className, children, ...props }: TimeSlotProps) {
  const format = useContext(SlotFormat);
  const fallback = useTimeFormat(undefined, 'h23');
  const minutes = toMinutes(value);
  return (
    <Radio.Root
      {...props}
      value={value}
      data-time-slot=""
      className={cn(slotClass, className)}
    >
      {children ?? (
        // Left to right in any layout, or AM would move to the wrong side.
        <bdi dir="ltr">
          {minutes === null ? defaultLabels.time : (format ?? fallback).time(minutes)}
        </bdi>
      )}
    </Radio.Root>
  );
}
