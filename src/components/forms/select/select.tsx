'use client';

import { Select as BaseSelect } from '@base-ui/react/select';
import { Check, ChevronDown, Search } from 'lucide-react';
import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';

import { cn } from '../../../lib/cn';
import { CheckboxBox } from '../checkbox/checkbox-box';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { InField } from '../field/in-field';
import { fieldIcons, fieldLabel, fieldSizes, type FieldSize } from '../field/field-styles';
import { LoadingLine, useFieldLoading } from '../field/loading-line';
import { FoldRow } from './fold-row';
import { toSections, type Section, type SelectOption, type SelectOptions } from './options';
import { keepLeaving, toRows, toRuns, type Row } from './rows';
import { SelectLookContext } from './select-look';
import { useFormReset } from './use-form-reset';
import { ValueText } from './value-text';

type RootProps<Multiple extends boolean | undefined> = BaseSelect.Root.Props<string, Multiple>;

/** What the trigger button takes besides the props of the select itself. */
type TriggerProps = Omit<
  ComponentProps<'button'>,
  keyof RootProps<false> | 'children' | 'className' | 'onChange' | 'ref' | 'type'
>;

export interface SelectProps<Multiple extends boolean | undefined = false>
  extends Omit<RootProps<Multiple>, 'children' | 'items'>, TriggerProps, FieldProps {
  /** Options, or groups of options with a heading. */
  options: SelectOptions;
  /** Shown while nothing is picked. @default 'Choose an option' */
  placeholder?: ReactNode;
  /** @default 'sm' */
  size?: FieldSize;
  /** Puts a search field above the options. @default false */
  searchable?: boolean;
  /** Placeholder and accessible name of the search field. @default 'Search…' */
  searchPlaceholder?: string;
  /** Shown when there is no option to show, or the search matches none. @default 'No results' */
  emptyMessage?: ReactNode;
  /**
   * Tells screen readers how many options a search left.
   * @default (count) => `${count} results`, or '1 result'
   */
  resultsMessage?: (count: number) => string;
  /** Goes on the outermost element. The other attributes go on the trigger. */
  className?: string;
  /** Goes on the menu. */
  popupClassName?: string;
  /** The trigger button. */
  ref?: Ref<HTMLButtonElement>;
}

const countResults = (count: number) => (count === 1 ? '1 result' : `${count} results`);

// A selected option keeps its fill when highlighted, so the keyboard position
// shows as a ring there.
const option = [
  // 20px is the pill of one line; a longer label wraps instead of being cut.
  'flex min-h-10 shrink-0 cursor-pointer select-none items-center rounded-[20px] py-2 ps-4 pe-3.5',
  'text-text outline-none motion-state',
  'data-highlighted:bg-surface-hover',
  'data-disabled:cursor-not-allowed data-disabled:bg-transparent data-disabled:text-disabled-text',
  // Forced colours drop the fills that show the keyboard position.
  'forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2',
  'forced-colors:data-highlighted:outline-solid forced-colors:data-highlighted:outline-[Highlight]',
  'forced-colors:data-disabled:text-[GrayText]',
];

const singleOption = [
  'gap-2 text-body-md',
  'data-selected:bg-accent-soft data-selected:text-body-md-medium data-selected:text-accent',
  'data-selected:focus-visible:shadow-[inset_0_0_0_2px_var(--lurt-accent)]',
  // While searching, focus stays in the search field.
  'in-data-searchable:data-selected:data-highlighted:shadow-[inset_0_0_0_2px_var(--lurt-accent)]',
];

const multipleOption = 'gap-2.5 text-label-md';

const groupLabel =
  'flex min-h-8 items-start px-4 pt-3 pb-1.5 text-overline-sm wrap-anywhere uppercase text-text-muted';

const message = 'px-4 py-2.5 text-body-md wrap-anywhere text-text-muted';

/** A row of the list carries the 4px gap after it, so that it folds with it. */
const row = 'flex flex-col pb-1';

function OptionContent({
  item,
  selected,
  multiple,
}: {
  item: SelectOption;
  selected: boolean;
  multiple: boolean;
}) {
  if (multiple) {
    return (
      <>
        <CheckboxBox checked={selected} disabled={item.disabled ?? false} />
        <span className="min-w-0 flex-1 wrap-anywhere">{item.label}</span>
      </>
    );
  }
  return (
    <>
      {/* The picked option turns medium by degrees. */}
      <span className="min-w-0 flex-1 wrap-anywhere motion-weight">{item.label}</span>
      <span
        aria-hidden
        className="size-4 shrink-0 motion-swap"
        data-inactive={!selected || undefined}
      >
        <Check className="size-4" />
      </span>
    </>
  );
}

