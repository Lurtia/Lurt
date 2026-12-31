'use client';

import { Field } from '@base-ui/react/field';
import { Input } from '@base-ui/react/input';
import { Clock } from 'lucide-react';
import {
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';

import { cn } from '../../../lib/cn';
import { hasFocus } from '../../../lib/has-focus';
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '../../overlays/drawer';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  type PopoverContentProps,
} from '../../overlays/popover';
import { useSheetOnPhones } from '../../overlays/sheet/sheet-on-phones';
import { Button } from '../button';
import { InField } from '../field/in-field';
import { useFieldValue } from '../field/use-field-value';
import { useFormReset } from '../select/use-form-reset';
import { TextFieldBase, type TextFieldProps } from '../text-field/text-field';
import { defaultLabels } from './labels';
import { fromMinutes, minuteList, startTime, toMinutes } from './time';
import { useTimeFormat } from './time-format';
import { panelWidths, TimePanel, type TimeOptions } from './time-panel';
import { timeProblem } from './time-picker';
import { useControlled } from './use-controlled';

/**
 * Besides these, takes every prop of a `TextField` but those for its type and
 * icons, and they go on the input. Give it a `label`, or an `aria-label` where
 * there is no room for one.
 */
export interface TimeFieldProps
  extends
    Omit<
      TextFieldProps,
      | 'type'
      | 'value'
      | 'defaultValue'
      | 'onValueChange'
      | 'leadingIcon'
      | 'trailingIcon'
      | 'min'
      | 'max'
    >,
    TimeOptions {
  /** The time as "HH:mm" on a 24-hour clock, or `null` for none. */
  value?: string | null;
  /** The time it starts with, and goes back to when its form is reset. */
  defaultValue?: string | null;
  /** Also called with a time out of range that was typed: the form will not take it. */
  onValueChange?: (value: string | null) => void;
  /** Whether the picker is showing. */
  open?: boolean;
  /** Whether it shows from the start. @default false */
  defaultOpen?: boolean;
  /** Called when the picker asks to open or close. */
  onOpenChange?: (open: boolean) => void;
  /**
   * A popup by the field, or a sheet from the bottom of the screen with a "Done"
   * button, for phones.
   * @default 'popover'
   */
  popup?: 'popover' | 'sheet';
  /**
   * The heading of the sheet, and the name of the popup.
   * @default the label, or 'Choose time'
   */
  popupTitle?: ReactNode;
  /** Where the popup is portalled to. @default document.body */
  container?: PopoverContentProps['container'];
  /**
   * The popup by the field comes up as a sheet from the bottom of the screen on a
   * phone, as other pickers do. Says otherwise than a `SheetOnPhonesProvider`
   * around it. With `popup="sheet"` it is a sheet on every screen already.
   * @default false, or what a `SheetOnPhonesProvider` around it says
   */
  sheetOnPhones?: boolean;
  /** @default '--:--' */
  placeholder?: string;
}

/**
 * A field for a time of day, which can be typed into or picked from a
 * `TimePicker` that its clock button opens. It submits "HH:mm" under its `name`,
 * which is also what a `Form` and the `validate` of a `Field` get, or `''`.
 * Once the field is left, what was typed and cannot be taken is said under it,
 * in the words of `labels`; an `error` of your own goes before that.
 */
