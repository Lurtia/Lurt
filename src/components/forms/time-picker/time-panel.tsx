'use client';

import { Field } from '@base-ui/react/field';
import { useContext, useRef, type ComponentProps, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { useFieldsetDisabled } from '../choice/use-fieldset-disabled';
import { InField } from '../field/in-field';
import { defaultLabels, type TimeLabels } from './labels';
import type { TimeLimits } from './time';
import { useTimeFormat, type HourCycle } from './time-format';
import { TimeSlots, type TimeSlotOption } from './time-slots';
import { TimeTyped } from './time-typed';
import { TimeWheel } from './time-wheel';

/** The Figma "Type" property. */
export type TimePickerMode = 'wheel' | 'typed' | 'slots';

/** What a `TimePicker` and a `TimeField` both take about the times they offer. */
export interface TimeOptions extends TimeLimits {
  /**
   * Scroll drums, type into two boxes, or choose one of a list.
   * @default 'wheel'
   */
  mode?: TimePickerMode;
  /** The earliest time, as "HH:mm". */
  min?: string;
  /** The latest time, as "HH:mm". Before `min`, the range runs over midnight. */
  max?: string;
  /** True for a time that cannot be picked, such as a lunch break. */
  isTimeDisabled?: (time: string) => boolean;
  /**
   * The minutes between the rows of a wheel, the steps of the arrow keys, or the
   * slots. A typed time may have any minute.
   * @default 5, or 30 for slots
   */
  minuteStep?: number;
  /** A 24-hour or a 12-hour clock. @default 'h23' */
  hourCycle?: HourCycle;
  /**
   * The locale times are written and read in. A server does not know the
   * visitor's, so without one it writes `en-US` until the page has hydrated.
   * @default the visitor's
   */
  locale?: string;
  /**
   * The times of type `slots`, as "HH:mm".
   * @default every `minuteStep` minutes of the day from `min` to `max`
   */
  slots?: readonly TimeSlotOption[];
  /**
   * The shortcuts of type `typed`. An empty list shows none.
   * @default ['09:00', '12:00', '18:00']
   */
  presets?: readonly string[];
  /** Built-in words, for translation. */
  labels?: Partial<TimeLabels>;
}

const defaultPresets = ['09:00', '12:00', '18:00'];

/** The width of each type of panel in the design. */
export const panelWidths: Record<TimePickerMode, string> = {
  wheel: 'w-60',
  typed: 'w-60',
  slots: 'w-75',
};

export interface TimePanelProps
  extends Omit<ComponentProps<'div'>, 'onChange' | 'children'>, TimeOptions {
  /** Minutes since midnight. */
  value: number | null;
  onChange: (minutes: number | null) => void;
  onCommit?: (() => void) | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  variant?: 'card' | 'plain';
  /** `TimeSlot`s of the caller's own, for type `slots`. */
  children?: ReactNode;
}

/** The panel itself, of a picker on the page or in the popup of a field. */
export function TimePanel({
  mode = 'wheel',
  value,
  onChange,
  onCommit,
  min,
  max,
  isTimeDisabled,
  minuteStep = mode === 'slots' ? 30 : 5,
  hourCycle = 'h23',
  locale,
  slots,
  presets = defaultPresets,
  labels: ownLabels,
  disabled: ownDisabled = false,
  readOnly = false,
  variant = 'card',
  className,
  children,
  ref,
  ...props
}: TimePanelProps) {
  const format = useTimeFormat(locale, hourCycle);
  const labels = { ...defaultLabels, ...ownLabels };
  const root = useRef<HTMLDivElement | null>(null);
  // The drums are no form controls, which a <fieldset> would disable by itself.
  const inFieldset = useFieldsetDisabled(root);
  const inField = useContext(InField);
  const disabled = ownDisabled || inFieldset || Boolean(inField?.disabled);
  const shared = {
    value,
    onChange,
    onCommit,
    limits: { min, max, isTimeDisabled },
    step: minuteStep,
    format,
    labels,
    disabled,
    readOnly,
  };

  return (
    <div
      {...props}
      ref={(element) => {
        root.current = element;
        if (typeof ref === 'function') return ref(element);
        if (ref) ref.current = element;
      }}
      role="group"
      aria-label={props['aria-labelledby'] ? undefined : (props['aria-label'] ?? labels.time)}
      data-time-picker={mode}
      // A disabled slot is a disabled input, which a field frame would take for
      // itself and grey its text: what is in here does not speak for the field.
      data-field-addon=""
      data-disabled={disabled || undefined}
      className={cn(
        'max-w-full text-start text-text',
        panelWidths[mode],
        mode === 'typed' ? 'px-4.5 py-5' : 'p-4',
        variant === 'card' && [
          'rounded-xl bg-surface-raised shadow-soft-4',
          // Forced colours drop the shadow and the fill: an edge takes their place.
          'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
        ],
        className,
      )}
    >
      {/* Its parts must not take a Field around the picker for their own: a group
          of radios would answer for its value. */}
      <Field.Root className="contents">
        <InField.Provider value={null}>
          {mode === 'slots' ? (
            <TimeSlots {...shared} slots={slots}>
              {children}
            </TimeSlots>
          ) : mode === 'typed' ? (
            <TimeTyped {...shared} presets={presets} />
          ) : (
            <TimeWheel {...shared} />
          )}
        </InField.Provider>
      </Field.Root>
    </div>
  );
}
