'use client';

import { Input } from '@base-ui/react/input';
import { PasswordFieldPreview as PasswordField } from '@base-ui/react/password-field';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { motionTiming } from '../../../lib/motion-timing';
import { IconButton } from '../button/icon-button';
import { endButtons, mutedEndButton } from '../field/end-button';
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
  const button = endButtons[size];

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
        controlClassName="pe-[calc(--spacing(1)-1px)]"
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
                  className={cn(mutedEndButton, button.className)}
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
