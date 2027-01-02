'use client';

import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { Field } from '@base-ui/react/field';
import { createChangeEventDetails } from '@base-ui/react/internals/createBaseUIEventDetails';
import { Check, Plus } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';

import { BeforeUpdate } from '../../../lib/before-update';
import { cn } from '../../../lib/cn';
import { hasFocus } from '../../../lib/has-focus';
import { Presence } from '../../../lib/presence';
import { Label } from '../../data/tag/tag';
import { TagPill } from '../../data/tag/tag-pill';
import { tagVariants } from '../../data/tag/tag-variants';
import { Crossfade } from '../../feedback/shared/crossfade';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldMenu, listRow, optionRow } from '../field/field-menu';
import { fieldLabel } from '../field/field-styles';
import { InField } from '../field/in-field';
import { LoadingLine, useFieldLoading } from '../field/loading-line';
import { FoldRow } from '../select/fold-row';
import { Leading } from '../select/leading';
import { OptionRows } from '../select/option-rows';
import { toSections, type SelectOption, type SelectOptions } from '../select/options';
import { useFormReset } from '../select/use-form-reset';
import { ValueText } from '../select/value-text';
import {
  handleTagKeys,
  pressTagRow,
  stepToTags,
  TagRowField,
  TagRowItems,
  useTagAnnouncement,
  useTagRow,
} from '../tags-input/tag-row';
import { useInputState } from '../tags-input/use-input-state';

/** One value with `multiple={false}`, a list of them otherwise. */
export type ComboboxValue<Multiple extends boolean | undefined = true> = Multiple extends false
  ? string | null
  : readonly string[];

type Changed<Multiple extends boolean | undefined> = Multiple extends false
  ? string | null
  : string[];

/**
 * Besides these, takes every prop of an `<input>`; they go on the input you type
 * in. Give it a `label`, or an `aria-label` where there is no room for one;
 * inside a `Field` it takes no `label`, `helper` or `error`.
 */
export interface ComboboxProps<Multiple extends boolean | undefined = true>
  extends
    Omit<
      BaseCombobox.Input.Props,
      'className' | 'size' | 'children' | 'value' | 'defaultValue' | 'onValueChange' | 'multiple'
    >,
    FieldProps {
  /** Goes on the outermost element; other props go on the input. */
  className?: string;
  /** Options, or groups of options with a heading. Their `value`s are unique. */
  options: SelectOptions;
  /**
   * Picks several options, shown as removable chips. With `false` it picks one,
   * whose label is the text of the input.
   * @default true
   */
  multiple?: Multiple;
  /** The values picked. */
  value?: ComboboxValue<Multiple> | undefined;
  /** The values picked at first, and after a form reset. @default [], or null */
  defaultValue?: ComboboxValue<Multiple> | undefined;
  /**
   * Called with the new value when an option is picked or removed.
   * `eventDetails.cancel()` refuses it.
   */
  onValueChange?: (
    value: Changed<Multiple>,
    eventDetails: BaseCombobox.Root.ChangeEventDetails,
  ) => void;
  /**
   * The text in the input. With `multiple={false}`, a controlled one does not
   * follow a `value` changed from outside: change both.
   */
  inputValue?: string;
  /** The text at first, and after a form reset. @default '', or the label of the picked option */
  defaultInputValue?: string;
  /**
   * Called with the new text as it is typed, cleared or filled in.
   * `eventDetails.reason` says which, and `eventDetails.cancel()` refuses it.
   */
  onInputValueChange?: (
    inputValue: string,
    eventDetails: BaseCombobox.Root.ChangeEventDetails,
  ) => void;
  /** Whether the menu is open. */
  open?: boolean;
  /** Whether it is open at first. @default false */
  defaultOpen?: boolean;
  /** Called when the menu should open or close. `eventDetails.cancel()` refuses it. */
  onOpenChange?: (open: boolean, eventDetails: BaseCombobox.Root.ChangeEventDetails) => void;
  /**
   * Whether the typed text keeps an option. By default its label contains the
   * text, whatever the case and accents. Pass `null` where `options` already are
   * the results of a search, such as one on a server.
   */
  filter?: ((option: SelectOption, query: string) => boolean) | null;
  /**
   * Offers to create what was typed when no option matches it. Add the new option
   * to `options` from here and, to pick it, its value to a controlled `value`.
   */
  onCreate?: (text: string) => void;
  /** The text of the create action. @default (text) => `Create “${text}”` */
  createLabel?: (text: string) => ReactNode;
  /** The icon of the create action. @default <Plus /> */
  createIcon?: ReactNode;
  /** Shown when no option matches. @default 'No results' */
  emptyMessage?: ReactNode;
  /** Shown while loading with no option to show yet. @default 'Searching…' */
  loadingMessage?: ReactNode;
  /**
   * Tells screen readers how many options the typed text left.
   * @default (count) => `${count} results`, or '1 result'
   */
  resultsMessage?: (count: number) => string;
  /**
   * What the X of a chip does, said before the chip in its accessible name.
   * @default 'Remove'
   */
  removeLabel?: string;
  /** Tells screen readers what was picked. @default (labels) => `${labels.join(', ')} added` */
  addedMessage?: (labels: string[]) => string;
  /** Tells screen readers what was removed. @default (labels) => `${labels.join(', ')} removed` */
  removedMessage?: (labels: string[]) => string;
  /** Goes on the menu. */
  popupClassName?: string;
  /** The input you type in. */
  ref?: Ref<HTMLInputElement>;
}

