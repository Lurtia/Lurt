'use client';

import { Autocomplete } from '@base-ui/react/autocomplete';
import { Field } from '@base-ui/react/field';
import { Input } from '@base-ui/react/input';
import {
  useCallback,
  useContext,
  useId,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';

import { BeforeUpdate } from '../../../lib/before-update';
import { cn } from '../../../lib/cn';
import { useListEntries } from '../../data/internal/list-motion';
import { Tag } from '../../data/tag/tag';
import { useWrapMotion } from '../../data/tag/use-wrap-motion';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldLabel, type FieldSize } from '../field/field-styles';
import { FormTags, InField } from '../field/in-field';
import { LoadingLine, useFieldLoading } from '../field/loading-line';
import { useFormReset } from '../select/use-form-reset';
import { Suggestions } from './suggestions';
import { useInputState } from './use-input-state';
import { useWrapped } from './use-wrapped';

/**
 * Besides these, takes every prop of an `<input>` and of Base UI's `Input`; they
 * go on the input you type in. Give it a `label`, or an `aria-label` where there
 * is no room for one; inside a `Field` it takes no `label`, `helper` or `error`.
 */
export interface TagsInputProps
  extends
    Omit<
      Input.Props,
      'className' | 'size' | 'children' | 'value' | 'defaultValue' | 'onValueChange'
    >,
    FieldProps {
  /** Goes on the outermost element; other props go on the input. */
  className?: string;
  /**
   * 32, 40 or 48px high while the tags fit one line; the tags are 24, 28 or 32px.
   * @default 'sm'
   */
  size?: FieldSize;
  /** The tags. */
  value?: readonly string[];
  /** The tags at first, and after a form reset. @default [] */
  defaultValue?: readonly string[];
  /** Called with the new list when a tag is added or removed. */
  onValueChange?: (value: string[]) => void;
  /** The text being typed. */
  inputValue?: string;
  /** The text at first, and after a form reset. @default '' */
  defaultInputValue?: string;
  /** Called with the new text as it is typed, and when it becomes a tag. */
  onInputValueChange?: (inputValue: string) => void;
  /**
   * What ends a tag besides Enter, typed or pasted.
   * @default /[,;\t\n\r]/
   */
  separator?: RegExp;
  /**
   * Refuses a tag: return the message to show as the error, or nothing to take
   * it. The refused text stays in the input. A tag that is already there,
   * whatever its case, is refused without asking.
   */
  validate?: (tag: string, tags: readonly string[]) => ReactNode;
  /** Makes a tag of what is left in the input when it loses focus. @default true */
  addOnBlur?: boolean;
  /**
   * What the X of a tag does, said before the tag in its accessible name.
   * @default 'Remove'
   */
  removeLabel?: string;
  /** The error for a tag that is already there. @default (tag) => `“${tag}” is already on the list.` */
  duplicateMessage?: (tag: string) => string;
  /** Tells screen readers which tags were added. @default (tags) => `${tags.join(', ')} added` */
  addedMessage?: (tags: string[]) => string;
  /** Tells screen readers which tags were removed. @default (tags) => `${tags.join(', ')} removed` */
  removedMessage?: (tags: string[]) => string;
  /**
   * Offers these under the field, narrowed by what is typed; those already added
   * are left out. Pass `[]`, not `undefined`, while they are still on their way,
   * with `loading`.
   */
  suggestions?: readonly string[];
  /** The heading over the suggestions, and their accessible name. @default 'Suggestions' */
  suggestionsLabel?: string;
  /**
   * Tells screen readers how many suggestions the typed text left.
   * @default (count) => `${count} suggestions`, or '1 suggestion'
   */
  resultsMessage?: (count: number) => string;
  /** Whether the suggestions are open. They only show while there is one to offer. */
  open?: boolean;
  /** Whether they are open at first. @default false */
  defaultOpen?: boolean;
  /** Called when the suggestions should open or close. */
  onOpenChange?: (open: boolean) => void;
  /** Goes on the menu of suggestions. */
  popupClassName?: string;
  /** The input you type in. */
  ref?: Ref<HTMLInputElement>;
}

