'use client';

import { Slider as BaseSlider } from '@base-ui/react/slider';
import { useCallback, useContext, useId, useRef, useState, type ReactNode, type Ref } from 'react';

import { cn } from '../../../lib/cn';
import { useFieldsetDisabled } from '../choice/use-fieldset-disabled';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldLabel } from '../field/field-styles';
import { InField } from '../field/in-field';
import { useFormReset } from '../select/use-form-reset';

type Value = number | readonly number[];

/**
 * A number for one thumb, or a list of two for a range. Besides these, takes
 * what Base UI's `Slider.Root` takes, such as `name`, `format`, `largeStep`,
 * `minStepsBetweenValues` and `onValueCommitted`.
 */
export interface SliderProps<Picked extends Value = number>
  extends
    Omit<
      BaseSlider.Root.Props<Picked>,
      'className' | 'children' | 'orientation' | 'thumbAlignment'
    >,
    Pick<FieldProps, 'label' | 'helper' | 'error'> {
  /** Goes on the outermost element. */
  className?: string;
  /** The lowest value. @default 0 */
  min?: number;
  /** The highest value. @default 100 */
  max?: number;
  /** What an arrow key adds or takes away, and what a drag snaps to. @default 1 */
  step?: number;
  /**
   * Writes the value at the end of the line of the label.
   * @default false
   */
  showValue?: boolean;
  /**
   * The text of one value, shown with `showValue` and read by screen readers,
   * such as `(value) => `${value}%``. @default the number, written as `format` says
   */
  formatValue?: (value: number) => string;
  /** Labels under the track, spread from one end to the other, such as Min and Max. */
  scale?: readonly ReactNode[];
  /**
   * What tells the two thumbs of a range apart, said after the name of the
   * slider. @default ['Minimum', 'Maximum']
   */
  thumbLabels?: readonly [string, string];
  ref?: Ref<HTMLDivElement>;
}

/**
 * Up to this many steps from end to end, the thumb glides from one to the next
 * also while it is dragged; with more it follows the pointer at once.
 */
const fewSteps = 20;

const thumb =
  'group/thumb grid size-7 place-items-center rounded-full outline-none slider-position touch-target';

// Over the focused thumb also while it is dragged, where the focus is not visible.
const halo = [
  'absolute -inset-1 scale-75 rounded-full bg-accent opacity-0 motion-state motion-reduce:scale-100',
  'group-hover/thumb:scale-100 group-hover/thumb:opacity-18',
  'group-has-[input:focus-visible]/thumb:scale-100 group-has-[input:focus-visible]/thumb:opacity-18',
  'in-data-dragging:group-has-[input:focus]/thumb:scale-100 in-data-dragging:group-has-[input:focus]/thumb:opacity-18',
  'in-data-disabled:hidden forced-colors:hidden',
];

// The border is the 2px of the design; focus adds a third as an inset ring.
const knob = [
  'relative size-5 rounded-full border-2 border-accent bg-key shadow-soft-2 inset-ring-0 inset-ring-accent motion-state',
  'group-has-[input:focus-visible]/thumb:inset-ring-1',
  'in-data-invalid:border-danger in-data-invalid:inset-ring-danger',
  'in-data-disabled:border-disabled-text in-data-disabled:bg-disabled-bg in-data-disabled:shadow-none',
  // Forced colours drop the shadows.
  'forced-colors:group-has-[input:focus-visible]/thumb:outline-2 forced-colors:group-has-[input:focus-visible]/thumb:outline-offset-2',
  'forced-colors:group-has-[input:focus-visible]/thumb:outline-solid forced-colors:group-has-[input:focus-visible]/thumb:outline-[Highlight]',
  'forced-colors:in-data-disabled:border-[GrayText]',
];

const fill = [
  'rounded-full bg-accent slider-position',
  'in-data-invalid:bg-danger in-data-disabled:bg-disabled-text',
  'forced-colors:bg-[Highlight] forced-colors:in-data-disabled:bg-[GrayText]',
];

/**
 * Picks a number, or a range between two, by dragging, pressing the track or
 * with the keys: arrows step, Page Up and Page Down take larger steps, Home and
 * End go to the ends. Name it with `label`, `aria-label` or `aria-labelledby`,
 * or put it in a `Field`.
 */
