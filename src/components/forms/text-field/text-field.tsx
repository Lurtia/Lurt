'use client';

import { Field } from '@base-ui/react/field';
import { Input } from '@base-ui/react/input';
import {
  isValidElement,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldGaps, fieldIcons, fieldLabel, fieldSizes, type FieldSize } from '../field/field-styles';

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

/**
 * A name for what the icon is, so that another one in its place cross-fades and
 * one that returns halfway comes back from where it was.
 */
function useSwapKey(icon: ReactNode) {
  const type: unknown = isValidElement(icon) ? icon.type : typeof icon;
  const key = isValidElement(icon) ? icon.key : String(icon);
  const [known, setKnown] = useState<{ type: unknown; key: string | null }[]>([]);
  const index = known.findIndex((other) => other.type === type && other.key === key);
  if (index < 0 && icon) setKnown([...known, { type, key }]);
  return String(index < 0 ? known.length : index);
}

function Adornment({ icon, size }: { icon: ReactNode; size: FieldSize }) {
  const present = Boolean(icon);
  const swapKey = useSwapKey(icon);
  const slot = useRef<HTMLSpanElement>(null);

  // A button that leaves or is replaced with focus, such as "clear", would drop
  // it on <body>.
  useLayoutEffect(() => {
    const focused = document.activeElement;
    if (!slot.current?.contains(focused) || (present && !focused?.closest('[inert]'))) return;
    slot.current.parentElement?.querySelector('input')?.focus();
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

/** A press on the padding or an icon belongs to the input. */
function focusInput(event: MouseEvent<HTMLDivElement>) {
  const field = event.currentTarget;
  const target = event.target as Element;
  // React also sends what is pressed in a popover of a trailing button this way.
  if (!field.contains(target)) return;
  const own = target.closest('input, button, a, [tabindex]');
  // Only inside the field: a dialog around it has a tabindex too.
  if (own && field.contains(own)) return;
  event.preventDefault();
  field.querySelector('input')?.focus();
}

/** What a field built on this one, such as PasswordInput, swaps out. Not public. */
export interface TextFieldBaseProps extends TextFieldProps {
  /** For an input that is not Base UI's `Input`. It gets the same props. */
  renderInput?: (props: Input.Props) => ReactNode;
  /** Goes after the input as it is, in place of `trailingIcon`. */
  end?: ReactNode;
  /** Added to the control, the pill around the input. */
  controlClassName?: string;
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
  ...props
}: TextFieldBaseProps) {
  // Whether the input had focus when the pointer went down.
  const typing = useRef(false);

  return (
    // Without min-w-0 the input's own width keeps the field from shrinking in a row.
    <FieldFrame
      className={cn('min-w-0', className)}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      {label ? (
        <Field.Label
          aria-disabled={disabled || undefined}
          className={cn(fieldLabel, disabledText)}
        >
          {label}
        </Field.Label>
      ) : null}
      <div
        data-field-control=""
        className={cn(
          'field-border flex w-full cursor-text items-center rounded-full motion-state',
          'has-[input:disabled]:cursor-not-allowed',
          fieldSizes[size],
          controlClassName,
        )}
        onMouseDown={(event) => {
          typing.current = document.activeElement === event.currentTarget.querySelector('input');
          focusInput(event);
        }}
        // Safari gives a clicked button no focus and only takes the input's
        // away: a button that then leaves, such as "clear", leaves it nowhere.
        onClick={(event) => {
          const field = event.currentTarget;
          const focused = document.activeElement;
          if (typing.current && (!focused || focused.contains(field))) {
            field.querySelector('input')?.focus();
          }
          typing.current = false;
        }}
      >
        <Adornment icon={leadingIcon} size={size} />
        {renderInput({
          ...props,
          disabled,
          className: cn(
            // outline-none, not outline-hidden: the border shows focus, and a
            // transparent outline would box the input in forced colours.
            'min-w-0 flex-1 self-stretch bg-transparent text-text outline-none field-text-motion',
            'disabled:cursor-not-allowed disabled:text-disabled-text',
            'forced-colors:disabled:text-[GrayText] forced-colors:disabled:placeholder:text-[GrayText]',
            // The browser's own clear button and steppers come and go at once.
            '[&::-webkit-search-cancel-button]:appearance-none',
            '[&::-webkit-inner-spin-button]:appearance-none [&[type=number]]:[appearance:textfield]',
            '[&::-webkit-outer-spin-button]:appearance-none',
          ),
        })}
        {end ?? <Adornment icon={trailingIcon} size={size} />}
      </div>
    </FieldFrame>
  );
}
