'use client';

import { Select as BaseSelect } from '@base-ui/react/select';
import { Check, ChevronDown, Search } from 'lucide-react';
import {
  Fragment,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { hasFocus } from '../../../lib/has-focus';
import { usePositionMethod } from '../../overlays/position-method';
import {
  sheetBackdrop,
  useKeyboardInset,
  useSheetOnPhones,
} from '../../overlays/sheet/sheet-on-phones';
import { CheckboxBox } from '../checkbox/checkbox-box';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import { InField } from '../field/in-field';
import { fieldMenu, listRow, optionRow } from '../field/field-menu';
import { fieldIcons, fieldLabel, fieldSizes, type FieldSize } from '../field/field-styles';
import { LoadingLine, useFieldLoading } from '../field/loading-line';
import { FoldRow } from './fold-row';
import { Leading } from './leading';
import { OptionRows } from './option-rows';
import { toSections, type SelectOption, type SelectOptions } from './options';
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
  /** Where the menu is portalled to. @default document.body */
  container?: BaseSelect.Portal.Props['container'];
  /**
   * On a screen narrower than 40rem, the options come up as a sheet from the
   * bottom edge over a dimmed page.
   * @default false, or what a `SheetOnPhonesProvider` around it says
   */
  sheetOnPhones?: boolean;
  /** The trigger button. */
  ref?: Ref<HTMLButtonElement>;
}

const countResults = (count: number) => (count === 1 ? '1 result' : `${count} results`);

// A selected option keeps its fill when highlighted, so the keyboard position
// shows as a ring there.
const option = [...optionRow, 'shrink-0 ps-4 pe-3.5'];

const singleOption = [
  'gap-2 text-body-md',
  'data-selected:bg-accent-soft data-selected:text-body-md-medium data-selected:text-accent',
  'data-selected:focus-visible:shadow-[inset_0_0_0_2px_var(--lurt-accent)]',
  // While searching, focus stays in the search field.
  'in-data-searchable:data-selected:data-highlighted:shadow-[inset_0_0_0_2px_var(--lurt-accent)]',
];

const multipleOption = 'gap-2.5 text-label-md';

const message = 'px-4 py-2.5 text-body-md wrap-anywhere text-text-muted';

/** The slot of an option's `leading`, as wide in every row so that the labels line up. */
const optionLeading = 'size-5 in-data-disabled:opacity-50';

/** The same before the picked value, within its line of text. */
const valueLeading = [
  'me-1.5 inline-grid align-top',
  'group-data-disabled/trigger:opacity-50 group-disabled/trigger:opacity-50',
];

function OptionContent({
  item,
  selected,
  multiple,
  rich,
}: {
  item: SelectOption;
  selected: boolean;
  multiple: boolean;
  /** Some option has a `leading`, so every row keeps room for one. */
  rich: boolean;
}) {
  const leading = rich ? <Leading className={optionLeading}>{item.leading}</Leading> : null;
  if (multiple) {
    return (
      <>
        <CheckboxBox checked={selected} disabled={item.disabled ?? false} />
        {leading}
        <span className="min-w-0 flex-1 wrap-anywhere">{item.label}</span>
      </>
    );
  }
  return (
    <>
      {leading}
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
      if (!element || !hasFocus(element)) return;
      const menu = element.closest<HTMLElement>('[data-select-menu]');
      queueMicrotask(() => menu?.focus({ preventScroll: true }));
    };
  }, []);
  return ref;
}

function Option({
  item,
  multiple,
  rich,
}: {
  item: SelectOption;
  multiple: boolean;
  rich: boolean;
}) {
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
          <OptionContent item={item} selected={state.selected} multiple={multiple} rich={rich} />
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
  rich,
}: {
  item: SelectOption;
  selected: boolean;
  highlighted: boolean;
  multiple: boolean;
  rich: boolean;
}) {
  return (
    <div
      className={cn(option, multiple ? multipleOption : singleOption)}
      data-selected={selected ? '' : undefined}
      data-highlighted={highlighted ? '' : undefined}
      data-disabled={item.disabled ? '' : undefined}
    >
      <OptionContent item={item} selected={selected} multiple={multiple} rich={rich} />
    </div>
  );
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
  container,
  sheetOnPhones,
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
  const sheet = useSheetOnPhones(sheetOnPhones);
  const { positionMethod, positionerRef } = usePositionMethod(useKeyboardInset(sheet));
  const sections = toSections(options);
  const flat = sections.flatMap((section) => section.options);
  const isMultiple = Boolean(multiple);
  const rich = flat.some((item) => Boolean(item.leading));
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
    const picked = toValues(current).map((entry) => ({
      value: entry,
      item: flat.find((item) => item.value === entry),
    }));
    const text = picked.map(({ value, item }) => item?.label ?? value).join(', ');
    // One line of text, with what leads each option before its label.
    const content =
      rich && picked.length
        ? picked.map(({ value, item }, index) => (
            <Fragment key={value}>
              {index > 0 ? ', ' : null}
              {item?.leading ? (
                <Leading className={cn(valueLeading, size === 'lg' ? 'h-6' : 'h-5')}>
                  {item.leading}
                </Leading>
              ) : null}
              {item?.label ?? value}
            </Fragment>
          ))
        : text;
    if (look) return look.value(text || String(placeholder), content || placeholder);
    return (
      <ValueText
        // Two options of one label can differ in what leads them.
        id={rich ? `${picked.map(({ value }) => value).join()}|${text}` : text}
        // As high as an avatar, also without one, so the placeholder does not move.
        className={rich ? (size === 'lg' ? 'leading-6' : 'leading-5') : undefined}
      >
        {content || placeholder}
      </ValueText>
    );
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
                'field-border group/trigger relative flex w-full cursor-pointer select-none items-center rounded-control',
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
      <BaseSelect.Portal container={container}>
        {sheet ? <BaseSelect.Backdrop className={sheetBackdrop} /> : null}
        <BaseSelect.Positioner
          ref={positionerRef}
          positionMethod={positionMethod}
          // Its field scrolled out of sight: what is left of it stays out of the way.
          className={cn(
            'z-modal data-anchor-hidden:pointer-events-none',
            sheet && 'sheet-positioner',
          )}
          sideOffset={8}
          align="center"
          alignItemWithTrigger={false}
        >
          <BaseSelect.Popup
            data-select-menu=""
            className={cn(
              fieldMenu,
              'gap-1 shadow-elevation-4',
              sheet && 'sheet-popup',
              popupClassName,
            )}
          >
            {searchable ? (
              <div
                className={cn(
                  'relative flex h-10 shrink-0 items-center gap-2 rounded-control bg-surface-inset ps-4 pe-3.5',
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
              <FoldRow name="empty" present={count === 0} className={listRow} ghost={emptyText}>
                {emptyText}
              </FoldRow>
              <BaseSelect.List
                {...listName}
                {...(!searchable && count === 0 && { 'aria-describedby': emptyId })}
                data-searchable={searchable ? '' : undefined}
                className="flex min-h-0 flex-col overflow-y-auto"
              >
                <OptionRows
                  sections={sections}
                  shown={matches}
                  render={(item) => <Option item={item} multiple={isMultiple} rich={rich} />}
                  ghost={(item) => (
                    <OptionGhost
                      item={item}
                      selected={selected.includes(item.value)}
                      highlighted={highlighted.current === item.value}
                      multiple={isMultiple}
                      rich={rich}
                    />
                  )}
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
