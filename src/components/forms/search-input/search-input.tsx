'use client';

import { Search, X } from 'lucide-react';
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { activeElementOf } from '../../../lib/has-focus';
import { KeyboardKey } from '../../data/keyboard-key';
import { Crossfade } from '../../feedback/shared/crossfade';
import { IconButton } from '../button/icon-button';
import { endButtons, mutedEndButton } from '../field/end-button';
import type { FieldSize } from '../field/field-styles';
import { useFormReset } from '../select/use-form-reset';
import { TextFieldBase, type TextFieldProps } from '../text-field/text-field';

/**
 * Besides these, takes every prop of a `TextField` but those for its type and
 * icons, and they go on the input. Give it a `label`, or an `aria-label` where
 * there is no room for one; with neither, the placeholder names it.
 */
export interface SearchInputProps extends Omit<
  TextFieldProps,
  'type' | 'leadingIcon' | 'trailingIcon'
> {
  /**
   * `filled` sits on a fill with no border until it has focus, as in a toolbar.
   * @default 'outline'
   */
  variant?: 'outline' | 'filled';
  /** @default 'Search' */
  placeholder?: string;
  /**
   * A key cap shown while there is nothing typed, such as `⌘K`. It only shows
   * the shortcut: listen for the keys yourself and name them in
   * `aria-keyshortcuts`.
   */
  shortcut?: ReactNode;
  /** What screen readers say for `shortcut`, such as "Command K". */
  shortcutLabel?: string;
  /**
   * Names the button that clears the field.
   * @default 'Clear search'
   */
  clearLabel?: string;
}

// The end slot without anything in it gives its gap back to the input.
const emptySlot: Record<FieldSize, string> = {
  sm: 'not-has-[button,kbd]:-ms-1.5',
  md: 'not-has-[button,kbd]:-ms-2',
  lg: 'not-has-[button,kbd]:-ms-2',
};

const filledIn = (value: unknown) => value !== undefined && value !== null && String(value) !== '';

/**
 * A field to search with: a pill with a magnifier, and a button that clears
 * what was typed, as Escape does. Pass `loading` while results are on the way.
 */
export function SearchInput({
  variant = 'outline',
  size = 'sm',
  placeholder = 'Search',
  shortcut,
  shortcutLabel,
  clearLabel = 'Clear search',
  value,
  defaultValue,
  onValueChange,
  onKeyDown,
  disabled,
  readOnly,
  ref,
  ...props
}: SearchInputProps) {
  const input = useRef<HTMLInputElement | null>(null);
  const [typed, setTyped] = useState(() => filledIn(defaultValue));
  const resetRef = useFormReset(ref, () => setTyped(filledIn(defaultValue)));
  const inputRef = useCallback(
    (element: HTMLInputElement | null) => {
      input.current = element;
      resetRef(element);
    },
    [resetRef],
  );
  // What was typed into the server's markup before this took over.
  useLayoutEffect(() => {
    if (input.current?.value) setTyped(true);
  }, []);

  const filled = value === undefined ? typed : filledIn(value);
  const clearable = filled && !disabled && !readOnly;
  const end = clearable ? 'clear' : !filled && !disabled && shortcut ? 'shortcut' : 'none';

  // The clear button leaves with focus when the value is emptied from outside.
  const slot = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const box = slot.current;
    if (end !== 'clear' && box?.contains(activeElementOf(box))) input.current?.focus();
  }, [end]);

  /** Empties the field as typing would, so that every change handler hears of it. */
  const clear = () => {
    const element = input.current!;
    // Not `element.value = ''`, which React takes for its own doing and ignores.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(element, '');
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event as Parameters<NonNullable<typeof onKeyDown>>[0]);
    // Safari ends a composition before its last key, which says only 229.
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
    // With nothing to clear, Escape goes on to close a dialog around the field.
    if (event.key !== 'Escape' || !event.currentTarget.value || readOnly) return;
    event.preventDefault();
    event.stopPropagation();
    clear();
  };

  const button = endButtons[size];

  return (
    <TextFieldBase
      enterKeyHint="search"
      {...props}
      ref={inputRef}
      type="search"
      size={size}
      placeholder={placeholder}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(next, details) => {
        onValueChange?.(next, details);
        if (!details.isCanceled) setTyped(next !== '');
      }}
      onKeyDown={handleKeyDown}
      disabled={disabled}
      readOnly={readOnly}
      filled={variant === 'filled'}
      controlClassName="pe-[calc(--spacing(1)-1px)]"
      leadingIcon={<Search />}
      end={
        <span
          ref={slot}
          data-search-end=""
          className={cn(
            'flex shrink-0',
            emptySlot[size],
            // Disabled from outside, by a <fieldset> or a Field, it shows neither.
            'in-[[data-field-control]:has(input:disabled)]:invisible',
          )}
        >
          <Crossfade swapKey={end} className="*:flex *:items-center *:justify-end">
            {end === 'clear' ? (
              <IconButton
                aria-label={clearLabel}
                variant="ghost"
                size={button.size}
                className={cn(mutedEndButton, button.className)}
                // Focus stays in the input, and a phone keeps its keyboard up.
                onMouseDown={(event) => event.preventDefault()}
                onClick={clear}
              >
                <X />
              </IconButton>
            ) : end === 'shortcut' ? (
              // Left to right in any layout, or ⌘K would read K⌘.
              <span dir="ltr" className="me-1.5 flex">
                <KeyboardKey accessibleLabel={shortcutLabel}>{shortcut}</KeyboardKey>
              </span>
            ) : null}
          </Crossfade>
        </span>
      }
    />
  );
}