const results = (count: number) => (count === 1 ? '1 result' : `${count} results`);
const added = (labels: string[]) => `${labels.join(', ')} added`;
const removed = (labels: string[]) => `${labels.join(', ')} removed`;
const create = (text: string) => `Create “${text}”`;

/** The value of the create action among the options. */
const createValue = '\u0000create';

const none: readonly string[] = [];

/** A single value or a list, as a list. */
const toList = (value: unknown): readonly string[] =>
  Array.isArray(value) ? (value as string[]) : typeof value === 'string' ? [value] : none;

const option = [...optionRow, 'shrink-0 gap-2.5 px-3.5 text-body-md'];

const message = 'px-3.5 py-2.5 text-body-md wrap-anywhere text-text-muted';

/** The slot of an option's `leading`, as wide in every row so that the labels line up. */
const optionLeading = 'size-5 in-data-disabled:opacity-50';

/** The same in a chip, 4px from its edge. It opens and closes as the icon of a `Tag` does. */
const chipLeading = [
  '-ms-1 size-5 motion-tag-slot in-data-disabled:opacity-50 [&>svg]:size-3.5',
  'motion-safe:data-starting-style:ms-0 motion-safe:data-ending-style:ms-0',
];

/** The `leading` of a picked value as it is now, for the chips, which are kept between renders. */
const LeadingContext = createContext<(value: string) => ReactNode>(() => null);

function ChipLeading({ value }: { value: string }) {
  return useContext(LeadingContext)(value);
}

function OptionContent({
  item,
  selected,
  rich,
}: {
  item: SelectOption;
  selected: boolean;
  /** Some option has a `leading`, so every row keeps room for one. */
  rich: boolean;
}) {
  return (
    <>
      {rich ? <Leading className={optionLeading}>{item.leading}</Leading> : null}
      <span className="min-w-0 flex-1 wrap-anywhere">{item.label}</span>
      <span
        aria-hidden
        className="size-4 shrink-0 text-accent motion-swap in-data-disabled:text-disabled-text forced-colors:text-inherit"
        data-inactive={!selected || undefined}
      >
        <Check className="size-4" />
      </span>
    </>
  );
}

