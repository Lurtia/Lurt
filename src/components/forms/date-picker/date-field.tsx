'use client';

import { Field } from '@base-ui/react/field';
import { Input } from '@base-ui/react/input';
import type { Popover as BasePopover } from '@base-ui/react/popover';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { flushSync } from 'react-dom';

import { cn } from '../../../lib/cn';
import { rowFocusRing } from '../../../lib/focus-ring';
import { focusedElement, hasFocus } from '../../../lib/has-focus';
import { Crossfade } from '../../feedback/shared/crossfade';
import { Popover, PopoverContent, PopoverTrigger } from '../../overlays/popover';
import { useSheetOnPhones } from '../../overlays/sheet/sheet-on-phones';
import { IconButton } from '../button/icon-button';
import { useFieldsetDisabled } from '../choice/use-fieldset-disabled';
import { endButtons, mutedEndButton } from '../field/end-button';
import type { FieldSize } from '../field/field-styles';
import { InField } from '../field/in-field';
import { useFieldValue } from '../field/use-field-value';
import { TextFieldBase, type TextFieldProps } from '../text-field/text-field';
import type { DatePickerOptions } from './picker-options';

// The end of the field takes `pe-[3px]`, for the clear button. Without it, the
// slot ends the input where the padding of the design would.
const emptyEndSlot: Record<FieldSize, string> = {
  sm: 'not-has-[button]:-ms-1.5 not-has-[button]:w-2',
  md: 'not-has-[button]:-ms-2 not-has-[button]:w-3',
  lg: 'not-has-[button]:-ms-2 not-has-[button]:w-4',
};

/** The props of a field that a date picker passes on to its text field. */
export type DateFieldTextProps = Omit<
  TextFieldProps,
  | 'value'
  | 'defaultValue'
  | 'onValueChange'
  | 'type'
  | 'leadingIcon'
  | 'trailingIcon'
  | 'children'
  | 'min'
  | 'max'
  | 'ref'
>;

export interface DateFieldProps
  extends DateFieldTextProps, Pick<DatePickerOptions, 'clearable' | 'container' | 'sheetOnPhones'> {
  inputRef: Ref<HTMLInputElement>;
  text: string;
  onType: (text: string) => void;
  onCommit: () => void;
  /** Why the text cannot be submitted, for the browser's validation. */
  validity: string;
  /** The error to show for what was typed. */
  problem: string | undefined;
  /** One entry of the form for each, under the field's `name`. */
  submitted: string[];
  /** What a `Form` and the `validate` of a `Field` get. */
  value: unknown;
  /** The value taken: a change of it has a `Field` judge it again. */
  committed: unknown;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerLabel: string;
  dialogLabel: string;
  clearLabel: string;
  /** Takes the date away; the text has been emptied as typing would. */
  onClear: () => void;
  popupClassName: string;
  popup: ReactNode;
}

/**
 * Takes Tab from the last stop of the calendar to the first, and back. Base UI
 * traps the focus only around a close button, and then hides the field, which is
 * part of the picker, from screen readers.
 */
function wrapTab(event: KeyboardEvent<HTMLElement>) {
  const stops = [
    ...event.currentTarget.querySelectorAll<HTMLElement>('button, input, a[href], [tabindex]'),
  ].filter((stop) => stop.tabIndex >= 0 && !stop.matches(':disabled') && !stop.closest('[inert]'));
  const at = stops.indexOf(event.target as HTMLElement);
  const leaves = event.shiftKey ? at === 0 : at === stops.length - 1;
  if (!leaves) return;
  event.preventDefault();
  stops.at(event.shiftKey ? -1 : 0)?.focus();
}

/**
 * The text field of a date with the calendar in a popup: an APG date picker
 * combobox. The field is typed into; its icon, a press on it or Arrow Down open
 * the calendar.
 */