export function Slider<Picked extends Value = number>({
  className,
  label,
  helper,
  error,
  showValue = false,
  formatValue,
  scale,
  thumbLabels = ['Minimum', 'Maximum'],
  min = 0,
  max = 100,
  step = 1,
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommitted,
  disabled: disabledProp = false,
  ref,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: SliderProps<Picked>) {
  const id = useId();
  const labelId = `${id}label`;
  const fieldLabelId = useContext(InField)?.labelId;

  // Held here and handed to Base UI, so that a form reset can bring the default back.
  const initial = () => (defaultValue ?? min) as Picked;
  const [ownValue, setOwnValue] = useState(initial);
  const value = (valueProp ?? ownValue) as Picked;
  const range = Array.isArray(value);
  const input = useRef<HTMLInputElement | null>(null);
  const resetRef = useFormReset(undefined, () => setOwnValue(initial()));
  const setInput = useCallback(
    (element: HTMLInputElement | null) => {
      input.current = element;
      resetRef(element);
    },
    [resetRef],
  );
  // The browser turns only the inputs off: the track and the thumbs would still move.
  const inFieldset = useFieldsetDisabled(input);
  const disabled = disabledProp || inFieldset;

  // A drag is followed at once; anything else glides.
  const [following, setFollowing] = useState(false);
  const many = (max - min) / step > fewSteps;

  /** The id of what names the slider, when something on the page does. */
  const namedBy = ariaLabelledBy ?? (label ? labelId : ariaLabel ? undefined : fieldLabelId);

  const names = (index: number) => {
    if (!range) {
      return {
        'aria-labelledby': ariaLabelledBy,
        getAriaLabel: ariaLabel && !label ? () => ariaLabel : undefined,
      };
    }
    const own = thumbLabels[index]!;
    if (namedBy) return { 'aria-labelledby': `${namedBy} ${id}thumb${index}` };
    return { getAriaLabel: () => (ariaLabel ? `${ariaLabel} ${own}` : own) };
  };

  return (
    <FieldFrame
      className={cn('min-w-0', className)}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      <BaseSlider.Root<Picked>
        {...props}
        ref={ref}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        data-following={following ? '' : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        onValueChange={(next, details) => {
          onValueChange?.(next, details);
          if (details.isCanceled) return;
          setOwnValue(next as Picked);
          setFollowing(many && details.reason === 'drag');
        }}
        onValueCommitted={(next, details) => {
          setFollowing(false);
          onValueCommitted?.(next, details);
        }}
        className="flex w-full flex-col"
      >
        {label || showValue ? (
          <div className="mb-1.5 flex items-baseline gap-2">
            {label ? (
              <BaseSlider.Label
                // Disabled text may be faint only if it says that it is disabled.
                aria-disabled={disabled || undefined}
                className={cn(fieldLabel, 'mb-0 min-w-0 in-data-disabled:text-disabled-text')}
              >
                <span id={labelId}>{label}</span>
              </BaseSlider.Label>
            ) : null}
            {showValue ? (
              <BaseSlider.Value
                aria-disabled={disabled || undefined}
                className={cn(
                  'ms-auto text-label-sm whitespace-nowrap tabular-nums text-text-muted motion-state',
                  'in-data-disabled:text-disabled-text',
                )}
              >
                {(formatted, values) =>
                  (formatValue ? values.map(formatValue) : formatted).join(' – ')
                }
              </BaseSlider.Value>
            ) : null}
          </div>
        ) : null}
        <BaseSlider.Control
          onPointerUp={() => setFollowing(false)}
          onLostPointerCapture={() => setFollowing(false)}
          // The track ends 10px in from each side, so that the thumb stays in the field.
          className="flex h-7 w-full cursor-pointer touch-pan-y items-center px-2.5 select-none data-disabled:cursor-not-allowed"
        >
          <BaseSlider.Track className="relative h-1.5 w-full">
            {/* The track as it is drawn: the whole width, under the ends of the thumbs. */}
            <span
              aria-hidden
              className={cn(
                'absolute -inset-x-2.5 inset-y-0 rounded-full bg-neutral-soft',
                'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid forced-colors:outline-[CanvasText]',
              )}
            />
            <BaseSlider.Indicator
              data-slider-fill=""
              className={cn(
                fill,
                // From the very start of the track, not from where the thumb can get to.
                !range &&
                  'rounded-s-none before:absolute before:inset-y-0 before:-start-2.5 before:w-2.5 before:rounded-s-full before:bg-inherit',
              )}
            />
            {(range ? (value as readonly number[]) : [value]).map((_, index) => (
              <BaseSlider.Thumb
                key={index}
                index={index}
                inputRef={index === 0 ? setInput : undefined}
                getAriaValueText={(formatted, one) => formatValue?.(one) ?? formatted}
                {...names(index)}
                className={thumb}
              >
                <span aria-hidden className={cn(halo)} />
                <span aria-hidden data-slider-knob="" className={cn(knob)} />
                {range && namedBy ? (
                  <span id={`${id}thumb${index}`} hidden>
                    {thumbLabels[index]}
                  </span>
                ) : null}
              </BaseSlider.Thumb>
            ))}
          </BaseSlider.Track>
        </BaseSlider.Control>
        {scale?.length ? (
          <div
            aria-hidden
            data-slider-scale=""
            className="flex justify-between gap-2 pt-2 text-body-xs text-text-muted in-data-disabled:text-disabled-text"
          >
            {scale.map((mark, index) => (
              <span key={index}>{mark}</span>
            ))}
          </div>
        ) : null}
      </BaseSlider.Root>
    </FieldFrame>
  );
}