function CreateContent({
  icon,
  rich,
  children,
}: {
  icon: ReactNode;
  rich: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <span
        aria-hidden
        className={cn('grid size-4 shrink-0 place-items-center [&_svg]:size-4', rich && 'w-5')}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1 wrap-anywhere">{children}</span>
    </>
  );
}

/** What the menu shows, which it keeps while it closes. */
interface Shown {
  options: SelectOptions;
  query: string;
  loading: boolean;
  text: string;
}

/**
 * The options of the picked values, also of those that have gone from the list,
 * as with results from a server.
 */
function usePickedOptions(options: readonly SelectOption[], values: readonly string[]) {
  const current = new Map(options.map((entry) => [entry.value, entry]));
  const [kept, setKept] = useState<ReadonlyMap<string, SelectOption>>(() => new Map());
  // By what can be compared: a `leading` is a new element on every render.
  const news = values.flatMap((value) => {
    const entry = current.get(value);
    const last = kept.get(value);
    return entry && (last?.label !== entry.label || !last.leading !== !entry.leading)
      ? [entry]
      : [];
  });
  if (news.length) {
    setKept(new Map([...kept, ...news.map((entry) => [entry.value, entry] as const)]));
  }
  return (value: string) => current.get(value) ?? kept.get(value);
}

function Menu({
  anchor,
  view,
  matches,
  selected,
  highlighted,
  creating,
  createIcon,
  createText,
  emptyMessage,
  loadingMessage,
  listName,
  rich,
  className,
}: {
  anchor: RefObject<HTMLElement | null>;
  view: Shown;
  matches: (item: SelectOption) => boolean;
  selected: readonly string[];
  highlighted: RefObject<string | undefined>;
  creating: boolean;
  createIcon: ReactNode;
  createText: ReactNode;
  emptyMessage: ReactNode;
  loadingMessage: ReactNode;
  listName: object;
  rich: boolean;
  className: string | undefined;
}) {
  const sections = toSections(view.options);
  const count = sections.flatMap((section) => section.options).filter(matches).length;
  // The message on its way out keeps saying what it said.
  const now = view.loading ? 'loading' : 'empty';
  const [kind, setKind] = useState(now);
  if (count === 0 && kind !== now) setKind(now);
  const text = (
    <div aria-hidden className={message}>
      <Crossfade swapKey={kind}>{kind === 'loading' ? loadingMessage : emptyMessage}</Crossfade>
    </div>
  );
  const creation = cn(option, 'text-accent forced-colors:text-[LinkText]');

  return (
    <BaseCombobox.Portal>
      <BaseCombobox.Positioner
        anchor={anchor}
        sideOffset={8}
        align="center"
        // Its field scrolled out of sight: what is left of it stays out of the way.
        className="z-modal data-anchor-hidden:pointer-events-none"
      >
        <BaseCombobox.Popup
          data-combobox-menu=""
          className={cn(
            fieldMenu,
            'shadow-soft-5',
            'forced-colors:outline-solid forced-colors:outline-1 forced-colors:outline-[CanvasText]',
            className,
          )}
        >
          <div className="flex min-h-0 flex-col">
            <FoldRow name="message" present={count === 0} className={listRow} ghost={text}>
              {text}
            </FoldRow>
            <BaseCombobox.List {...listName} className="flex min-h-0 flex-col overflow-y-auto">
              <OptionRows
                sections={sections}
                shown={matches}
                render={(item) => (
                  <BaseCombobox.Item
                    value={item.value}
                    disabled={item.disabled ?? false}
                    className={cn(option)}
                    render={(props, state) => (
                      <div {...props}>
                        <OptionContent item={item} selected={state.selected} rich={rich} />
                      </div>
                    )}
                  />
                )}
                ghost={(item) => (
                  <div
                    className={cn(option)}
                    data-highlighted={highlighted.current === item.value ? '' : undefined}
                    data-disabled={item.disabled ? '' : undefined}
                  >
                    <OptionContent
                      item={item}
                      selected={selected.includes(item.value)}
                      rich={rich}
                    />
                  </div>
                )}
              />
              <FoldRow
                name="create"
                present={creating}
                className={listRow}
                ghost={
                  <div
                    className={creation}
                    data-highlighted={highlighted.current === createValue ? '' : undefined}
                  >
                    <CreateContent icon={createIcon} rich={rich}>
                      {createText}
                    </CreateContent>
                  </div>
                }
              >
                <BaseCombobox.Item value={createValue} data-create="" className={creation}>
                  <CreateContent icon={createIcon} rich={rich}>
                    {createText}
                  </CreateContent>
                </BaseCombobox.Item>
              </FoldRow>
            </BaseCombobox.List>
          </div>
        </BaseCombobox.Popup>
      </BaseCombobox.Positioner>
    </BaseCombobox.Portal>
  );
}

