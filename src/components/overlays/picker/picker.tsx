'use client';

import { Autocomplete } from '@base-ui/react/autocomplete';
import { createChangeEventDetails } from '@base-ui/react/internals/createBaseUIEventDetails';
import { Popover as BasePopover } from '@base-ui/react/popover';
import type { BaseUIChangeEventDetails } from '@base-ui/react/types';
import { Check, Plus, Search } from 'lucide-react';
import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { CheckboxBox } from '../../forms/checkbox/checkbox-box';
import { listRow, optionRow } from '../../forms/field/field-menu';
import { LoadingLine } from '../../forms/field/loading-line';
import { FoldRow } from '../../forms/select/fold-row';
import { Leading } from '../../forms/select/leading';
import { OptionRows } from '../../forms/select/option-rows';
import { toSections, type Section, type SelectOption } from '../../forms/select/options';
import { useListHeight } from '../command-palette/use-list-height';
import { usePositionMethod } from '../position-method';
import { RowDetail } from '../row-detail';
import { sheetBackdrop, useKeyboardInset, useSheetOnPhones } from '../sheet/sheet-on-phones';
import type { OverlayPlacement } from '../types';

/** One option of a Picker. */
export interface PickerOption extends SelectOption {
  /** A second line under the label. The search does not look through it. */
  description?: string;
  /**
   * Why the option cannot be picked now, such as `Needs a connection`. The row
   * looks disabled but takes the highlight, and the reason shows in the place of
   * the description. Wins over `disabled`.
   */
  unavailable?: string;
  /** A key hint at the end. It only shows the shortcut: listen for the keys yourself. */
  shortcut?: ReactNode;
  /** More words the search finds the option by. */
  keywords?: readonly string[];
}

/** Options under a heading. */
export interface PickerOptionGroup {
  /** The heading above these options. */
  label: string;
  /** A group without any is left out. */
  options: readonly PickerOption[];
}

/** Single options, groups of them, or both. */
export type PickerOptions = ReadonlyArray<PickerOption | PickerOptionGroup>;

type Picked<Multiple extends boolean | undefined> = Multiple extends true ? string[] : string;
type Held<Multiple extends boolean | undefined> = Multiple extends true
  ? readonly string[]
  : string | null;

/**
 * Besides these, takes every prop of Base UI's `Popover.Popup`, `ref` included;
 * they go on the popup.
 */
export interface PickerProps<Multiple extends boolean | undefined = false> extends Omit<
  BasePopover.Popup.Props,
  'className' | 'children' | 'defaultValue' | 'onSelect'