/**
 * Firefox and WebKit leave focus on <body> when the focused option is removed,
 * and the keys stop working: hand it to the menu.
 */
function useKeepFocusInMenu() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    return () => {
      if (!element || element !== element.ownerDocument.activeElement) return;
      const menu = element.closest<HTMLElement>('[data-select-menu]');
      queueMicrotask(() => menu?.focus({ preventScroll: true }));
    };
  }, []);
  return ref;
}

function Option({ item, multiple }: { item: SelectOption; multiple: boolean }) {
  const ref = useKeepFocusInMenu();
  return (
    <BaseSelect.Item
      ref={ref}
      value={item.value}
      label={item.label}
      disabled={item.disabled ?? false}
      className={cn(option, multiple ? multipleOption : singleOption)}
      render={(props, state) => (
        <div {...props}>
          <OptionContent item={item} selected={state.selected} multiple={multiple} />
        </div>
      )}
    />
  );
}

/** What an option looks like while it leaves. */
function OptionGhost({
  item,
  selected,
  highlighted,
  multiple,
}: {
  item: SelectOption;
  selected: boolean;
  highlighted: boolean;
  multiple: boolean;
}) {
  return (
    <div
      className={cn(option, multiple ? multipleOption : singleOption)}
      data-selected={selected ? '' : undefined}
      data-highlighted={highlighted ? '' : undefined}
      data-disabled={item.disabled ? '' : undefined}
    >
      <OptionContent item={item} selected={selected} multiple={multiple} />
    </div>
  );
}

/**
 * The rows of the list. Base UI would drop a filtered or removed option at once,
 * so the filtering happens here and each row folds away.
 */
function Rows({
  sections,
  multiple,
  matches,
  selected,
  highlighted,
}: {
  sections: Section[];
  multiple: boolean;
  matches: (item: SelectOption) => boolean;
  selected: readonly string[];
  highlighted: RefObject<string | undefined>;
}) {
  const next = toRows(sections);
  const [kept, setKept] = useState(next);
  const rows = keepLeaving(kept, next);
  const signature = (list: Row[]) => list.map((entry) => `${entry.key} ${entry.gone}`).join('\n');
  if (signature(rows) !== signature(kept)) setKept(rows);
  // The rows the list opens with are just there; any added later unfolds.
  const [opened, setOpened] = useState(false);
  useEffect(() => setOpened(true), []);
  const forget = useCallback(
    (key: string) => setKept((list) => list.filter((entry) => entry.key !== key)),
    [],
  );

  const shown = (entry: Row) => !entry.gone && entry.option !== undefined && matches(entry.option);

  // The options without a group are not wrapped: they are told apart by their
  // own keys, so none mounts again when a group beside them comes or goes.
  return toRuns(rows).flatMap((run) => {
    const { section, group } = run[0]!;
    const present = run.some(shown);
    const content = run.map((entry) => {
      const item = entry.option;
      const fold = {
        name: entry.key,
        appear: opened,
        onExit: entry.gone ? () => forget(entry.key) : undefined,
        className: row,
      };
      if (item === undefined) {
        const heading = (
          <div aria-hidden className={groupLabel}>
            {group}
          </div>
        );
        return (
          <FoldRow key={entry.key} {...fold} present={present} ghost={heading}>
            {heading}
          </FoldRow>
        );
      }
      return (
        <FoldRow
          key={entry.key}
          {...fold}
          present={shown(entry)}
          ghost={
            <OptionGhost
              item={item}
              selected={selected.includes(item.value)}
              highlighted={highlighted.current === item.value}
              multiple={multiple}
            />
          }
        >
          <Option item={item} multiple={multiple} />
        </FoldRow>
      );
    });

    if (group === undefined) return content;
    // Not Select.Group: that hides itself as soon as its last option is filtered out.
    return (
      <div
        key={section}
        role={present ? 'group' : undefined}
        aria-label={present ? group : undefined}
        className="flex shrink-0 flex-col"
      >
        {content}
      </div>
    );
  });
}

/** The value of a select, single or multiple, as a list. */
const toValues = (value: unknown) =>
  (Array.isArray(value) ? value : value == null ? [] : [value]) as string[];

/**
 * A field that picks one value, or several with `multiple`, from a menu. Name it
 * with `label`, `aria-label` or `aria-labelledby`.
 */
