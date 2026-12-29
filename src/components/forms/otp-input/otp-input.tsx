'use client';

import { DirectionProvider } from '@base-ui/react/direction-provider';
import { Field } from '@base-ui/react/field';
import { OTPField } from '@base-ui/react/otp-field';
import { useCallback, useLayoutEffect, useState, type CSSProperties, type Ref } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { useLoadingAnnouncement } from '../button/use-loading-announcement';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldLabel } from '../field/field-styles';
import { useFieldLoading } from '../field/loading-line';
import { useFormReset } from '../select/use-form-reset';

/**
 * Besides these, takes every prop of Base UI's `OTPField.Root`: they go on the
 * group around the circles, and `id` on the first one. Give it a `label`, or an
 * `aria-label` where there is no room for one.
 */
export interface OtpInputProps
  extends
    Omit<OTPField.Root.Props, 'className' | 'children' | 'length' | 'render' | 'ref'>,
    FieldProps {
  /** Goes on the outermost element. */
  className?: string;
  /** The group of circles. */
  ref?: Ref<HTMLDivElement>;
  /** How many characters the code has, one circle for each. @default 6 */
  length?: number;
  /** Circles of 44 or 52px; narrower ones where there is no room. @default 'md' */
  size?: 'md' | 'lg';
  /**
   * A dash after every this many circles; `0` for none.
   * @default half of `length` when that is even and at least 6, else 0
   */
  groupSize?: number;
  /**
   * Names each circle after the first for a screen reader; the first is named by
   * the label.
   * @default 'Digit 2 of 6', or 'Character 2 of 6' when not only digits are taken
   */
  slotLabel?: (position: number, length: number) => string;
  /** The code, to control it. */
  value?: string;
  /** The code to start with, and to go back to when the form is reset. */
  defaultValue?: string;
  /** Called with the code on every change. `details.cancel()` refuses it. */
  onValueChange?: OTPField.Root.Props['onValueChange'];
  /** Called with the code once every circle is filled, by typing, pasting or autofill. */
  onValueComplete?: OTPField.Root.Props['onValueComplete'];
  /**
   * Lights the circles up one after another while the code is checked, and marks
   * the group `aria-busy`. The circles can still be used. Inside a `Field`, its
   * `validating` state does the same.
   * @default false
   */
  loading?: boolean;
}

const sizes = {
  md: {
    row: '[--otp-caret:1.25rem] [--otp-size:44px]',
    text: 'text-heading-h4',
  },
  lg: {
    row: '[--otp-caret:1.5rem] [--otp-size:52px]',
    text: 'text-[1.375rem] leading-[1.6875rem] font-semibold',
  },
};

// The circles look disabled, whether by their own prop or by a <fieldset>.
const disabledText = [
  'group-has-[input:disabled]/field:text-disabled-text',
  'forced-colors:group-has-[input:disabled]/field:text-[GrayText]',
];

/** The character of a circle. The input's own text is not drawn: it cannot fade. */
function Character({ char, mask, className }: { char: string; mask: boolean; className: string }) {
  const shown = mask && char ? '•' : char;
  return (
    <span
      aria-hidden
      data-otp-digit=""
      className={cn(
        // Flex, or a line taller than a narrow circle would hang below it.
        'pointer-events-none absolute inset-0 flex items-center justify-center text-text motion-state',
        'peer-disabled:text-disabled-text forced-colors:peer-disabled:text-[GrayText]',
        className,
      )}
    >
      <Presence present={char !== ''}>
        <span className="motion-swap">
          <Crossfade swapKey={shown} className="text-center">
            {shown}
          </Crossfade>
        </span>
      </Presence>
    </span>
  );
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The caret of the circles: one for all, so that it slides to the next one. It
 * is in the circle that has focus while that one is empty.
 */
function Caret({ row, focused }: { row: HTMLElement | null; focused: number | null }) {
  const [box, setBox] = useState<Box>();
  const [shown, setShown] = useState(false);

  const measure = useCallback(() => {
    const input =
      focused === null
        ? undefined
        : row?.querySelectorAll<HTMLInputElement>('[data-otp-cell] > input')[focused];
    const empty = Boolean(input) && !input!.value && !input!.readOnly;
    const visible = empty && !input!.matches(':disabled');
    setShown(visible);
    if (!visible) return;
    const cell = input!.parentElement!;
    // offset* ignore transforms, so a dialog that is still growing measures right.
    const next = {
      x: cell.offsetLeft,
      y: cell.offsetTop,
      width: cell.offsetWidth,
      height: cell.offsetHeight,
    };
    setBox((last) =>
      last &&
      last.x === next.x &&
      last.y === next.y &&
      last.width === next.width &&
      last.height === next.height
        ? last
        : next,
    );
  }, [row, focused]);

  // Every render: the value, read from the input, may have changed.
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    if (!row) return;
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, [row, measure]);

  return (
    <Presence present={shown}>
      <span
        aria-hidden
        data-otp-caret=""
        className="otp-caret"
        style={box && { translate: `${box.x}px ${box.y}px`, width: box.width, height: box.height }}
      >
        <span />
      </span>
    </Presence>
  );
}