> {
  /** Options, or groups of options with a heading. */
  options: PickerOptions;
  /** The name of the popup, of its search field and of the list, such as `Change status`. */
  label: string;
  /**
   * The element that opens the picker, such as an `IconButton` or a button in a
   * table cell. It keeps its own look, and gets `aria-haspopup` and
   * `aria-expanded`. Leave it out to open the picker with `open` alone.
   */
  trigger?: ReactElement;
  /** `false` where `trigger` is not a `<button>`. @default true */
  nativeButton?: boolean;
  /**
   * What the popup stands by, where that is not the trigger: such as the row
   * a shortcut acts on.
   * @default the trigger
   */
  anchor?: BasePopover.Positioner.Props['anchor'];
  /** Several options can be picked, and picking keeps the popup open. @default false */
  multiple?: Multiple;
  /** The picked value, or values with `multiple`. */
  value?: Held<Multiple> | undefined;
  /** The value picked at first. */
  defaultValue?: Held<Multiple> | undefined;
  /**
   * Called as an option is picked: with its value, or with all the picked ones.
   * `eventDetails.cancel()` refuses it, and the popup stays as it is.
   */
  onValueChange?: (
    value: Picked<Multiple>,
    eventDetails: BaseUIChangeEventDetails<'item-press'>,
  ) => void;
  /** Whether the popup is open. */
  open?: boolean;
  /** Whether it is open at first. @default false */
  defaultOpen?: boolean;
  /**
   * Called when the popup should open or close. The reason is `'item-press'`
   * where a pick or the create row closes it. `eventDetails.cancel()` refuses it.
   */
  onOpenChange?: (
    open: boolean,
    eventDetails: BaseUIChangeEventDetails<BasePopover.Root.ChangeEventReason | 'item-press'>,
  ) => void;
  /** The text in the search field. It empties as the popup closes. */
  query?: string;
  /** Called with the new text. */
  onQueryChange?: (query: string) => void;
  /**
   * Whether the typed text keeps an option. By default its label or one of its
   * keywords contains the text, whatever the case and accents. Pass `null` where
   * `options` already are the results of a search, such as one on a server.
   */
  filter?: ((option: PickerOption, query: string) => boolean) | null;
  /** Results are on the way: a line runs along the search field. @default false */
  loading?: boolean;
  /** Told to screen readers when loading starts. @default 'Loading' */
  loadingLabel?: string;
  /** Shown while loading with no result to show yet. @default 'Searching…' */
  loadingMessage?: ReactNode;
  /** The placeholder of the search field. @default 'Search…' */
  searchPlaceholder?: string;
  /** Shown when the search matches nothing. @default 'No results' */
  emptyMessage?: ReactNode;
  /**
   * Tells screen readers how many options a search left.
   * @default (count) => `${count} results`, or '1 result'
   */
  resultsMessage?: (count: number) => string;
  /**
   * Offers to create what a search did not find, and is called with the text.
   * Add the new option, and pick it, yourself.
   */
  onCreate?: (text: string) => void;
  /** The text of the create row. @default (text) => `Create “${text}”` */
  createLabel?: (text: string) => string;
  /**
   * Why nothing can be created now, such as `Needs a connection`: the create row
   * shows it and does nothing.
   */
  createUnavailable?: string;
  /** A line under the list, such as why every option is unavailable. */
  footnote?: ReactNode;
  /**
   * Names the button that closes the popup. It is not seen: it is there for
   * screen readers on touch screens, where there is no Escape key.
   * @default 'Close'
   */
  closeLabel?: string;
  /**
   * The side of the trigger the popup opens on, the other one if it does not fit
   * there.
   * @default 'bottom'
   */
  placement?: OverlayPlacement;
  /** `start` and `end` follow the writing direction. @default 'start' */
  align?: BasePopover.Positioner.Props['align'];
  /**
   * On a screen narrower than 40rem, the popup comes up as a sheet from the bottom edge
   * over a dimmed page.
   * @default false, or what a `SheetOnPhonesProvider` around it says
   */
  sheetOnPhones?: boolean;
  /** Gap to the trigger in px. @default 8 */
  sideOffset?: number;
  /** Where the popup is portalled to. @default document.body */
  container?: BasePopover.Portal.Props['container'];
  /** Merged with the popup's classes. */
  className?: string;
  /** The popup. */
  ref?: Ref<HTMLDivElement>;
}

// A string no option has: the value of the create row.
const createValue = '\u0000create';

const results = (count: number) => (count === 1 ? '1 result' : `${count} results`);
const creation = (text: string) => `Create “${text}”`;

/** Four rows and the field: with less room than this, the popup may change sides. */
const enoughRoom = 192;

const option = cn(
  optionRow,
  'group/option shrink-0 gap-2.5 ps-4 pe-3.5 text-body-md',
  // Blocked with a reason, it is still where the keyboard is.
  'data-unavailable:data-highlighted:bg-surface-hover',
);

const singleOption = [
  'data-selected:bg-accent-soft data-selected:text-body-md-medium data-selected:text-accent',
  // Focus stays in the search field: a picked option shows the highlight as a ring.
  'data-selected:data-highlighted:shadow-[inset_0_0_0_2px_var(--lurt-accent)]',
];

const message = 'px-4 py-2.5 text-body-md wrap-anywhere text-text-muted';