export function TimeField({
  value: controlled,
  defaultValue = null,
  onValueChange,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  popup = 'popover',
  popupTitle,
  container,
  sheetOnPhones,
  type = 'wheel',
  min,
  max,
  isTimeDisabled,
  minuteStep,
  hourCycle = 'h23',
  locale,
  slots,
  presets,
  labels: ownLabels,
  placeholder = '--:--',
  label,
  name,
  form,
  disabled,
  readOnly,
  ref,
  className,
  onKeyDown,
  onBlur,
  onClick,
  error,
  ...props
}: TimeFieldProps) {
  const format = useTimeFormat(locale, hourCycle);
  const labels = { ...defaultLabels, ...ownLabels };
  const limits = { min, max, isTimeDisabled };
  const [value, setValue, setOwn] = useControlled(controlled, defaultValue, onValueChange);
  const [open, setOpen] = useControlled(controlledOpen, defaultOpen, onOpenChange);
  const minutes = toMinutes(value);
  const written = minutes === null ? '' : format.time(minutes);

  // What has been typed, while it goes with the value it was typed for.
  const [draft, setDraft] = useState<{ text: string; value: string | null } | null>(null);
  const typing = draft !== null && draft.value === value;
  const text = typing ? draft.text : written;

  const read = (typed: string) =>
    format.parse(typed, minutes !== null && minutes >= 720 ? 1 : 0);
  const problem = (typed: string, time: number | null) =>
    typed.trim() && read(typed) === null
      ? labels.invalid(format.time(14 * 60 + 30))
      : timeProblem(time, limits, format, labels);

  const input = useRef<HTMLInputElement | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const validate = (message: string) => input.current?.setCustomValidity(message);
  const message = problem(text, minutes);
  useLayoutEffect(() => {
    validate(message);
  }, [message]);

  // The value the field was left with after typing: what is wrong with that is
  // said under the field, until it is typed in or picked again.
  const [left, setLeft] = useState<{ value: string | null } | null>(null);
  if (left && left.value !== value) setLeft(null);
  const shownProblem = left?.value === value && message ? message : undefined;

  // The text is written for the reader: this is what is submitted and validated.
  const submitted = minutes === null ? '' : fromMinutes(minutes);
  const entry = useRef<HTMLInputElement>(null);
  useFieldValue(
    submitted,
    () => (entry.current?.matches(':disabled') ? undefined : entry.current?.name),
    { control: input },
  );

  const hidden = useFormReset(entry, () => {
    setOwn(defaultValue);
    setDraft(null);
    setLeft(null);
  });

  const choose = (next: number | null) => {
    setDraft(null);
    setLeft(null);
    validate(problem('', next));
    setValue(next === null ? null : fromMinutes(next));
  };

  const onText = (next: string) => {
    setLeft(null);
    const time = next.trim() ? read(next) : null;
    validate(problem(next, time ?? minutes));
    // A whole time, or nothing, is taken at once; the rest when the field is left.
    if (!next.trim() || (time !== null && format.complete(next))) {
      const picked = time === null ? null : fromMinutes(time);
      setDraft({ text: next, value: picked });
      setValue(picked);
    } else {
      setDraft({ text: next, value });
    }
  };

  /** Takes what is in the field for what it is, and writes it out properly. */
  const commit = () => {
    if (!typing) return;
    const time = draft.text.trim() ? read(draft.text) : null;
    if (time !== null) {
      choose(time);
      return setLeft({ value: fromMinutes(time) });
    }
    // What cannot be read stays, to be put right, and is no time.
    setDraft(draft.text.trim() ? { text: draft.text, value: null } : null);
    setLeft({ value: null });
    validate(problem(draft.text, null));
    setValue(null);
  };

  const inField = useContext(InField);
  const locked = disabled || inField?.disabled || readOnly;
  const shown = open && !locked;
  const sheet = popup === 'sheet';
  // Whether the popover by the field is a sheet on a phone.
  const onPhones = useSheetOnPhones(sheetOnPhones);
  const show = () => {
    if (locked) return;
    opener.current = input.current;
    commit();
    setOpen(true);
  };
  const onOpen = (next: boolean, details: { trigger?: Element | undefined }) => {
    if (next) {
      opener.current = (details.trigger as HTMLElement | undefined) ?? input.current;
      commit();
    }
    setOpen(next);
  };

  const title = popupTitle ?? label ?? labels.choose;
  const Trigger = sheet ? DrawerTrigger : PopoverTrigger;
  const field = (
    <TextFieldBase
      {...props}
      ref={(element: HTMLInputElement | null) => {
        input.current = element;
        if (typeof ref === 'function') return ref(element);
        if (ref) (ref as { current: HTMLInputElement | null }).current = element;
      }}
      className={className}
      label={label}
      name={name}
      form={form}
      disabled={disabled}
      readOnly={readOnly}
      placeholder={placeholder}
      error={error ?? shownProblem}
      aria-invalid={shownProblem ? true : props['aria-invalid']}
      autoComplete="off"
      // A sheet is for a phone, whose keyboard would cover it.
      inputMode={sheet ? 'none' : hourCycle === 'h12' ? 'text' : 'numeric'}
      value={text}
      onValueChange={onText}
      onBlur={(event) => {
        // Another window: the input still has focus when the page gets it back.
        const element = event.currentTarget;
        if (!hasFocus(element)) commit();
        onBlur?.(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (sheet && !event.defaultPrevented) show();
      }}
      onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
        onKeyDown?.(event as Parameters<NonNullable<typeof onKeyDown>>[0]);
        if (event.defaultPrevented) return;
        // While an input method composes, its keys are its own.
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          show();
          // Before the browser submits the form, which reads the hidden input.
        } else if (event.key === 'Enter') flushSync(commit);
      }}
      leadingIcon={
        <Trigger
          render={
            <button
              type="button"
              aria-label={labels.choose}
              disabled={locked}
              data-time-trigger=""
              className={cn(
                // Not outline-hidden, which leaves a ring at rest in forced colours.
                'size-full cursor-pointer rounded-control outline-none focus-visible:shadow-focus-accent',
                'forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid',
                'forced-colors:focus-visible:outline-[Highlight]',
                'disabled:cursor-default',
              )}
            >
              <Clock aria-hidden />
            </button>
          }
        />
      }
      renderInput={(inputProps) => (
        <Input
          {...inputProps}
          // Times read left to right, and still start where the text does.
          dir="ltr"
          className={cn(inputProps.className as string, 'tabular-nums rtl:text-right')}
          render={(renderProps) => {
            const { name: fieldName, ...shownProps } = renderProps as ComponentProps<'input'>;
            return (
              <>
                <input {...shownProps} />
                {/* The form gets "HH:mm", whatever the field shows. */}
                <input
                  ref={hidden}
                  type="hidden"
                  name={fieldName}
                  form={form}
                  disabled={shownProps.disabled}
                  value={submitted}
                />
              </>
            );
          }}
        />
      )}
    />
  );

  const panel = (className: string) => (
    // The popup is still inside the field's context, which its parts must leave.
    <InField.Provider value={null}>
      <Field.Root className="contents">
        <TimePanel
          type={type}
          value={minutes}
          onChange={choose}
          onCommit={() => setOpen(false)}
          min={min}
          max={max}
          isTimeDisabled={isTimeDisabled}
          minuteStep={minuteStep}
          hourCycle={hourCycle}
          locale={locale}
          slots={slots}
          presets={presets}
          labels={ownLabels}
          variant="plain"
          className={className}
        />
      </Field.Root>
    </InField.Provider>
  );

  if (sheet) {
    return (
      <Drawer side="bottom" variant="floating" open={shown} onOpenChange={onOpen}>
        {field}
        <DrawerContent
          title={<span className="block text-center text-body-lg-semibold leading-[normal]">{title}</span>}
          closeButton={false}
          handle={false}
          finalFocus={opener}
          container={container}
          // 8px from the edges of a phone, and no wider than one.
          className="-mb-1 w-[calc(100%+0.5rem)] max-w-105 gap-2 self-center p-4"
          actions={
            <DrawerClose
              render={
                <Button
                  size="md"
                  className="w-full"
                  onClick={() => {
                    // A wheel shows a time even where none has been picked.
                    if (minutes === null && type === 'wheel') {
                      choose(startTime(limits, minuteList(minuteStep ?? 5)));
                    }
                  }}
                />
              }
            >
              {labels.done}
            </DrawerClose>
          }
        >
          {panel(cn('w-full', type !== 'wheel' && 'p-0'))}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Popover open={shown} onOpenChange={onOpen}>
      {field}
      <PopoverContent
        arrow={false}
        placement="bottom"
        anchor={() => input.current?.closest('[data-field-control]') ?? null}
        aria-label={typeof title === 'string' ? title : labels.choose}
        finalFocus={opener}
        container={container}
        sheetOnPhones={onPhones}
        className={cn('w-auto gap-0 rounded-xl p-0 shadow-soft-4', onPhones && 'max-sm:items-center')}
      >
        {panel(panelWidths[type])}
      </PopoverContent>
    </Popover>
  );
}
