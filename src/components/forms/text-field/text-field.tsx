'use client';

import { Field } from '@base-ui/react/field';
import { Input } from '@base-ui/react/input';
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { activeElementOf } from '../../../lib/has-focus';
import { Presence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import {
  fieldGaps,
  fieldIcons,
  fieldInput,
  fieldLabel,
  fieldSizes,
  type FieldSize,
} from '../field/field-styles';
import { LoadingLine, useFieldLoading } from '../field/loading-line';
import { useControlPress } from '../field/use-control-press';
import { useSwapKey } from '../field/use-swap-key';

/**
 * Besides these, takes every prop of an `<input>` and of Base UI's `Input`. Give
 * it a `label`, or an `aria-label` where there is no room for one. The browser's
 * own clear button of `type="search"` and steppers of `type="number"` are hidden.
 */
export interface TextFieldProps
  extends Omit<Input.Props, 'className' | 'size' | 'children'>, FieldProps {
  /** Goes on the outermost element; other props go on the input. */
  className?: string;
  /**
   * 32, 40 or 48px high.
   * @default 'sm'
   */
  size?: FieldSize;
  /**
   * A decorative icon before the text, which is on the right in right-to-left
   * text. One that becomes another cross-fades; give two of the same component
   * different `key`s for that.
   */
  leadingIcon?: ReactNode;
  /**
   * An icon after the text, or a small button such as "show password". Name the
   * button yourself. One that leaves while it has focus passes it to the input.
   * It cross-fades to another one, as `leadingIcon` does.
   */
  trailingIcon?: ReactNode;
}

// An icon under reduced motion keeps its size, or the width would drop to 0 at
// once and cut the fade short.
const collapsing = [
  'motion-collapse-x',
  'motion-reduce:data-starting-style:w-auto motion-reduce:data-starting-style:me-0',
  'motion-reduce:data-ending-style:w-auto motion-reduce:data-ending-style:me-0',
];

// The input looks disabled, whether by its own prop or by a <fieldset> around it.
const disabledText = [
  'group-has-[input:disabled]/field:text-disabled-text',
  'forced-colors:group-has-[input:disabled]/field:text-[GrayText]',
];

function Adornment({ icon, size }: { icon: ReactNode; size: FieldSize }) {
  const present = Boolean(icon);
  const swapKey = useSwapKey(icon);
  const slot = useRef<HTMLSpanElement>(null);

  // A button that leaves or is replaced with focus, such as "clear", would drop
  // it on <body>.
  useLayoutEffect(() => {
    const box = slot.current;
    const focused = box && activeElementOf(box);
    if (!box?.contains(focused) || (present && !focused?.closest('[inert]'))) return;
    box.parentElement?.querySelector('input')?.focus();
  }, [present, swapKey]);

  return (
    <Presence present={present}>
      <span
        ref={slot}
        className={cn(
          'grid shrink-0 place-items-center',
          collapsing,
          // A button is unclipped at rest, or it loses its focus ring and the
          // 24px hit area around it. A lone icon stays clipped both ways.
          'has-[button,a]:not-data-starting-style:not-data-ending-style:overflow-visible',
          '[&_:is(button,a)]:relative [&_:is(button,a)]:after:absolute [&_:is(button,a)]:after:-inset-1',
          // And 44px to press on a touch screen.
          '[&_:is(button,a)]:touch-target',
          fieldIcons[size],
        )}
        style={{ '--collapse-gap': fieldGaps[size] } as CSSProperties}
      >
        {/* The colour has its own element: the slot's transition is the collapse. */}
        <span className={cn('grid place-items-center text-text-muted motion-state', disabledText)}>
          <Crossfade swapKey={swapKey} className="*:grid *:place-items-center">
            {icon}
          </Crossfade>
        </span>
      </span>
    </Presence>
  );
}

/** What a field built on this one, such as PasswordInput, swaps out. Not public. */
export interface TextFieldBaseProps extends TextFieldProps {
  /** For an input that is not Base UI's `Input`. It gets the same props. */
  renderInput?: (props: Input.Props) => ReactNode;
  /** Goes after the input as it is, in place of `trailingIcon`. */
  end?: ReactNode;
  /** Added to the control, the pill around the input. */
  controlClassName?: string;
  /** A control on a fill, with no border at rest. */
  filled?: boolean;
}

/** A single line of text with a label, helper text and an error message. */
export function TextField(props: TextFieldProps) {
  return <TextFieldBase {...props} />;
}

export function TextFieldBase({
  className,
  size = 'sm',
  label,
  helper,
  error,
  leadingIcon,
  trailingIcon,
  disabled,
  renderInput = (inputProps) => <Input {...inputProps} />,
  end,
  controlClassName,
  filled = false,
  loading: loadingProp,
  loadingLabel,
  ...props
}: TextFieldBaseProps) {
  const press = useControlPress();
  const busy = useFieldLoading(loadingProp, loadingLabel);

  return (
    // Without min-w-0 the input's own width keeps the field from shrinking in a row.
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
      <div
        data-field-control=""
        data-variant={filled ? 'filled' : undefined}
        className={cn(
          'field-border relative flex w-full cursor-text items-center rounded-control motion-state',
          'has-[input:disabled]:cursor-not-allowed',
          fieldSizes[size],
          controlClassName,
        )}
        {...press}
      >
        <Adornment icon={leadingIcon} size={size} />
        {renderInput({
          ...props,
          'aria-busy': busy.loading || props['aria-busy'],
          disabled,
          className: cn('min-w-0 flex-1', fieldInput),
        })}
        {end ?? <Adornment icon={trailingIcon} size={size} />}
        <LoadingLine loading={busy.loading} label={busy.loadingLabel} />
      </div>
    </FieldFrame>
  );
}