function OptionContent({
  item,
  selected,
  multiple,
  rich,
  detailId,
}: {
  item: PickerOption;
  selected: boolean;
  multiple: boolean;
  /** Some option has a `leading`, so every row keeps room for one. */
  rich: boolean;
  /** Missing on the picture of a row that leaves. */
  detailId?: string | undefined;
}) {
  const blocked = Boolean(item.unavailable) || Boolean(item.disabled);
  return (
    <>
      {multiple ? <CheckboxBox checked={selected} disabled={blocked} /> : null}
      {rich ? (
        <Leading className="size-5 in-data-disabled:opacity-50">{item.leading}</Leading>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="wrap-anywhere">{item.label}</span>
        <RowDetail
          id={detailId}
          text={item.unavailable || item.description}
          reason={Boolean(item.unavailable)}
        />
      </span>
      {item.shortcut ? (
        // A key hint keeps its own direction, and is no part of the name.
        <span aria-hidden dir="auto" className="shrink-0 text-body-xs text-text-muted">
          {item.shortcut}
        </span>
      ) : null}
      {multiple ? null : (
        <span
          aria-hidden
          className="size-4 shrink-0 motion-swap"
          data-inactive={!selected || undefined}
        >
          <Check className="size-4" />
        </span>
      )}
    </>
  );
}

/** The attributes of a row that say what state it is in. */
function stateOf(item: PickerOption, selected: boolean) {
  const blocked = Boolean(item.unavailable);
  return {
    'data-selected': selected ? '' : undefined,
    ...(blocked && { 'data-disabled': '', 'data-unavailable': '' }),
  };
}

/** One option. Its own component, for the id of its second line. */
function Row({
  item,
  selected,
  multiple,
  rich,
  pick,
}: {
  item: PickerOption;
  selected: boolean;
  multiple: boolean;
  rich: boolean;
  pick: (item: PickerOption, event: MouseEvent) => void;
}) {
  const detailId = useId();
  const blocked = Boolean(item.unavailable);
  return (
    <Autocomplete.Item
      value={item.value}
      // Disabled by Base UI, it could not take the highlight and be read out.
      disabled={blocked ? false : (item.disabled ?? false)}
      {...stateOf(item, selected)}
      {...(blocked && { 'aria-disabled': true })}
      aria-selected={selected}
      aria-describedby={item.unavailable || item.description ? detailId : undefined}
      onClick={(event) => pick(item, event.nativeEvent)}
      className={cn(option, !multiple && singleOption)}
    >
      <OptionContent
        item={item}
        selected={selected}
        multiple={multiple}
        rich={rich}
        detailId={detailId}
      />
    </Autocomplete.Item>
  );
}

function CreateContent({
  text,
  unavailable,
  detailId,
}: {
  text: string;
  unavailable: string | undefined;
  detailId?: string;
}) {
  return (
    <>
      <span aria-hidden className="grid size-4 shrink-0 place-items-center [&_svg]:size-4">
        <Plus />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="wrap-anywhere">{text}</span>
        <RowDetail id={detailId} text={unavailable} reason />
      </span>
    </>
  );
}

interface View {
  options: PickerOptions;
  query: string;
  loading: boolean;
  values: readonly string[];
}

/** The list of options and what stands in for it. Mounted with the popup. */
function Results({
  view,
  sections,
  creating,
  highlighted,
  pick,
  multiple,
  rich,
  label,
  emptyMessage,
  loadingMessage,
  createText,
  createUnavailable,
  create,
  viewport,
}: {
  view: View;
  sections: Section[];
  creating: boolean;
  highlighted: { current: string | undefined };
  pick: (item: PickerOption, event: MouseEvent) => void;
  multiple: boolean;
  rich: boolean;
  label: string;
  emptyMessage: ReactNode;
  loadingMessage: ReactNode;
  createText: string;
  createUnavailable: string | undefined;
  create: (event: MouseEvent) => void;
  viewport: { current: HTMLDivElement | null };
}) {
  const count = sections.reduce((total, section) => total + section.options.length, 0);
  const empty = count === 0 && !creating;
  const now = view.loading ? 'loading' : 'empty';
  // The message on its way out keeps saying what it said.
  const [kind, setKind] = useState(now);
  if (empty && kind !== now) setKind(now);
  const createId = useId();

  useListHeight(
    viewport,
    JSON.stringify([sections.map((s) => [s.label, s.options.map((o) => o.value)]), now, creating]),
  );

  const text = (
    <div aria-hidden className={message}>
      <Crossfade swapKey={kind}>{kind === 'loading' ? loadingMessage : emptyMessage}</Crossfade>
    </div>
  );
  const createClass = cn(option, 'text-accent forced-colors:text-[LinkText]');
  const blocked = createUnavailable ? { 'data-disabled': '', 'data-unavailable': '' } : undefined;

  return (
    <div
      ref={(element) => {
        viewport.current = element;
      }}
      data-picker-viewport=""
      // Reached with the arrows, not with Tab.
      tabIndex={-1}
      className="min-h-0 shrink scroll-pb-1 overflow-y-auto overscroll-contain outline-hidden"
    >
      <FoldRow name="message" present={empty} className={listRow} ghost={text}>
        {text}
      </FoldRow>
      <Autocomplete.List
        aria-label={label}
        aria-busy={view.loading || undefined}
        aria-multiselectable={multiple || undefined}
        className="flex flex-col"
      >
        <OptionRows
          sections={sections}
          shown={() => true}
          render={(item) => (
            <Row
              item={item}
              selected={view.values.includes(item.value)}
              multiple={multiple}
              rich={rich}
              pick={pick}
            />
          )}
          ghost={(item) => (
            <div
              className={cn(option, !multiple && singleOption)}
              data-highlighted={highlighted.current === item.value ? '' : undefined}
              data-disabled={(item as PickerOption).disabled ? '' : undefined}
              {...stateOf(item, view.values.includes(item.value))}
            >
              <OptionContent
                item={item}
                selected={view.values.includes(item.value)}
                multiple={multiple}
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
              className={createClass}
              data-highlighted={highlighted.current === createValue ? '' : undefined}
              {...blocked}
            >
              <CreateContent text={createText} unavailable={createUnavailable} />
            </div>
          }
        >
          <Autocomplete.Item
            value={createValue}
            data-create=""
            {...blocked}
            {...(createUnavailable && { 'aria-disabled': true })}
            aria-describedby={createUnavailable ? createId : undefined}
            onClick={(event) => create(event.nativeEvent)}
            className={createClass}
          >
            <CreateContent text={createText} unavailable={createUnavailable} detailId={createId} />
          </Autocomplete.Item>
        </FoldRow>
      </Autocomplete.List>
    </div>
  );
}

/**
 * A searchable list that opens from any element: a button in a table cell, an
 * icon button, or nothing at all, with `open` and `anchor`. Focus stays in the
 * search field: the arrows move the highlight, Enter picks and Escape closes.
 * It is a dialog that keeps the focus, so Tab does not leave it.
 *
 * For a field of a form use `Select` or `Combobox`.
 */
export function Picker<Multiple extends boolean | undefined = false>({
  options,
  label,
  trigger,
  nativeButton,
  anchor,
  multiple,
  value: valueProp,
  defaultValue,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  query: queryProp,
  onQueryChange,
  filter,
  loading = false,
  loadingLabel = 'Loading',
  loadingMessage = 'Searching…',
  searchPlaceholder = 'Search…',
  emptyMessage = 'No results',
  resultsMessage = results,
  onCreate,
  createLabel = creation,
  createUnavailable,
  footnote,
  closeLabel = 'Close',
  placement = 'bottom',
  align = 'start',
  sideOffset = 8,
  sheetOnPhones,
  container,
  className,
  ref,
  initialFocus,
  ...popupProps
}: PickerProps<Multiple>) {
  const several = Boolean(multiple);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const [ownQuery, setOwnQuery] = useState('');
  const query = queryProp ?? ownQuery;
  const [ownValue, setOwnValue] = useState<string | readonly string[] | null>(defaultValue ?? null);
  const value = valueProp !== undefined ? valueProp : ownValue;
  const values = Array.isArray(value)
    ? (value as readonly string[])
    : typeof value === 'string'
      ? [value]
      : [];

  const input = useRef<HTMLInputElement | null>(null);
  const viewport = useRef<HTMLDivElement | null>(null);
  const positioner = useRef<HTMLDivElement | null>(null);
  const sheet = useSheetOnPhones(sheetOnPhones);
  const aboveKeyboard = useKeyboardInset(sheet);
  const setPositioner = useCallback(
    (element: HTMLDivElement | null) => {
      positioner.current = element;
      const stop = aboveKeyboard(element);
      return () => {
        positioner.current = null;
        stop?.();
      };
    },
    [aboveKeyboard],
  );
  const { positionMethod, positionerRef } = usePositionMethod(setPositioner);
  const highlighted = useRef<string | undefined>(undefined);
  // Once its content changes, an open popup stays on its side.
  const [held, setHeld] = useState<OverlayPlacement>();

  const changeOpen = (
    next: boolean,
    details: Parameters<NonNullable<typeof onOpenChange>>[1],
  ) => {
    if (next === open) return;
    onOpenChange?.(next, details);
    if (!details.isCanceled) setOwnOpen(next);
  };

  const changeQuery = (next: string) => {
    if (next === query) return;
    const element = positioner.current;
    if (element && !held) {
      const room = parseFloat(element.style.getPropertyValue('--available-height'));
      if (room >= enoughRoom) setHeld(element.dataset.side as OverlayPlacement);
    }
    setOwnQuery(next);
    onQueryChange?.(next);
  };

  // A closing popup keeps what it showed: the rows do not fold inside the fade.
  const now: View = { options, query: query.trim(), loading, values };
  const [kept, setKept] = useState(now);
  const changed =
    kept.options !== now.options ||
    kept.query !== now.query ||
    kept.loading !== now.loading ||
    kept.values.join('\n') !== now.values.join('\n');
  if (open && changed) setKept(now);
  const view = open ? now : kept;

  const { contains } = Autocomplete.useFilter();
  const matches = (item: SelectOption) => {
    const entry = item as PickerOption;
    if (view.query === '' || filter === null) return true;
    if (filter) return filter(entry, view.query);
    return [entry.label, ...(entry.keywords ?? [])].some((text) => contains(text, view.query));
  };
  const all = toSections(view.options);
  const rich = all.some((section) => section.options.some((item) => Boolean(item.leading)));
  const found = all
    .map((section) => ({ ...section, options: section.options.filter(matches) }))
    .filter((section) => section.options.length > 0);

  // With nothing new to show yet, the last results stay while it loads.
  const last = useRef<Section[]>([]);
  const sections = view.loading && found.length === 0 ? last.current : found;
  useLayoutEffect(() => {
    last.current = open ? sections : [];
  });

  const count = sections.reduce((total, section) => total + section.options.length, 0);
  const creating = onCreate !== undefined && view.query !== '' && !view.loading && count === 0;

  const walked = sections.flatMap((section) => section.options.map((item) => item.value));
  if (creating) walked.push(createValue);
  const signature = JSON.stringify(walked);
  // The same list between renders: Base UI takes another one for new results.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const items = useMemo(() => walked, [signature]);

  const closeAfter = (event: MouseEvent) => {
    changeOpen(false, createChangeEventDetails('item-press', event));
  };

  const pick = (item: PickerOption, event: MouseEvent) => {
    if (item.unavailable) return;
    const next = several
      ? values.includes(item.value)
        ? values.filter((other) => other !== item.value)
        : [...values, item.value]
      : item.value;
    const details = createChangeEventDetails('item-press', event);
    onValueChange?.(next as Picked<Multiple>, details);
    if (details.isCanceled) return;
    setOwnValue(next);
    if (!several) closeAfter(event);
  };

  const create = (event: MouseEvent) => {
    if (createUnavailable) return;
    onCreate?.(query.trim());
    changeQuery('');
    if (!several) closeAfter(event);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const base = event as KeyboardEvent<HTMLInputElement> & { preventBaseUIHandler: () => void };
    if (event.nativeEvent.isComposing) return;
    // Base UI takes Home and End for the list, which is right for the keys alone:
    // with Shift they select the text.
    if (event.shiftKey && (event.key === 'Home' || event.key === 'End')) {
      base.preventBaseUIHandler();
    } else if (event.key === ' ') {
      // Base UI would pick the highlighted option from an empty field.
      base.preventBaseUIHandler();
    } else if (event.key === 'Enter' && event.repeat) {
      // Held on the button that opened the popup, it picks nothing.
      base.preventBaseUIHandler();
      event.preventDefault();
    }
  };

  return (
    <BasePopover.Root
      open={open}
      // Focus stays inside until Escape, a pick or a press elsewhere. Base UI
      // keeps it there only while the popup holds a `Popover.Close`.
      modal="trap-focus"
      onOpenChange={changeOpen}
      onOpenChangeComplete={(next) => {
        if (next) return;
        changeQuery('');
        setHeld(undefined);
      }}
    >
      {trigger ? (
        <BasePopover.Trigger
          render={trigger}
          {...(nativeButton !== undefined && { nativeButton })}
        />
      ) : null}
      <BasePopover.Portal container={container}>
        {sheet ? <BasePopover.Backdrop className={sheetBackdrop} /> : null}
        <BasePopover.Positioner
          ref={positionerRef}
          positionMethod={positionMethod}
          // Its trigger scrolled out of sight: what is left of it stays out of the way.
          className={cn(
            'z-modal data-anchor-hidden:pointer-events-none',
            sheet && 'sheet-positioner',
          )}
          anchor={anchor}
          side={held ?? placement}
          align={align}
          sideOffset={sideOffset}
          collisionAvoidance={held ? { side: 'none', align: 'shift' } : undefined}
          collisionPadding={8}
        >
          <BasePopover.Popup
            aria-label={label}
            {...popupProps}
            ref={ref}
            data-picker=""
            initialFocus={initialFocus ?? input}
            className={cn(
              'flex max-h-[min(var(--available-height),25rem)] w-62 max-w-(--available-width) flex-col gap-1',
              'rounded-xl bg-surface-raised p-surface pb-[calc(var(--lurt-gap,--spacing(2))-var(--lurt-spacing,0.25rem))] text-text shadow-soft-5 outline-hidden motion-pop',
              'in-data-anchor-hidden:opacity-0',
              'forced-colors:outline-1 forced-colors:outline-[CanvasText] forced-colors:outline-solid',
              sheet && 'sheet-popup',
              className,
            )}
          >
            <Autocomplete.Root
              inline
              open
              mode="none"
              items={items}
              filter={null}
              value={query}
              onValueChange={(next, details) => {
                if (details.reason === 'input-change') changeQuery(next);
              }}
              // The first row is active at once, so Enter always picks something.
              autoHighlight="always"
              keepHighlight
              onItemHighlighted={(item) => {
                highlighted.current = item as string | undefined;
              }}
            >
              <div
                data-picker-search=""
                className={cn(
                  'relative flex h-10 shrink-0 items-center gap-2 rounded-control bg-surface-inset ps-4 pe-3.5',
                  // No border to measure the loading line from.
                  '[--field-loading-edge:0px]',
                  'forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-solid',
                  'forced-colors:outline-[CanvasText] forced-colors:focus-within:outline-[Highlight]',
                )}
              >
                <Search aria-hidden className="size-4 shrink-0 text-text-muted" />
                <Autocomplete.Input
                  ref={input}
                  aria-label={label}
                  aria-busy={loading || undefined}
                  placeholder={searchPlaceholder}
                  onKeyDown={handleKeyDown}
                  className="min-w-0 flex-1 bg-transparent text-body-md text-text outline-none placeholder:text-text-muted"
                />
                <LoadingLine loading={loading} label={loadingLabel} />
              </div>
              <Results
                view={view}
                sections={sections}
                creating={creating}
                highlighted={highlighted}
                pick={pick}
                multiple={several}
                rich={rich}
                label={label}
                emptyMessage={emptyMessage}
                loadingMessage={loadingMessage}
                createText={createLabel(view.query)}
                createUnavailable={createUnavailable}
                create={create}
                viewport={viewport}
              />
            </Autocomplete.Root>
            <span role="status" aria-live="polite" className="sr-only">
              {open && !view.loading
                ? count === 0
                  ? emptyMessage
                  : view.query
                    ? resultsMessage(count)
                    : ''
                : ''}
            </span>
            <Presence present={Boolean(footnote)}>
              <div className="shrink-0 motion-fold">
                <div>
                  <p
                    data-picker-footnote=""
                    className="px-4 pt-1 pb-2 text-body-xs wrap-anywhere text-text-muted"
                  >
                    {footnote}
                  </p>
                </div>
              </div>
            </Presence>
            {/* Out of the Tab order: focus would be on something that is not seen. */}
            <BasePopover.Close className="sr-only" tabIndex={-1}>
              {closeLabel}
            </BasePopover.Close>
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