const defaultSeparator = /[,;\t\n\r]/;
const none: readonly string[] = [];

const added = (tags: string[]) => `${tags.join(', ')} added`;
const removed = (tags: string[]) => `${tags.join(', ')} removed`;
const duplicate = (tag: string) => `“${tag}” is already on the list.`;
const results = (count: number) => (count === 1 ? '1 suggestion' : `${count} suggestions`);

const refused = (message: ReactNode) =>
  message !== undefined && message !== null && message !== false && message !== '';

/** The browser's own words for a required field, in its own language. */
function requiredMessage() {
  const probe = document.createElement('input');
  probe.required = true;
  return probe.validationMessage;
}

// One line: the padding of Figma less the border, and 4px between. Once the tags
// wrap: 10px all round, 6px between and the radius stops being half the height.
const controlSizes: Record<FieldSize, string> = {
  sm: 'min-h-8 rounded-[16px] px-[3px] py-[3px] text-body-sm',
  md: 'min-h-10 rounded-[20px] px-[5px] py-[5px] text-body-md',
  lg: 'min-h-12 rounded-[24px] px-[7px] py-[7px] text-body-lg',
};

const inputHeights: Record<FieldSize, string> = { sm: 'h-6', md: 'h-7', lg: 'h-8' };

/** Puts the placeholder where Figma has it while there is no tag before it. */
const emptyIndent: Record<FieldSize, string> = { sm: 'ms-2', md: 'ms-2.5', lg: 'ms-3' };

/** The input without its name, which is kept where it can be read and submits nothing. */
const nameless = ({ name, ...props }: ComponentProps<'input'>) => (
  <input {...props} data-name={name} />
);

/**
 * Base UI drops what a `Form` said of a name once the value of its control
 * changes, and to it that is the text in the input. This stands for the tags: a
 * control of the same name, disabled, so it is neither sent nor judged.
 */
const Drops = ({ name, tags }: { name: string; tags: string }) => (
  <Field.Root name={name} disabled render={<span hidden />}>
    {/* Without `autoFocus`, which means nothing here and does not survive hydration. */}
    {/* An `output`: Base UI reads its `validity`, and no selector takes it for an input. */}
    <Field.Control
      value={tags}
      onValueChange={() => {}}
      render={({ autoFocus, ...props }) => <output {...props} />}
    />
  </Field.Root>
);

const tagButtons = (control: HTMLElement) => [
  ...control.querySelectorAll<HTMLButtonElement>(
    ':scope > [data-tag-value]:not([data-leaving]) button',
  ),
];

/**
 * A field that turns what you type into removable tags, on Enter or a separator.
 * It is a pill on one line and grows, with a smaller radius, as the tags wrap.
 *
 * Arrow keys walk from the input to the tags; Backspace or Delete removes the one
 * in focus, and Backspace in the empty input removes the last one. A `name`
 * submits one value for each tag, and `required` asks for at least one.
 */