export function Select<Multiple extends boolean | undefined = false>({
  // The field and the menu.
  options,
  label,
  helper,
  error,
  placeholder = 'Choose an option',
  size = 'sm',
  searchable = false,
  searchPlaceholder = 'Search…',
  emptyMessage = 'No results',
  resultsMessage = countResults,
  loading: loadingProp,
  loadingLabel,
  className,
  popupClassName,
  ref,
  // Base UI's Select.Root.
  actionsRef,
  autoComplete,
  defaultOpen,
  defaultValue,
  disabled,
  form,
  highlightItemOnHover,
  id,
  inputRef,
  isItemEqualToValue,
  itemToStringLabel,
  itemToStringValue,
  modal,
  multiple,
  name,
  onItemHighlighted,
  onOpenChange,
  onOpenChangeComplete,
  onValueChange,
  open,
  readOnly,
  required,
  value: valueProp,
  // The trigger.
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...triggerProps
}: SelectProps<Multiple>) {
  const look = useContext(SelectLookContext);
  const busy = useFieldLoading(loadingProp, loadingLabel);
  const [query, setQuery] = useState('');
  const sections = toSections(options);
  const flat = sections.flatMap((section) => section.options);
  const isMultiple = Boolean(multiple);
  const labelId = useId();
  const emptyId = useId();

  // Held here and handed to Base UI, so that a form reset can bring the default back.
  const initial = () => (defaultValue ?? (isMultiple ? [] : null)) as RootProps<Multiple>['value'];
  const [ownValue, setOwnValue] = useState(initial);
  const value = valueProp !== undefined ? valueProp : ownValue;
  const selected = toValues(value);
  const setInput = useFormReset(inputRef, () => setOwnValue(initial()));
  // For the picture of an option that leaves while highlighted.
  const highlighted = useRef<string | undefined>(undefined);

  const { contains } = BaseSelect.useFilter();
  const search = searchable ? query.trim() : '';
  const matches = (item: SelectOption) => search === '' || contains(item.label, search);
  const count = flat.filter(matches).length;

  const renderValue = (current: unknown) => {
    const text = toValues(current)
      .map((entry) => flat.find((item) => item.value === entry)?.label ?? entry)
      .join(', ');
    if (look) return look.value(text || String(placeholder));
    return <ValueText id={text}>{text || placeholder}</ValueText>;
  };

  // The list is named like the trigger: in a Field, by the field's label.
  const fieldLabelId = useContext(InField)?.labelId;
  const listName = label
    ? { 'aria-labelledby': ariaLabelledBy ?? labelId }
    : {
        ...(ariaLabel ? { 'aria-label': ariaLabel } : { 'aria-labelledby': fieldLabelId }),
        ...(ariaLabelledBy && { 'aria-labelledby': ariaLabelledBy }),
      };

  const emptyText = (
    <div id={emptyId} aria-hidden={searchable || undefined} className={message}>
      {emptyMessage}
    </div>
  );

  const select = (
    <BaseSelect.Root<string, Multiple>
      actionsRef={actionsRef}
      autoComplete={autoComplete}
      defaultOpen={defaultOpen}
      disabled={disabled}
      form={form}
      highlightItemOnHover={highlightItemOnHover}
      id={id}
      inputRef={setInput}
      isItemEqualToValue={isItemEqualToValue}
      itemToStringLabel={itemToStringLabel}
      itemToStringValue={itemToStringValue}
      items={flat}
      modal={modal}
      multiple={multiple}
      name={name}
      onItemHighlighted={(item, details) => {
        highlighted.current = item;
        onItemHighlighted?.(item, details);
      }}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={onOpenChangeComplete}
      onValueChange={(next, details) => {
        onValueChange?.(next, details);
        if (!details.isCanceled) setOwnValue(next as RootProps<Multiple>['value']);
      }}
      open={open}
      readOnly={readOnly}
      required={required}
      value={value}
    >
      {label ? (
        <BaseSelect.Label data-field-label="" className={cn(fieldLabel, 'max-w-full')}>
          <span id={labelId}>{label}</span>
        </BaseSelect.Label>
      ) : null}
      <BaseSelect.Trigger
        {...triggerProps}
        ref={ref}
        data-field-control=""
        aria-busy={busy.loading || triggerProps['aria-busy']}
        // Spread only when given: an explicit undefined would unhook Select.Label.
        {...(ariaLabel && { 'aria-label': ariaLabel })}
        {...(ariaLabelledBy && { 'aria-labelledby': ariaLabelledBy })}
        className={
          look
            ? look.trigger
            : cn(
                'field-border group/trigger relative flex w-full cursor-pointer select-none items-center rounded-full',
                'text-start text-text motion-state',
                'data-placeholder:not-data-disabled:not-disabled:text-text-muted',
                // Also `disabled:`, for a disabled <fieldset> around the field.
                'data-disabled:cursor-not-allowed data-disabled:text-disabled-text',
                'disabled:cursor-not-allowed disabled:text-disabled-text',
                fieldSizes[size],
              )
        }
      >
        <BaseSelect.Value className="min-w-0 flex-1">{renderValue}</BaseSelect.Value>
        <BaseSelect.Icon
          className={
            look
              ? look.icon
              : cn(
                  'grid shrink-0 place-items-center text-text-muted motion-state data-popup-open:rotate-180',
                  'group-data-disabled/trigger:text-disabled-text group-disabled/trigger:text-disabled-text',
                  fieldIcons[size],
                )
          }
        >
          <ChevronDown />
        </BaseSelect.Icon>
        {look ? null : <LoadingLine loading={busy.loading} label={busy.loadingLabel} />}
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          // Its field scrolled out of sight: what is left of it stays out of the way.
          className="z-modal data-anchor-hidden:pointer-events-none"
          sideOffset={8}
          align="center"
          alignItemWithTrigger={false}
        >
          <BaseSelect.Popup
            data-select-menu=""
            className={cn(
              'flex max-h-[min(var(--available-height),25rem)] max-w-(--available-width) flex-col gap-1',
              // As wide as the field, and grown from the middle of its edge. A
              // very narrow field gets a 10rem menu, centred on it.
              'w-(--anchor-width) min-w-40',
              'data-[side=bottom]:origin-top data-[side=top]:origin-bottom',
              // The rows carry the gap below them, hence the smaller bottom padding.
              'rounded-[28px] bg-surface-raised p-2 pb-1 shadow-elevation-4 outline-hidden motion-pop in-data-anchor-hidden:opacity-0',
              popupClassName,
            )}
          >
            {searchable ? (
              <div
                className={cn(
                  'relative flex h-10 shrink-0 items-center gap-2 rounded-full bg-surface-inset ps-4 pe-3.5',
                  // No border to measure the loading line from.
                  '[--field-loading-edge:0px]',
                  'forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-solid',
                  'forced-colors:outline-[CanvasText] forced-colors:focus-within:outline-[Highlight]',
                )}
              >
                <Search aria-hidden className="size-4 shrink-0 text-text-muted" />
                <BaseSelect.Input
                  aria-label={searchPlaceholder}
                  placeholder={searchPlaceholder}
                  aria-busy={busy.loading || undefined}
                  className="min-w-0 flex-1 bg-transparent text-body-md text-text outline-none placeholder:text-text-muted"
                />
                {/* The trigger has said it. */}
                <LoadingLine loading={busy.loading} label="" />
              </div>
            ) : null}
            {searchable ? (
              // What screen readers hear; the message they see folds with the rows.
              <>
                <BaseSelect.Empty className="sr-only">{emptyMessage}</BaseSelect.Empty>
                <span role="status" className="sr-only">
                  {search !== '' && count > 0 ? resultsMessage(count) : ''}
                </span>
              </>
            ) : null}
            <div className="flex min-h-0 flex-col">
              <FoldRow name="empty" present={count === 0} className={row} ghost={emptyText}>
                {emptyText}
              </FoldRow>
              <BaseSelect.List
                {...listName}
                {...(!searchable && count === 0 && { 'aria-describedby': emptyId })}
                data-searchable={searchable ? '' : undefined}
                className="flex min-h-0 flex-col overflow-y-auto"
              >
                <Rows
                  sections={sections}
                  multiple={isMultiple}
                  matches={matches}
                  selected={selected}
                  highlighted={highlighted}
                />
              </BaseSelect.List>
            </div>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );

  const filtered = searchable ? (
    <BaseSelect.FilterProvider filter={null} autoHighlight value={query} onValueChange={setQuery}>
      {select}
    </BaseSelect.FilterProvider>
  ) : (
    select
  );

  if (look) return filtered;
  return (
    <FieldFrame className={className} helper={helper} error={error} disabled={disabled}>
      {filtered}
    </FieldFrame>
  );
}

export type { SelectOption, SelectOptionGroup, SelectOptions } from './options';