/**
 * A text field that searches a list. Picked options become chips; the field is a
 * pill on one line and grows, with a 24px radius, as the chips wrap.
 *
 * Arrow keys walk the menu from the input, and the chips from the start of the
 * input; Backspace or Delete removes the chip in focus, and Backspace in the
 * empty input removes the last one. A `name` submits one value for each pick,
 * and `required` asks for at least one.
 */
export function Combobox<Multiple extends boolean | undefined = true>({
  className,
  options,
  multiple,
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
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  filter,
  onCreate,
  createLabel = create,
  createIcon = <Plus />,
  emptyMessage = 'No results',
  loadingMessage = 'Searching…',
  resultsMessage = results,
  removeLabel = 'Remove',
  addedMessage = added,
  removedMessage = removed,
  popupClassName,
  ref,
  id,
  disabled: disabledProp = false,
  readOnly = false,
  required = false,
  name,
  form,
  placeholder = 'Search…',
  onKeyDown,
  onBlur,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': describedBy,
  'aria-busy': ariaBusy,
  ...inputProps
}: ComboboxProps<Multiple>) {
  const several = multiple !== false;
  const busy = useFieldLoading(loadingProp, loadingLabel);
  const baseId = useId();
  const labelId = `${baseId}label`;
  const picksId = `${baseId}picks`;

  const flat = toSections(options).flatMap((section) => section.options);
  const initialValue = (): unknown => defaultValue ?? (several ? none : null);
  const [ownValue, setOwnValue] = useState(initialValue);
  const value = valueProp !== undefined ? valueProp : ownValue;
  const selected = toList(value);
  const optionOf = usePickedOptions(flat, selected);
  const labelOf = (picked: string) => optionOf(picked)?.label ?? picked;
  const leadingOf = (picked: string) => optionOf(picked)?.leading;
  const rich = flat.some((entry) => Boolean(entry.leading));

  /** What a single pick puts in the input. */
  const textFor = (picked: unknown) => {
    const [first] = several ? none : toList(picked);
    return first === undefined ? '' : labelOf(first);
  };
  const [ownText, setOwnText] = useState(() => defaultInputValue ?? textFor(value));
  const text = inputValue ?? ownText;
  /** Whether the user has typed since a single pick filled the input. */
  const [typed, setTyped] = useState(false);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);

  // A single pick that changes from outside takes its label to the input.
  const pickedText = textFor(value);
  const [syncedText, setSyncedText] = useState(pickedText);
  if (!several && syncedText !== pickedText) {
    setSyncedText(pickedText);
    setOwnText(pickedText);
    setTyped(false);
  }

  const control = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const fieldLabelId = useContext(InField)?.labelId;
  const around = useInputState(input, false);
  const disabled = disabledProp || around.disabled;
  const locked = disabled || readOnly;
  const open = !disabled && (openProp ?? ownOpen);

  const setHiddenInput = useFormReset(undefined, () => {
    setOwnValue(initialValue());
    setOwnText(
      defaultInputValue ?? textFor(valueProp !== undefined ? valueProp : initialValue()),
    );
    setTyped(false);
  });
  const inputRef = useCallback(
    (element: HTMLInputElement | null) => {
      input.current = element;
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref],
  );

  const [announcement, request] = useTagAnnouncement(
    several ? selected : none,
    addedMessage,
    removedMessage,
    labelOf,
  );

  /** False where the caller refused the text. */
  const setText = (next: string, details: BaseCombobox.Root.ChangeEventDetails) => {
    if (next === text) return true;
    onInputValueChange?.(next, details);
    if (details.isCanceled) return false;
    setOwnText(next);
    return true;
  };

  const changeOpen = (next: boolean, details: BaseCombobox.Root.ChangeEventDetails) => {
    if (next !== open) {
      onOpenChange?.(next, details);
      if (details.isCanceled) return;
      setOwnOpen(next);
    }
    if (!next) setTyped(false);
  };

  const setValue = (next: unknown, details: BaseCombobox.Root.ChangeEventDetails) => {
    onValueChange?.(next as Changed<Multiple>, details);
    if (details.isCanceled) return;
    request(toList(next));
    setOwnValue(next);
  };

  /** Without an `event` from the X of a chip, which hands none on. */
  const remove = (picked: string, event?: KeyboardEvent['nativeEvent']) => {
    if (locked) return;
    setValue(
      selected.filter((other) => other !== picked),
      createChangeEventDetails('chip-remove-press', event),
    );
  };
  // The chips on screen are kept between renders, with the handler they were given.
  const latestRemove = useRef(remove);
  useLayoutEffect(() => {
    latestRemove.current = remove;
  });

  const picks = several ? selected : none;
  const pickLabels = picks.map(labelOf);
  const led = picks.map((picked) => Boolean(leadingOf(picked)));
  const signature = JSON.stringify([picks, pickLabels, led]);
  const chips = useMemo(
    () =>
      picks.map((picked, index) => (
        <TagPill
          key={picked}
          data-value={picked}
          data-tone="accent"
          size="md"
          className={tagVariants({ tone: 'accent', size: 'md' })}
          open
          onOpenChange={() => latestRemove.current(picked)}
          removable={!readOnly}
          disabled={disabled}
          removeLabel={removeLabel}
          leading={
            <Presence present={led[index]!}>
              <Leading className={cn(chipLeading)}>
                <ChipLeading value={picked} />
              </Leading>
            </Presence>
          }
          renderLabel={(labelId) => <Label id={labelId}>{pickLabels[index]}</Label>}
        />
      )),
    // The signature stands for the picks and their labels, which are new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [signature, readOnly, disabled, removeLabel],
  );
  const { entries, measure } = useTagRow(control, chips);

  // With one pick, what leads it stands before the text, while the text is its
  // label: a search is not of anyone.
  const only = several ? undefined : selected[0];
  const onlyLeading = only === undefined ? undefined : leadingOf(only);
  const showLeading = only !== undefined && Boolean(onlyLeading) && text === labelOf(only);
  const inputLeading = several ? undefined : (
    <Presence present={showLeading}>
      <span
        data-combobox-leading=""
        aria-hidden
        className="w-6.5 shrink-0 self-center motion-collapse-x"
      >
        <ValueText id={only ?? ''}>
          <Leading className="ms-1.5 size-5 group-has-[input:disabled]/field:opacity-50">
            {onlyLeading}
          </Leading>
        </ValueText>
      </span>
    </Presence>
  );

  const { contains } = BaseCombobox.useFilter();
  const query = several || typed ? text.trim() : '';
  const now: Shown = { options, query, loading: busy.loading, text: text.trim() };
  // A closing menu keeps what it showed: the rows do not fold inside the fade.
  const [kept, setKept] = useState(now);
  if (
    open &&
    (kept.options !== now.options ||
      kept.query !== now.query ||
      kept.loading !== now.loading ||
      kept.text !== now.text)
  ) {
    setKept(now);
  }
  const view = open ? now : kept;

  const matcher = (search: string) => (item: SelectOption) =>
    search === '' ||
    filter === null ||
    (filter ? filter(item, search) : contains(item.label, search));
  /** The options a search leaves. */
  const found = (of: Shown) =>
    toSections(of.options)
      .flatMap((section) => section.options)
      .filter(matcher(of.query));
  const offers = (of: Shown) =>
    onCreate !== undefined &&
    !readOnly &&
    of.query !== '' &&
    !of.loading &&
    found(of).length === 0;

  // What the keys walk is what is there now, also while the menu still fades
  // out with what it had.
  const items = found(now).map((item) => item.value);
  const count = items.length;
  if (offers(now)) items.push(createValue);

  const highlighted = useRef<string | undefined>(undefined);

  const handleValueChange = (next: unknown, details: BaseCombobox.Root.ChangeEventDetails) => {
    if (!toList(next).includes(createValue)) {
      setValue(next, details);
      return;
    }
    details.cancel();
    // The parent makes the value up: announced once it is there.
    request();
    onCreate?.(text.trim());
    if (several) setText('', createChangeEventDetails('item-press', details.event as MouseEvent));
    // Only a press on the create row gets here.
    changeOpen(false, createChangeEventDetails('item-press', details.event as MouseEvent));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const base = event as Parameters<NonNullable<typeof onKeyDown>>[0];
    onKeyDown?.(base);
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (!several) return;
    const field = event.currentTarget;

    if (event.key === 'Escape' && !open) {
      // Escape clears the text, not the picks, which Base UI would drop too.
      base.preventBaseUIHandler();
      if (!text) return;
      event.preventDefault();
      event.stopPropagation();
      setText('', createChangeEventDetails('escape-key', event.nativeEvent));
    } else if (event.key === 'Backspace' && field.value === '') {
      // Held down, it stops at the text: it does not eat through the chips.
      const last = selected.at(-1);
      if (last !== undefined && !event.repeat) remove(last, event.nativeEvent);
    } else if (stepToTags(event, control.current!)) {
      base.preventBaseUIHandler();
      changeOpen(false, createChangeEventDetails('list-navigation', event.nativeEvent));
    }
  };

  /** Keys on the X of a chip. */
  const handleChipKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!(event.target instanceof HTMLButtonElement)) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      input.current?.focus();
      changeOpen(true, createChangeEventDetails('list-navigation', event.nativeEvent));
    } else if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey) {
      // Typing goes where the text goes: the key lands in the input.
      input.current?.focus();
    } else {
      handleTagKeys(event, input.current, (picked) => remove(picked, event.nativeEvent));
    }
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    onBlur?.(event as Parameters<NonNullable<typeof onBlur>>[0]);
    // Another window: the input still has focus when the page gets it back.
    if (hasFocus(event.currentTarget)) return;
    if (event.relatedTarget?.closest('[data-combobox-menu]')) return;
    if (open) changeOpen(false, createChangeEventDetails('focus-out', event.nativeEvent));
  };

  // The row and the list are named like the input: in a Field, by the field's label.
  const namedBy = ariaLabelledBy ?? (label ? labelId : ariaLabel ? undefined : fieldLabelId);
  const listName = namedBy ? { 'aria-labelledby': namedBy } : { 'aria-label': ariaLabel };

  return (
    <FieldFrame
      className={cn('min-w-0', className)}
      helper={helper}
      error={error}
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
      <BaseCombobox.Root<string, boolean>
        multiple={several}
        items={items}
        filter={null}
        value={(several ? selected : (value as string | null)) as string[]}
        onValueChange={handleValueChange}
        inputValue={text}
        onInputValueChange={(next, details) => {
          if (setText(next, details)) setTyped(details.reason === 'input-change');
        }}
        open={open}
        onOpenChange={changeOpen}
        itemToStringLabel={(picked) => (picked === createValue ? '' : labelOf(picked))}
        autoHighlight
        // Rows that fold away from under a resting pointer must not take the
        // highlight, and with it Enter, from what a search found. Base UI hands
        // this prop on but leaves it out of the public type.
        {...({ keepHighlight: true } as object)}
        onItemHighlighted={(item) => {
          highlighted.current = item;
        }}
        disabled={disabledProp}
        readOnly={readOnly}
        required={required}
        name={name}
        form={form}
        id={id}
        inputRef={setHiddenInput}
      >
        <LeadingContext.Provider value={leadingOf}>
          <BaseCombobox.InputGroup
            ref={control}
            data-field-control=""
            aria-labelledby={namedBy}
            aria-label={label ? undefined : ariaLabel}
            // The design: 44px on one line, 8px before a chip, and 6px between.
            className={cn(
              'field-border relative flex w-full cursor-text flex-wrap content-start items-center gap-1.5 motion-tags-input',
              'min-h-11 rounded-control-lg bg-surface-raised py-[calc(--spacing(2)-1px)] ps-2 pe-3 text-body-md',
              // Clips a line that the field has not grown around yet, but no focus ring.
              'overflow-clip has-[button:focus-visible]:overflow-visible',
              'has-[input:disabled]:cursor-not-allowed',
            )}
            onMouseDown={(event) => pressTagRow(event, input.current)}
            onKeyDown={handleChipKeys}
          >
            <BeforeUpdate take={measure} />
            <TagRowItems entries={entries} />
            <TagRowField
              key="input"
              className="h-7"
              sizer={text || placeholder}
              sizerClassName="ps-1.5 pe-0.5"
              leading={inputLeading}
            >
              <BaseCombobox.Input
                {...inputProps}
                ref={inputRef}
                aria-busy={busy.loading || ariaBusy}
                placeholder={placeholder}
                size={1}
                {...(ariaLabel && { 'aria-label': ariaLabel })}
                {...(ariaLabelledBy && { 'aria-labelledby': ariaLabelledBy })}
                aria-describedby={cn(picks.length > 0 && picksId, describedBy) || undefined}
                onKeyDown={handleKeyDown}
                onBlur={handleBlur}
                className={cn(
                  // outline-none, not outline-hidden: the border shows focus, and a
                  // transparent outline would box the input in forced colours.
                  // No width of its own, only the line's: the sizer says how much the text needs.
                  'col-start-1 row-start-1 w-0 min-w-full bg-transparent ps-1.5 text-text outline-none field-text-motion',
                  'disabled:cursor-not-allowed disabled:text-disabled-text',
                  'forced-colors:disabled:text-[GrayText] forced-colors:disabled:placeholder:text-[GrayText]',
                )}
              />
            </TagRowField>
            <LoadingLine
              key="loading"
              loading={busy.loading}
              label={busy.loadingLabel}
              area="[data-tags-field] input"
              slides
            />
          </BaseCombobox.InputGroup>
        </LeadingContext.Provider>
        <Menu
          anchor={control}
          view={view}
          matches={matcher(view.query)}
          selected={selected}
          highlighted={highlighted}
          creating={offers(view)}
          createIcon={createIcon}
          createText={createLabel(view.text)}
          emptyMessage={emptyMessage}
          loadingMessage={loadingMessage}
          listName={listName}
          rich={rich}
          className={popupClassName}
        />
      </BaseCombobox.Root>
      {picks.length > 0 ? (
        <span id={picksId} hidden>
          {pickLabels.join(', ')}
        </span>
      ) : null}
      {/* Live, so that the open menu does not hide them from screen readers. */}
      <span role="status" aria-live="polite" data-combobox-results="" className="sr-only">
        {open && !now.loading
          ? count === 0
            ? emptyMessage
            : now.query
              ? resultsMessage(count)
              : ''
          : ''}
      </span>
      <span role="status" aria-live="polite" data-combobox-announcement="" className="sr-only">
        {announcement}
      </span>
    </FieldFrame>
  );
}
