'use client';

import { Field } from '@base-ui/react/field';
import { NumberField } from '@base-ui/react/number-field';
import { Minus, Plus } from 'lucide-react';
import { useRef, useState, type ComponentProps, type KeyboardEvent } from 'react';

import { cn } from '../../../lib/cn';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldInput, fieldLabel, type FieldSize } from '../field/field-styles';
import { LoadingLine, useFieldLoading } from '../field/loading-line';
import { useControlPress } from '../field/use-control-press';
import { useFormReset } from '../select/use-form-reset';
import { ValueRoll, type Change } from './value-roll';

type Root = NumberField.Root.Props;

/**
 * Besides these, takes every prop of an `<input>`, and they go on the input, as
 * `ref` does. Give it a `label`, or an `aria-label` where there is no room for
 * one, or put it in a `Field`, which then names it.
 */
export interface NumberInputProps
  extends
    Omit<
      NumberField.Input.Props,
      'className' | 'size' | 'children' | 'render' | 'type' | 'value' | 'defaultValue'
    >,
    FieldProps {
  /**
   * Goes on the outermost element, which is as wide as the design's pill: 112,
   * 136 or 160px. A width given here widens the pill with it.
   */
  className?: string;
  /**
   * 32, 40 or 48px high.
   * @default 'sm'
   */
  size?: FieldSize;
  /** The controlled value; `null` for an empty field. */
  value?: number | null;
  /** The value an uncontrolled field starts with, and returns to on a reset. */
  defaultValue?: number | null;
  /**
   * Called with every change: a step, or typed text that reads as a number.
   * `details.cancel()` keeps the value as it was.
   */
  onValueChange?: Root['onValueChange'];
  /** Called once a change is finished: a release, a key press or leaving the field. */
  onValueCommitted?: Root['onValueCommitted'];
  /** The lowest value. The minus button is disabled there. */
  min?: number;
  /** The highest value. The plus button is disabled there. */
  max?: number;
  /**
   * What the buttons and arrow keys add or take away.
   * @default 1
   */
  step?: number;
  /**
   * The step while Alt is held. A whole `step` has no fractions of its own, so
   * this is 1 for one, and a tenth of the `step` for any other.
   */
  smallStep?: number;
  /**
   * The step of Page Up and Page Down, and while Shift is held.
   * @default 10 × step
   */
  largeStep?: number;
  /**
   * Steps land on multiples of the step, counted from `min`.
   * @default false
   */
  snapOnStep?: boolean;
  /**
   * Lets typed text go beyond `min` and `max`, for the form's validation to
   * report, instead of pulling it back.
   * @default false
   */
  allowOutOfRange?: boolean;
  /**
   * Lets the mouse wheel change the value while the input has focus.
   * @default false
   */
  allowWheelScrub?: boolean;
  /** How the value is written and read, such as a currency. */
  format?: Intl.NumberFormatOptions;
  /** The language the value is written in. Defaults to the user's. */
  locale?: Intl.LocalesArgument;
  /** The name the number is submitted with, unformatted. */
  name?: string;
  /** The id of the form, for a field outside it. */
  form?: string;
  /** The form cannot be submitted while the field is empty. @default false */
  required?: boolean;
  /** @default false */
  disabled?: boolean;
  /** The value can be read and copied but not changed. @default false */
  readOnly?: boolean;
  /** The hidden input that takes part in the form. */
  inputRef?: Root['inputRef'];
  /**
   * Names the plus button.
   * @default 'Increase'
   */
  incrementLabel?: string;
  /**
   * Names the minus button.
   * @default 'Decrease'
   */
  decrementLabel?: string;
}

const widths: Record<FieldSize, string> = { sm: 'w-28', md: 'w-34', lg: 'w-40' };

const controls: Record<FieldSize, string> = {
  sm: 'h-8 text-body-sm-semibold pointer-coarse:min-h-11',
  md: 'h-10 text-body-md-semibold pointer-coarse:min-h-11',
  lg: 'h-12 text-body-lg-semibold',
};

const buttons: Record<FieldSize, string> = {
  sm: 'size-6 [&_svg]:size-3.5',
  md: 'size-8 [&_svg]:size-4',
  lg: 'size-10 [&_svg]:size-4',
};

const stepper = [
  'relative grid shrink-0 touch-manipulation place-items-center rounded-control bg-surface-hover text-text select-none',
  'outline-hidden [-webkit-touch-callout:none] motion-state focus-visible:shadow-focus-accent',
  // 8px more to hit than to see.
  'after:absolute after:-inset-1 after:rounded-control touch-target',
  'enabled:not-aria-disabled:cursor-pointer enabled:not-aria-disabled:hover:bg-surface-pressed',
  'enabled:not-aria-disabled:active:bg-[color-mix(in_srgb,var(--lurt-surface-pressed),var(--lurt-text)_8%)]',
  // At a limit, read-only or disabled: no fill, a faint icon. A <fieldset
  // disabled> around the field disables only the element.
  'aria-disabled:cursor-not-allowed aria-disabled:bg-transparent aria-disabled:text-disabled-text',
  'disabled:cursor-not-allowed disabled:bg-transparent disabled:text-disabled-text',
  'forced-colors:aria-disabled:text-[GrayText] forced-colors:disabled:text-[GrayText]',
];

// The input looks disabled, whether by its own prop or by a <fieldset> around it.
const disabledText = [
  'group-has-[input:disabled]/field:text-disabled-text',
  'forced-colors:group-has-[input:disabled]/field:text-[GrayText]',
];

/** Page Up and Page Down are replayed as these, so that Base UI takes the step. */
const replayed = new WeakSet<Event>();
const pageKeys: Record<string, string> = { PageUp: 'ArrowUp', PageDown: 'ArrowDown' };

