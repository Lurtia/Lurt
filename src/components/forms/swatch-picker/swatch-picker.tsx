'use client';

import { Field } from '@base-ui/react/field';
import { Radio } from '@base-ui/react/radio';
import { Check } from 'lucide-react';
import { useContext, useId, useRef, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { useFieldsetDisabled } from '../choice/use-fieldset-disabled';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { InField } from '../field/in-field';
import { RadioGroup, type RadioGroupProps } from '../radio/radio-group';
import { swatches, type Swatch } from './swatches';

/** The classes of the theme's swatches, written out for Tailwind to see them. */
const themed: Record<string, string> = {
  blue: 'bg-swatch-blue',
  violet: 'bg-swatch-violet',
  pink: 'bg-swatch-pink',
  red: 'bg-swatch-red',
  orange: 'bg-swatch-orange',
  yellow: 'bg-swatch-yellow',
  green: 'bg-swatch-green',
  teal: 'bg-swatch-teal',
  sky: 'bg-swatch-sky',
  slate: 'bg-swatch-slate',
};

const present = (node: ReactNode) =>
  node !== undefined && node !== null && node !== false && node !== '';

/**
 * Besides these, takes the props of a `RadioGroup`, which get to the group:
 * `value`, `defaultValue`, `onValueChange`, `name`, `form`, `required`,
 * `disabled` and `readOnly` among them. `ref` is the group's too.
 */
export interface SwatchPickerProps
  extends
    Omit<RadioGroupProps<string>, 'children' | 'className' | 'value'>,
    Pick<FieldProps, 'label' | 'helper' | 'error'> {
  /** The picked colour, when you hold it. `null` picks none. */
  value?: string | null;
  /**
   * The colours to pick from, five to a row.
   * @default swatches
   */
  options?: readonly Swatch[];
  /** Goes on the outermost element; other props go on the group. */
  className?: string;
}

/**
 * Picks one colour out of a set of swatches: a radio group, so the arrows move
 * the choice. Name it with `label` or `aria-label`; in a `Field` it takes the
 * label and the message of the field.
 */
export function SwatchPicker({
  className,
  label,
  helper,
  error,
  options = swatches,
  disabled: disabledProp = false,
  value,
  'aria-labelledby': labelledBy,
  ...props
}: SwatchPickerProps) {
  const id = useId();
  const labelId = `${id}label`;
  const inField = useContext(InField);
  const root = useRef<HTMLDivElement>(null);
  // The radios are not the browser's own, so it does not disable them.
  const inFieldset = useFieldsetDisabled(root);
  const disabled = disabledProp || inFieldset || Boolean(inField?.disabled);
  const labelled = present(label) && !inField;
  const named = labelledBy ?? (labelled ? labelId : inField?.labelId);

  return (
    <FieldFrame
      className={cn('min-w-0', className)}
      helper={helper}
      error={error}
      disabled={disabledProp || inFieldset}
    >
      <div ref={root} className="flex flex-col items-start">
        {labelled ? (
          <span
            id={labelId}
            data-field-label=""
            // Disabled text may be faint only if it says that it is disabled.
            aria-disabled={disabled || undefined}
            className={cn(
              'mb-2.5 text-label-sm text-text-muted motion-state',
              disabled && 'text-disabled-text forced-colors:text-[GrayText]',
            )}
          >
            {label}
          </span>
        ) : null}
        <RadioGroup<string>
          {...props}
          {...(value !== undefined && { value: value as string })}
          disabled={disabled}
          {...(named && { 'aria-labelledby': named })}
          // Five to a row, fewer where there is no room.
          className="max-w-60 flex-row flex-wrap gap-x-5 gap-y-2.5 pointer-coarse:gap-y-3"
        >
          {options.map((option) => (
            // Or every radio would be the one the label of a field names.
            <Field.Item key={option.value} className="contents">
              <Radio.Root
                value={option.value}
                aria-label={option.label}
                disabled={option.disabled}
                data-swatch={option.value}
                className={cn(
                  'relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-full swatch-ring motion-state touch-target',
                  'data-disabled:cursor-not-allowed data-disabled:opacity-40',
                  'data-readonly:cursor-default',
                )}
              >
                {/* The colour is the content: forced colours must leave it. */}
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-0 rounded-full forced-color-adjust-none',
                    option.color === undefined && themed[option.value],
                  )}
                  style={option.color === undefined ? undefined : { backgroundColor: option.color }}
                />
                <Radio.Indicator className="relative grid place-items-center text-knob motion-swap forced-color-adjust-none">
                  <Check aria-hidden className="size-4" />
                </Radio.Indicator>
              </Radio.Root>
            </Field.Item>
          ))}
        </RadioGroup>
      </div>
    </FieldFrame>
  );
}
