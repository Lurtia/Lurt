'use client';

import { Input } from '@base-ui/react/input';
import { PasswordFieldPreview as PasswordField } from '@base-ui/react/password-field';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { motionTiming } from '../../../lib/motion-timing';
import { IconButton } from '../button/icon-button';
import type { FieldSize } from '../field/field-styles';
import { TextFieldBase, type TextFieldProps } from '../text-field/text-field';

/**
 * Besides these, takes every prop of a `TextField` but those for its type and
 * icons, and they go on the input. It autocompletes as `current-password`: pass
 * `autoComplete="new-password"` where one is being made. Submitting the form
 * hides the password again.
 */
export interface PasswordInputProps extends Omit<
  TextFieldProps,
  'type' | 'leadingIcon' | 'trailingIcon'
> {
  /**
   * A lock before the text.
   * @default true
   */
  lockIcon?: boolean;
  /** Whether the password shows as text. */
  revealed?: boolean;
  /**
   * Whether it shows as text to begin with.
   * @default false
   */
  defaultRevealed?: boolean;
  /**
   * Called when the button, a submit or a reset asks for the password to show or
   * hide. `eventDetails.cancel()` refuses it.
   */
  onRevealedChange?: PasswordField.Root.Props['onRevealedChange'];
  /**
   * Names the button. It is a toggle, so the name stays the same while pressed.
   * @default 'Show password'
   */
  revealLabel?: string;
}

// The button keeps 4px from the edge of the control all round.
const buttons: Record<FieldSize, { size: 'sm' | 'md'; className?: string }> = {
  sm: { size: 'sm', className: 'size-6' },
  md: { size: 'sm' },
  lg: { size: 'md' },
};

// A muted icon rather than the accent of a ghost button. Its tints sit on the
// white field and on the red one of an error alike.
const muted = [
  'text-text-muted',
  'not-data-disabled:hover:bg-text/8 not-data-disabled:hover:text-text',
  'not-data-disabled:active:bg-text/12 not-data-disabled:active:text-text',
  'focus-visible:not-hover:not-active:bg-transparent',
  // A <fieldset disabled> around the field disables only the element.
  'disabled:cursor-not-allowed disabled:bg-transparent disabled:text-disabled-text',
  'forced-colors:disabled:text-[GrayText] forced-colors:disabled:outline-[GrayText]',
];

/**
 * The dots and the letters cannot cross-fade: one element draws either. So what
 * takes over fades in, and the caret stays as it is.
 */
function FadeText({ revealed, children }: { revealed: boolean; children: ReactNode }) {
  const slot = useRef<HTMLSpanElement>(null);
  const shown = useRef(revealed);

  useLayoutEffect(() => {
    if (shown.current === revealed) return;
    shown.current = revealed;
    const input = slot.current?.parentElement?.querySelector('input');
    if (typeof input?.animate !== 'function') return;
    // Not -webkit-text-fill-color, which Chromium cannot animate.
    const caretColor = getComputedStyle(input).color;
    input.animate(
      [{ color: 'transparent', caretColor }, { caretColor }],
      motionTiming(input, 'quick', 'standard'),
    );
  }, [revealed]);

  return (
    <span ref={slot} className="flex shrink-0">
      {children}
    </span>
  );
}

/** A password with a button that shows what was typed. */
export function PasswordInput({
  lockIcon = true,
  revealed,
  defaultRevealed,
  onRevealedChange,
  revealLabel = 'Show password',
  size = 'sm',
  disabled,
  ...props
}: PasswordInputProps) {
  const button = buttons[size];

  return (
    <PasswordField.Root
      revealed={revealed}
      defaultRevealed={defaultRevealed}
      onRevealedChange={onRevealedChange}
      disabled={disabled}
    >
      <TextFieldBase
        {...props}
        size={size}
        disabled={disabled}
        leadingIcon={lockIcon ? <Lock /> : null}
        controlClassName="pe-[3px]"
        renderInput={(inputProps: Input.Props) => <PasswordField.Input {...inputProps} />}
        end={
          <PasswordField.Toggle
            render={(toggle, state) => (
              <FadeText revealed={state.revealed}>
                <IconButton
                  {...toggle}
                  aria-label={revealLabel}
                  variant="ghost"
                  size={button.size}
                  className={cn(muted, button.className)}
                >
                  {state.revealed ? <EyeOff /> : <Eye />}
                </IconButton>
              </FadeText>
            )}
          />
        }
      />
    </PasswordField.Root>
  );
}