/**
 * A one-time code, such as the one sent by email, one circle per character.
 * Typing moves on, pasting and autofill fill the circles, and `loading` lights
 * them up one after another while the code is checked. The circles run left to
 * right in any layout, as numbers do.
 */
export function OtpInput({
  className,
  size = 'md',
  length = 6,
  groupSize = length >= 6 && length % 2 === 0 ? length / 2 : 0,
  slotLabel,
  label,
  helper,
  error,
  loading: loadingProp,
  loadingLabel,
  value,
  defaultValue = '',
  onValueChange,
  disabled,
  mask = false,
  validationType = 'numeric',
  ref,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-busy': ariaBusy,
  ...props
}: OtpInputProps) {
  const busy = useFieldLoading(loadingProp, loadingLabel);
  const announcer = useLoadingAnnouncement(busy.loading, busy.loadingLabel);

  // Held here too, to go back to the default when the form is reset.
  const [typed, setTyped] = useState(defaultValue);
  const resetRef = useFormReset(undefined, () => setTyped(defaultValue));

  const [focused, setFocused] = useState<number | null>(null);
  const [row, setRow] = useState<HTMLDivElement | null>(null);
  const attachRow = useCallback(
    (element: HTMLDivElement | null) => {
      setRow(element);
      announcer.current = element;
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref, announcer],
  );

  const nameSlot =
    slotLabel ??
    ((position: number, total: number) =>
      `${validationType === 'numeric' ? 'Digit' : 'Character'} ${position} of ${total}`);

  const slots = Array.from({ length }, (_, index) => index);
  const dashed = (index: number) => groupSize > 0 && index > 0 && index % groupSize === 0;
  const columns = slots
    .map((index) => `${dashed(index) ? '10px ' : ''}minmax(0, var(--otp-size))`)
    .join(' ');

  return (
    <FieldFrame
      className={cn('min-w-0', className)}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      {label ? (
        <Field.Label aria-disabled={disabled || undefined} className={cn(fieldLabel, disabledText)}>
          {label}
        </Field.Label>
      ) : null}
      {/* A code is a number: left to right, and so are its arrow keys. */}
      <DirectionProvider direction="ltr">
        <OTPField.Root
          {...props}
          ref={attachRow}
          length={length}
          mask={mask}
          validationType={validationType}
          disabled={disabled}
          value={value ?? typed}
          onValueChange={(next, details) => {
            onValueChange?.(next, details);
            if (!details.isCanceled) setTyped(next);
          }}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-busy={busy.loading || ariaBusy}
          dir="ltr"
          render={(group) => (
            <div
              {...group}
              className={cn('relative grid w-fit max-w-full items-center gap-2', sizes[size].row)}
              style={{ gridTemplateColumns: columns, ...group.style }}
            >
              {slots.map((index) => [
                dashed(index) ? (
                  <span
                    key={`dash-${index}`}
                    aria-hidden
                    data-otp-separator=""
                    className="h-0.5 w-full bg-line-input forced-colors:bg-[CanvasText]"
                  />
                ) : null,
                <OTPField.Input
                  key={index}
                  ref={index === 0 ? resetRef : undefined}
                  aria-label={index ? nameSlot(index + 1, length) : undefined}
                  aria-labelledby={index ? undefined : ariaLabelledBy}
                  onFocus={() => setFocused(index)}
                  onBlur={(event) => {
                    if (!row?.contains(event.relatedTarget)) setFocused(null);
                  }}
                  render={(input, state) => {
                    // Base UI marks only what is called invalid from outside,
                    // not what validation on submit finds.
                    const invalid =
                      !state.disabled && (input['aria-invalid'] || state.valid === false);
                    return (
                      <span data-otp-cell="" className="relative aspect-square w-full min-w-0">
                        <input
                          {...input}
                          // Base UI takes no aria-label on the first one. A
                          // label, by aria-labelledby, wins over it.
                          aria-label={index ? input['aria-label'] : ariaLabel}
                          aria-invalid={invalid || undefined}
                          // The first one hears the description on the way in; all
                          // of them what is wrong.
                          aria-describedby={
                            index === 0 || invalid ? group['aria-describedby'] : undefined
                          }
                          className={cn(
                            'peer size-full min-w-0 rounded-control p-0 text-center otp-box motion-state',
                            'disabled:cursor-not-allowed',
                            // Drawn by Character. The fill colour too: the
                            // browser's autofill keeps its own `color`.
                            'text-transparent caret-transparent [-webkit-text-fill-color:transparent]',
                            'selection:bg-transparent selection:text-transparent',
                            sizes[size].text,
                          )}
                        />
                        <Character char={state.value} mask={mask} className={sizes[size].text} />
                        <Presence present={busy.loading}>
                          <span
                            aria-hidden
                            data-otp-wave=""
                            className="otp-wave motion-fade"
                            style={{ '--otp-index': index } as CSSProperties}
                          />
                        </Presence>
                      </span>
                    );
                  }}
                />,
              ])}
              <Caret row={row} focused={focused} />
            </div>
          )}
        />
      </DirectionProvider>
    </FieldFrame>
  );
}