export function TagsInput({
  className,
  size = 'sm',
  label,
  helper,
  error,
  loading: loadingProp,
  loadingLabel,
  value: valueProp,
  defaultValue,
  onValueChange,
  inputValue,
  defaultInputValue,
  onInputValueChange,
  separator = defaultSeparator,
  validate,
  addOnBlur = true,
  removeLabel = 'Remove',
  duplicateMessage = duplicate,
  addedMessage = added,
  removedMessage = removed,
  suggestions,
  suggestionsLabel = 'Suggestions',
  resultsMessage = results,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  popupClassName,
  ref,
  disabled: disabledProp = false,
  readOnly = false,
  required = false,
  name,
  form,
  placeholder = 'Add tags…',
  autoComplete = 'off',
  onKeyDown,
  onPaste,
  onBlur,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': describedBy,
  'aria-busy': ariaBusy,
  ...inputProps
}: TagsInputProps) {
  const busy = useFieldLoading(loadingProp, loadingLabel);
  const id = useId();
  const labelId = `${id}label`;
  const tagsId = `${id}tags`;

  const [ownValue, setOwnValue] = useState(defaultValue ?? none);
  const tags = valueProp ?? ownValue;
  const [ownText, setOwnText] = useState(defaultInputValue ?? '');
  const text = inputValue ?? ownText;
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  /** Why the last tag was refused, until the text changes. */
  const [refusal, setRefusal] = useState<ReactNode>(null);
  const [announcement, setAnnouncement] = useState('');

  const control = useRef<HTMLDivElement>(null);
  const field = useContext(InField);
  const fieldLabelId = field?.labelId;
  const input = useRef<HTMLInputElement | null>(null);
  const around = useInputState(input, Boolean(suggestions));
  const disabled = disabledProp || around.disabled;
  const locked = disabled || readOnly;
  // As Base UI has it, the name of a Field wins.
  const fieldName = around.name ?? name;

  // The input holds what is being typed. The tags are what a Field validates and
  // a Form reads, and a refusal is for the Field to show.
  const fieldValue = field?.value;
  useInsertionEffect(() => {
    if (!fieldValue) return;
    fieldValue.current = tags;
    return () => {
      fieldValue.current = undefined;
    };
  }, [fieldValue, tags]);
  // Base UI judges a field as its text changes, which tags can do without.
  const listed = JSON.stringify(tags);
  const seen = useRef(listed);
  useLayoutEffect(() => {
    if (seen.current === listed) return;
    seen.current = listed;
    field?.changed(input.current?.getAttribute('aria-invalid') === 'true');
  });
  const report = field?.report;
  useLayoutEffect(() => {
    if (!report) return;
    report({ name, error: refusal });
    return () => report({});
  }, [report, name, refusal]);
  const formTags = useContext(FormTags);
  const submits = disabled ? undefined : fieldName;
  useLayoutEffect(() => {
    if (!formTags || !submits) return;
    formTags.set(id, { name: submits, tags });
    return () => void formTags.delete(id);
  }, [formTags, id, submits, tags]);

  // `required` is the browser's and looks at the input only: with text in it but
  // no tag, that has to be said. With suggestions a `Form` judges the hidden
  // input of the autocomplete, so both are told.
  const unmet = required && !locked && tags.length === 0 && text !== '';
  const judged = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    const elements = [input.current, judged.current].filter((element) => element !== null);
    if (!unmet) return;
    for (const element of elements) element.setCustomValidity(requiredMessage());
    return () => {
      for (const element of elements) element.setCustomValidity('');
    };
  }, [unmet, suggestions !== undefined]);

  const resetRef = useFormReset(ref, () => {
    setOwnValue(defaultValue ?? none);
    setOwnText(defaultInputValue ?? '');
    setRefusal(null);
  });
  const inputRef = useCallback(
    (element: HTMLInputElement | null) => {
      input.current = element;
      resetRef(element);
    },
    [resetRef],
  );

  // What the user last asked for: it is announced when it happens, which a
  // parent may do later, or never.
  const requested = useRef<string | null>(null);
  const previousTags = useRef(tags);

  const setText = (next: string) => {
    if (next === text) return;
    setOwnText(next);
    onInputValueChange?.(next);
  };

  const setTags = (next: string[]) => {
    requested.current = JSON.stringify(next);
    setOwnValue(next);
    onValueChange?.(next);
  };

  /** Adds what it can of `parts` and returns what was refused. */
  const add = (parts: string[]) => {
    const next = [...tags];
    const known = new Set(next.map((tag) => tag.toLocaleLowerCase()));
    const rejected: string[] = [];
    let message: ReactNode = null;
    for (const part of parts) {
      const tag = part.trim();
      if (!tag) continue;
      const reason = known.has(tag.toLocaleLowerCase())
        ? duplicateMessage(tag)
        : validate?.(tag, next);
      if (refused(reason)) {
        rejected.push(tag);
        message ??= reason;
      } else {
        next.push(tag);
        known.add(tag.toLocaleLowerCase());
      }
    }
    if (next.length > tags.length) setTags(next);
    setRefusal(message);
    return rejected.join(', ');
  };

  const remove = (tag: string) => {
    if (locked) return;
    setRefusal(null);
    setTags(tags.filter((other) => other !== tag));
  };
  // The tags on screen are kept between renders, with the handler they were given.
  const latestRemove = useRef(remove);
  useLayoutEffect(() => {
    latestRemove.current = remove;
  });

  /** Typed text: everything up to the last separator becomes tags. */
  const handleText = (next: string) => {
    const parts = next.split(separator);
    if (parts.length === 1 || locked) {
      setRefusal(null);
      setText(next);
      return;
    }
    const rest = parts.pop()!;
    const kept = add(parts);
    setText([kept, rest].filter(Boolean).join(', '));
  };

  const commit = () => {
    if (locked || !text.trim()) return;
    setText(add(text.split(separator)));
  };

  const elements = useMemo(() => {
    const seen = new Map<string, number>();
    return tags.map((tag) => {
      // A list given by the parent may hold one twice.
      const repeat = seen.get(tag) ?? 0;
      seen.set(tag, repeat + 1);
      return (
        <Tag
          key={repeat ? `${tag}\n${repeat}` : tag}
          data-value={tag}
          tone="accent"
          size={size}
          open
          onOpenChange={() => latestRemove.current(tag)}
          removable={!readOnly}
          disabled={disabled}
          removeLabel={removeLabel}
        >
          {tag}
        </Tag>
      );
    });
  }, [tags, size, readOnly, disabled, removeLabel]);
  const { entries, remove: forget } = useListEntries(elements);

  // Before the motion, so that it sees the layout the row ends up with.
  useWrapped(control);
  const measure = useWrapMotion(control, (key, gone) => {
    if (gone) forget(key);
  });

  useLayoutEffect(() => {
    // One Tab stop: the arrows reach the tags from the input.
    for (const button of tagButtons(control.current!)) button.tabIndex = -1;

    const before = previousTags.current;
    previousTags.current = tags;
    if (requested.current !== JSON.stringify(tags)) return;
    requested.current = null;
    const came = tags.filter((tag) => !before.includes(tag));
    const went = before.filter((tag) => !tags.includes(tag));
    if (came.length) setAnnouncement(addedMessage(came));
    else if (went.length) setAnnouncement(removedMessage(went));
  });

  const rtl = () => getComputedStyle(control.current!).direction === 'rtl';

  const highlighted = useRef<string | undefined>(undefined);
  const { contains } = Autocomplete.useFilter();
  const taken = new Set(tags.map((tag) => tag.toLocaleLowerCase()));
  const matches =
    suggestions?.filter(
      (entry) => !taken.has(entry.toLocaleLowerCase()) && contains(entry, text.trim()),
    ) ?? [];
  const open = (openProp ?? ownOpen) && matches.length > 0 && !locked;

  const changeOpen = (next: boolean) => {
    setOwnOpen(next);
    onOpenChange?.(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event as Parameters<NonNullable<typeof onKeyDown>>[0]);
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
    const field = event.currentTarget;

    if (event.key === 'Enter') {
      // A highlighted suggestion is Base UI's to take.
      if (open && highlighted.current !== undefined) return;
      // With nothing typed, Enter submits the form as in any field.
      if (locked || !text.trim()) return;
      event.preventDefault();
      commit();
    } else if (event.key === 'Backspace' && field.value === '') {
      // Held down, it stops at the text: it does not eat through the tags.
      const last = tags.at(-1);
      if (last !== undefined && !event.repeat) remove(last);
    } else if (event.key === (rtl() ? 'ArrowRight' : 'ArrowLeft') && !event.shiftKey) {
      // Some types, such as email, have no caret to ask about.
      const atStart = field.value === '' || (field.selectionStart === 0 && !field.selectionEnd);
      const button = tagButtons(control.current!).at(-1);
      if (!atStart || !button) return;
      event.preventDefault();
      button.focus();
    }
  };

  /** Keys on the X of a tag. */
  const handleTagKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = tagButtons(event.currentTarget);
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const [back, forward] = rtl() ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
    let next: HTMLElement | null | undefined;
    if (event.key === back) next = buttons[index - 1];
    else if (event.key === forward) next = buttons[index + 1] ?? input.current;
    else if (event.key === 'Home') next = buttons[0];
    else if (event.key === 'End' || event.key === 'Escape') next = input.current;
    else if (event.key === 'Backspace' || event.key === 'Delete') {
      const item = buttons[index]!.closest<HTMLElement>('[data-slot="tag"]')!;
      if (!event.repeat) remove(item.dataset.value!);
    } else return;
    event.preventDefault();
    // Escape stops here: a dialog around the field stays open.
    event.stopPropagation();
    next?.focus();
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(event as Parameters<NonNullable<typeof onPaste>>[0]);
    if (event.defaultPrevented || locked) return;
    const pasted = event.clipboardData.getData('text');
    if (pasted.split(separator).length === 1) return;
    event.preventDefault();
    const field = event.currentTarget;
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? field.value.length;
    const whole = field.value.slice(0, start) + pasted + field.value.slice(end);
    setText(add(whole.split(separator)));
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    onBlur?.(event as Parameters<NonNullable<typeof onBlur>>[0]);
    // Another window: the input still has focus when the page gets it back.
    if (event.currentTarget.ownerDocument.activeElement === event.currentTarget) return;
    if (event.relatedTarget?.closest('[data-tags-menu]')) return;
    // Base UI leaves a controlled menu open when Tab takes focus away.
    if (open) changeOpen(false);
    if (addOnBlur && !control.current!.contains(event.relatedTarget)) commit();
  };

  /** A press on the padding or a tag belongs to the input, and focus stays there. */
  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as Element;
    if (event.button !== 0 || !event.currentTarget.contains(target)) return;
    if (target === input.current) return;
    event.preventDefault();
    if (!target.closest('button')) input.current?.focus();
  };

  const fieldProps = {
    render: nameless,
    ...inputProps,
    ref: inputRef,
    // Only its own: what is around the input turns it off itself, and is read back.
    disabled: disabledProp,
    readOnly,
    form,
    autoComplete,
    // Asks for a tag, not for text: the tags are not in this input.
    required: required && tags.length === 0,
    'aria-required': required || undefined,
    'aria-busy': busy.loading || ariaBusy,
    placeholder,
    'data-has-tags': tags.length ? '' : undefined,
    ...(ariaLabel && { 'aria-label': ariaLabel }),
    ...(ariaLabelledBy && { 'aria-labelledby': ariaLabelledBy }),
    'aria-describedby': cn(tags.length > 0 && tagsId, describedBy) || undefined,
    size: 1,
    onKeyDown: handleKeyDown,
    onPaste: handlePaste,
    onBlur: handleBlur,
    className: cn(
      // outline-none, not outline-hidden: the border shows focus, and a
      // transparent outline would box the input in forced colours.
      // No width of its own, only the line's: the sizer says how much the text needs.
      'col-start-1 row-start-1 w-0 min-w-full bg-transparent text-text outline-none field-text-motion tags-input-placeholder',
      tags.length > 0 && 'ps-0.5',
      'disabled:cursor-not-allowed disabled:text-disabled-text',
      'forced-colors:disabled:text-[GrayText] forced-colors:disabled:placeholder:text-[GrayText]',
    ),
  };

  const row = (
    <div
      ref={control}
      data-field-control=""
      role="group"
      aria-labelledby={ariaLabelledBy ?? (label ? labelId : ariaLabel ? undefined : fieldLabelId)}
      aria-label={label ? undefined : ariaLabel}
      className={cn(
        'field-border relative flex w-full cursor-text flex-wrap content-start items-center gap-1 motion-tags-input',
        controlSizes[size],
        'data-wrapped:gap-1.5 data-wrapped:rounded-[24px] data-wrapped:p-2.5',
        // Clips a line that the field has not grown around yet, but no focus ring.
        'overflow-clip has-[button:focus-visible]:overflow-visible',
        'has-[input:disabled]:cursor-not-allowed',
      )}
      onMouseDown={handleMouseDown}
      onKeyDown={handleTagKeys}
    >
      <BeforeUpdate take={measure} />
      {entries.map((entry) => (
        <div
          key={entry.key}
          data-tag-item=""
          data-tag-key={entry.key}
          data-tag-value=""
          data-leaving={entry.exiting ? '' : undefined}
          data-exiting={entry.exiting ? '' : undefined}
          aria-hidden={entry.exiting || undefined}
          className="flex max-w-full min-w-0"
        >
          {entry.element}
        </div>
      ))}
      <div
        key="input"
        data-tag-item=""
        data-tag-key="input"
        data-tags-field=""
        className={cn(
          'grid max-w-full min-w-1 flex-auto grid-cols-[minmax(0,1fr)] overflow-clip',
          inputHeights[size],
          // After tags, the caret may stand in the end padding: a full line
          // does not grow for an input with nothing in it.
          tags.length === 0 ? emptyIndent[size] : '-me-1.5',
        )}
      >
        {/* As wide as the text, so that the input moves to a new line when it must. */}
        <span
          aria-hidden
          data-tags-sizer=""
          className={cn(
            'invisible col-start-1 row-start-1 w-max overflow-hidden whitespace-pre',
            tags.length > 0 && 'px-0.5',
          )}
        >
          {text}
        </span>
        {suggestions ? (
          <Autocomplete.Input {...fieldProps} />
        ) : (
          <Input {...fieldProps} value={text} onValueChange={handleText} />
        )}
      </div>
      <LoadingLine
        key="loading"
        loading={busy.loading}
        label={busy.loadingLabel}
        area="[data-tags-field] input"
        slides
      />
    </div>
  );

  return (
    <FieldFrame
      className={cn('min-w-0', className)}
      name={name}
      helper={helper}
      error={refused(refusal) ? refusal : error}
      refusal={refused(refusal)}
      // Its own only: what is read back from the input would keep it off for good.
      disabled={disabledProp}
    >
      {label ? (
        <Field.Label
          aria-disabled={disabled || undefined}
          className={cn(
            fieldLabel,
            'group-has-[input:disabled]/field:text-disabled-text',
            'forced-colors:group-has-[input:disabled]/field:text-[GrayText]',
          )}
        >
          <span id={labelId}>{label}</span>
        </Field.Label>
      ) : null}
      {suggestions ? (
        <Autocomplete.Root
          items={matches}
          filter={null}
          value={text}
          onValueChange={(next, details) => {
            if (details.reason === 'item-press') return setText(add([next]));
            // Escape clears a field whose menu had nothing to show: it stays shut.
            if (details.reason === 'escape-key') changeOpen(false);
            handleText(next);
          }}
          open={open}
          onOpenChange={changeOpen}
          onItemHighlighted={(item) => {
            highlighted.current = item;
          }}
          openOnInputClick
          disabled={disabledProp}
          readOnly={readOnly}
          required={required && tags.length === 0}
          form={form}
          inputRef={judged}
        >
          {row}
          <Suggestions
            items={matches}
            open={open}
            anchor={control}
            label={suggestionsLabel}
            className={popupClassName}
          />
          <span role="status" className="sr-only">
            {open && text.trim() ? resultsMessage(matches.length) : ''}
          </span>
        </Autocomplete.Root>
      ) : (
        row
      )}
      {tags.length > 0 ? (
        <span id={tagsId} hidden>
          {tags.join(', ')}
        </span>
      ) : null}
      {fieldName ? <Drops name={fieldName} tags={listed} /> : null}
      <span role="status" data-tags-announcement="" className="sr-only">
        {announcement}
      </span>
      {fieldName && !disabled
        ? tags.map((tag, index) => (
            <input key={index} type="hidden" name={fieldName} form={form} value={tag} />
          ))
        : null}
    </FieldFrame>
  );
}