export function DateField({
  inputRef,
  text,
  onType,
  onCommit,
  validity,
  problem,
  submitted,
  value,
  committed,
  open,
  onOpenChange,
  triggerLabel,
  dialogLabel,
  clearLabel,
  onClear,
  clearable = true,
  popupClassName,
  popup,
  container,
  sheetOnPhones,
  size = 'sm',
  disabled: disabledProp = false,
  readOnly = false,
  error,
  onBlur,
  onFocus,
  onKeyDown,
  ...props
}: DateFieldProps) {
  const sheet = useSheetOnPhones(sheetOnPhones);
  const field = useContext(InField);
  const input = useRef<HTMLInputElement | null>(null);
  // The browser turns only the input off: a press beside it would still open.
  const inFieldset = useFieldsetDisabled(input);
  const disabled = disabledProp || inFieldset || (field?.disabled ?? false);
  const locked = disabled || readOnly;
  const shown = open && !locked;

  const trigger = useRef<HTMLButtonElement>(null);
  const clearer = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const popupId = useId();
  const entry = useRef<HTMLInputElement>(null);
  /** Whether focus is in the calendar, or on its way there, and so kept in it. */
  const [entered, setEntered] = useState(true);
  /**
   * Whether a finger was the last to press. Base UI does not say for a popup
   * that a day or a button of its content closes.
   */
  const finger = useRef(false);
  /** Whether a pointer opened the popup, a finger or a mouse, rather than a key. */
  const pointed = useRef(false);

  const setInput = useCallback(
    (element: HTMLInputElement | null) => {
      input.current = element;
      if (typeof inputRef === 'function') inputRef(element);
      else if (inputRef) inputRef.current = element;
    },
    [inputRef],
  );

  const control = () => input.current?.closest<HTMLElement>('[data-field-control]') ?? null;
  const dayInFocus = () =>
    panel.current?.querySelector<HTMLElement>("[data-state='current'] [tabindex='0']") ?? null;

  useLayoutEffect(() => {
    input.current?.setCustomValidity(validity);
  }, [validity]);

  // After the validity, which a Field that judges again reads.
  useFieldValue(
    value,
    () => (entry.current?.matches(':disabled') ? undefined : entry.current?.name),
    { control: input, committed },
  );

  // A press anywhere on the field opens the calendar.
  const press = useRef({ shown, locked, onOpenChange });
  useLayoutEffect(() => {
    press.current = { shown, locked, onOpenChange };
  });
  useEffect(() => {
    const box = control();
    if (!box) return;
    let touch = false;
    let pressed = false;
    // The buttons of the field do what they say, and no more.
    const ours = (event: Event) =>
      ![trigger, clearer].some((button) => button.current?.contains(event.target as Node));
    const onPointerDown = (event: PointerEvent) => {
      touch = event.pointerType === 'touch';
      // Not the click that a label sends on to its input.
      pressed = event.button === 0 && ours(event);
    };
    const onMouseDown = (event: MouseEvent) => {
      // A first tap opens the calendar alone: the keyboard of a phone would cover
      // it. A second one goes to the input.
      if (!touch || !ours(event) || press.current.shown || press.current.locked) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const onClick = (event: MouseEvent) => {
      if (!pressed || !ours(event)) return;
      pressed = false;
      if (press.current.shown || press.current.locked) return;
      setEntered(touch);
      pointed.current = true;
      press.current.onOpenChange(true);
    };
    box.addEventListener('pointerdown', onPointerDown);
    box.addEventListener('mousedown', onMouseDown);
    box.addEventListener('click', onClick);
    return () => {
      box.removeEventListener('pointerdown', onPointerDown);
      box.removeEventListener('mousedown', onMouseDown);
      box.removeEventListener('click', onClick);
    };
  }, []);

  const handleOpenChange = (next: boolean, details: BasePopover.Root.ChangeEventDetails) => {
    if (!next && (details.reason === 'outside-press' || details.reason === 'focus-out')) {
      const to =
        details.reason === 'focus-out'
          ? (details.event as FocusEvent).relatedTarget
          : details.event.target;
      // The field is part of it.
      if (to instanceof Node && control()?.contains(to)) {
        details.cancel();
        return;
      }
    }
    if (next) {
      setEntered(true);
      // A key pressing a button clicks too, with no count.
      pointed.current = details.event instanceof MouseEvent && details.event.detail > 0;
    }
    onOpenChange(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event as Parameters<NonNullable<typeof onKeyDown>>[0]);
    // Safari ends a composition before its last key, which says only 229.
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (locked) return;
        setEntered(true);
        pointed.current = false;
        if (shown) dayInFocus()?.focus();
        else onOpenChange(true);
        return;
      case 'ArrowUp':
        if (!shown || !event.altKey) return;
        event.preventDefault();
        onOpenChange(false);
        return;
      case 'Enter':
        // Before the browser submits the form.
        flushSync(onCommit);
        if (!shown) return;
        event.preventDefault();
        onOpenChange(false);
        return;
      case 'Escape':
        if (!shown) return;
        event.preventDefault();
        // A dialog around the field stays open.
        event.stopPropagation();
        onOpenChange(false);
        return;
      case 'Tab':
        // Before focus moves on: what Base UI puts round an open trigger would
        // catch it.
        if (shown) flushSync(() => onOpenChange(false));
    }
  };

  const clear = (event: ReactMouseEvent) => {
    const element = input.current!;
    // As typing would, so that a Field and every handler hear of it. Not
    // `element.value = ''`, which React takes for its own doing and ignores.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(element, '');
    element.dispatchEvent(new Event('input', { bubbles: true }));
    onClear();
    // Not into the input after a tap: that would bring up the keyboard.
    const tapped = event.detail !== 0 && finger.current;
    if (hasFocus(element)) return;
    (tapped ? trigger.current : element)?.focus();
  };

  const clearShown = clearable && text !== '' && !locked;
  const button = endButtons[size];

  return (
    <Popover open={shown} onOpenChange={handleOpenChange} modal={entered ? 'trap-focus' : false}>
      <TextFieldBase
        autoComplete="off"
        {...props}
        ref={setInput}
        type="text"
        size={size}
        value={text}
        onValueChange={onType}
        disabled={disabledProp}
        readOnly={readOnly}
        error={error ?? problem}
        aria-invalid={problem ? true : props['aria-invalid']}
        role="combobox"
        aria-haspopup="dialog"
        aria-expanded={shown}
        aria-controls={shown ? popupId : undefined}
        aria-autocomplete="none"
        onKeyDown={handleKeyDown}
        onFocus={(event) => {
          onFocus?.(event);
          setEntered(false);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          // Another window: the input still has focus when the page gets it back.
          const element = event.currentTarget;
          if (!hasFocus(element)) onCommit();
        }}
        leadingIcon={
          <PopoverTrigger
            ref={trigger}
            // The input is the one Tab stop, and Arrow Down opens from it.
            tabIndex={-1}
            disabled={locked}
            aria-label={triggerLabel}
            className={cn(
              'grid cursor-pointer place-items-center rounded-control disabled:cursor-not-allowed',
              ...rowFocusRing,
            )}
          >
            <CalendarIcon />
          </PopoverTrigger>
        }
        {...(clearable && {
          controlClassName: 'pe-[calc(--spacing(1)-1px)]',
          end: (
            <span data-date-end="" className={cn('flex shrink-0', emptyEndSlot[size])}>
              <Crossfade
                swapKey={clearShown ? 'clear' : 'none'}
                className="*:flex *:items-center *:justify-end"
              >
                {clearShown ? (
                  <IconButton
                    ref={clearer}
                    aria-label={clearLabel}
                    variant="ghost"
                    size={button.size}
                    className={cn(mutedEndButton, button.className)}
                    onPointerDown={(event) => {
                      finger.current = event.pointerType === 'touch';
                    }}
                    // Focus in the input stays there, and a phone keeps its keyboard up.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={clear}
                  >
                    <X />
                  </IconButton>
                ) : null}
              </Crossfade>
            </span>
          ),
        })}
        renderInput={(inputProps) => (
          <Input
            {...inputProps}
            // The text is not what is submitted: that is beside it, under the
            // name Base UI gives, which may be that of a Field.
            render={(given) => {
              const { name, ...rest } = given as InputHTMLAttributes<HTMLInputElement>;
              return (
                <>
                  <input {...rest} />
                  {name
                    ? submitted.map((text, index) => (
                        <input
                          key={index}
                          ref={index === 0 ? entry : undefined}
                          type="hidden"
                          name={name}
                          form={rest.form}
                          disabled={rest.disabled}
                          value={text}
                        />
                      ))
                    : null}
                </>
              );
            }}
          />
        )}
      />
      <PopoverContent
        ref={panel}
        id={popupId}
        aria-label={dialogLabel}
        placement="bottom"
        arrow={false}
        anchor={control}
        container={container}
        sheetOnPhones={sheet}
        // A calendar is narrower than the sheet a phone may show it in.
        className={cn(popupClassName, sheet && 'max-sm:items-center')}
        initialFocus={() => {
          if (!entered) return false;
          const day = dayInFocus();
          if (!day || !pointed.current) return day ?? true;
          // A popup opened by a pointer is shown from its top: on a short screen,
          // scrolling to the day would take what is above the calendar away.
          day.focus({ preventScroll: true });
          return false;
        }}
        finalFocus={(closedBy) => {
          // Focus that is in the field already, or gone elsewhere, stays there.
          const active = input.current && focusedElement(input.current.ownerDocument);
          const lost = !active || active === input.current?.ownerDocument.body;
          if (!lost && !panel.current?.contains(active)) return false;
          // Not into the input after a tap: that would bring up the keyboard.
          return closedBy === 'touch' || finger.current ? trigger.current : input.current;
        }}
        onFocus={() => setEntered(true)}
        onPointerDownCapture={(event) => {
          finger.current = event.pointerType === 'touch';
        }}
        onKeyDownCapture={(event) => {
          finger.current = false;
          if (event.key === 'Tab') wrapTab(event);
        }}
      >
        {/* What is in the popup is no control of a Field around the picker, and
            must not take its name, its value or its state from it. */}
        <InField.Provider value={null}>
          <Field.Root className="contents">{popup}</Field.Root>
        </InField.Provider>
      </PopoverContent>
    </Popover>
  );
}