/**
 * A number with a button to take from it and one to add to it, for quantities
 * and small ranges. It can also be typed, and stepped with the arrow keys.
 */
export function NumberInput({
  className,
  size = 'sm',
  label,
  helper,
  error,
  loading: loadingProp,
  loadingLabel,
  value,
  defaultValue = null,
  onValueChange,
  onValueCommitted,
  id,
  min,
  max,
  step = 1,
  smallStep = Number.isInteger(step) ? 1 : step / 10,
  largeStep = step * 10,
  snapOnStep,
  allowOutOfRange,
  allowWheelScrub,
  format,
  locale,
  name,
  form,
  required,
  disabled = false,
  readOnly,
  inputRef,
  incrementLabel = 'Increase',
  decrementLabel = 'Decrease',
  onKeyDown,
  'aria-busy': ariaBusy,
  ...props
}: NumberInputProps) {
  const press = useControlPress();
  const busy = useFieldLoading(loadingProp, loadingLabel);
  // Held here, or a form reset could not bring back the first value.
  const [own, setOwn] = useState(defaultValue);
  const hidden = useFormReset(inputRef, () => setOwn(defaultValue));
  const change = useRef<Change>({ typed: false, unheard: false });
  const cell = useRef<HTMLSpanElement>(null);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (replayed.has(event.nativeEvent)) return;
    onKeyDown?.(event as Parameters<NonNullable<typeof onKeyDown>>[0]);
    const arrow = pageKeys[event.key];
    const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
    const handled =
      event.defaultPrevented ||
      (event as Parameters<NonNullable<typeof onKeyDown>>[0]).baseUIHandlerPrevented;
    if (!arrow || modified || handled || disabled || readOnly) return;
    // Or the page scrolls.
    event.preventDefault();
    event.stopPropagation();
    const large = new window.KeyboardEvent('keydown', {
      key: arrow,
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    replayed.add(large);
    event.currentTarget.dispatchEvent(large);
  };

  const button = {
    className: cn(stepper, buttons[size]),
    // Base UI means a button at its limit to stay focusable, but leaves the
    // native attribute on it, which drops the focus. `aria-disabled` says the
    // same without doing that.
    render: (buttonProps: ComponentProps<'button'>) => (
      <button type="button" {...buttonProps} disabled={undefined} />
    ),
  };

  return (
    <FieldFrame
      className={cn(widths[size], 'max-w-full', className)}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      {label ? (
        <Field.Label aria-disabled={disabled || undefined} className={cn(fieldLabel, disabledText)}>
          {label}
        </Field.Label>
      ) : null}
      <NumberField.Root
        className="contents"
        id={id}
        value={value === undefined ? own : value}
        onValueChange={(next, details) => {
          onValueChange?.(next, details);
          if (details.isCanceled) return;
          setOwn(next);
          const pressed =
            details.reason === 'increment-press' || details.reason === 'decrement-press';
          change.current = {
            typed: details.reason.startsWith('input-') && details.reason !== 'input-blur',
            unheard: pressed && !cell.current?.contains(document.activeElement),
          };
        }}
        onValueCommitted={onValueCommitted}
        min={min}
        max={max}
        step={step}
        smallStep={smallStep}
        largeStep={largeStep}
        snapOnStep={snapOnStep}
        allowOutOfRange={allowOutOfRange}
        allowWheelScrub={allowWheelScrub}
        format={format}
        locale={locale}
        name={name}
        form={form}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        inputRef={hidden}
      >
        <NumberField.Group
          data-field-control=""
          className={cn(
            // With the border, the buttons are 4px from the edge of the pill.
            'field-border relative flex w-full cursor-text items-center rounded-control px-[calc(--spacing(1)-1px)] motion-state',
            'has-[input:disabled]:cursor-not-allowed',
            // Unlike other fields, a disabled one has a fill and no edge.
            'not-forced-colors:has-[input:disabled]:border-transparent',
            controls[size],
          )}
          {...press}
        >
          <NumberField.Decrement aria-label={decrementLabel} {...button}>
            <Minus aria-hidden />
          </NumberField.Decrement>
          <span ref={cell} className="relative grid min-w-0 flex-1 self-stretch">
            <NumberField.Input
              {...props}
              // Says what role="spinbutton" says already.
              aria-roledescription={undefined}
              aria-busy={busy.loading || ariaBusy}
              onKeyDown={handleKeyDown}
              className={cn(
                'peer col-start-1 row-start-1 w-full min-w-0 text-center',
                fieldInput,
              )}
              render={(inputProps, state) => (
                <>
                  <input
                    // Digits run left to right in any layout, or -5 reads 5-.
                    dir="auto"
                    role="spinbutton"
                    aria-valuemin={min}
                    aria-valuemax={max}
                    aria-valuenow={state.value ?? undefined}
                    {...inputProps}
                    // Only where the text says more than the number does.
                    aria-valuetext={
                      inputProps['aria-valuetext'] ??
                      (state.value !== null && state.inputValue !== String(state.value)
                        ? state.inputValue
                        : undefined)
                    }
                  />
                  <ValueRoll text={state.inputValue} value={state.value} change={change} />
                </>
              )}
            />
            {/* What the loading line spans, 5px in from each button. */}
            <span
              aria-hidden
              data-number-input-line=""
              className="pointer-events-none absolute inset-x-[calc(--spacing(1)+1px)] inset-y-0"
            />
          </span>
          <NumberField.Increment aria-label={incrementLabel} {...button}>
            <Plus aria-hidden />
          </NumberField.Increment>
          <LoadingLine
            loading={busy.loading}
            label={busy.loadingLabel}
            area="[data-number-input-line]"
          />
        </NumberField.Group>
      </NumberField.Root>
    </FieldFrame>
  );
}
