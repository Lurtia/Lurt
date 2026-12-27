'use client';

import { Select as BaseSelect } from '@base-ui/react/select';
import { Check, ChevronDown, Search } from 'lucide-react';
import {
  Fragment,
  useCallback,
  useEffect,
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
import { fieldIcons, fieldLabel, fieldSizes, type FieldSize } from '../field/field-styles';
import { FoldRow } from './fold-row';
import { toSections, type Section, type SelectOption, type SelectOptions } from './options';
import { keepLeaving, toRows, toRuns, type Row } from './rows';
import { ValueText } from './value-text';

type RootProps<Multiple extends boolean | undefined> = BaseSelect.Root.Props<string, Multiple>;

export interface SelectProps<Multiple extends boolean | undefined = false>
  extends Omit<RootProps<Multiple>, 'children' | 'items'>, FieldProps {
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
  /** Goes on the outermost element. */
  className?: string;
  popupClassName?: string;
  /** The trigger button. */
  ref?: Ref<HTMLButtonElement>;
  'aria-label'?: ComponentProps<'button'>['aria-label'];
  'aria-labelledby'?: ComponentProps<'button'>['aria-labelledby'];
}

// A selected option keeps its fill when highlighted, so the keyboard position
// shows as a ring there.
const option = [
  'flex h-10 shrink-0 cursor-pointer select-none items-center rounded-full pr-3.5 pl-4',
  'text-text outline-hidden motion-state',
  'data-highlighted:bg-surface-hover',
  'data-disabled:cursor-not-allowed data-disabled:bg-transparent data-disabled:text-disabled-text',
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
  'flex h-8 items-start px-4 pt-3 pb-1.5 text-overline-sm uppercase text-text-muted';

const message = 'px-4 py-2.5 text-body-md text-text-muted';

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
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
      </>
    );
  }
  return (
    <>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      <span aria-hidden className="size-4 shrink-0 motion-swap" data-inactive={!selected || undefined}>
        <Check className="size-4" />
      </span>
    </>
  );
}

function Option({ item, multiple }: { item: SelectOption; multiple: boolean }) {
  return (
    <BaseSelect.Item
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
  const seen = new Map<string, number>();

  return toRuns(rows).map((run) => {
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

    const repeat = seen.get(section) ?? 0;
    seen.set(section, repeat + 1);
    const key = `${section} ${repeat}`;
    if (group === undefined) return <Fragment key={key}>{content}</Fragment>;
    // Not Select.Group: that hides itself as soon as its last option is filtered out.
    return (
      <div
        key={key}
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
  options,
  label,
  helper,
  error,
  placeholder = 'Choose an option',
  size = 'sm',
  searchable = false,
  searchPlaceholder = 'Search…',
  emptyMessage = 'No results',
  className,
  popupClassName,
  ref,
  multiple,
  disabled,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: SelectProps<Multiple>) {
  const [query, setQuery] = useState('');
  const sections = toSections(options);
  const flat = sections.flatMap((section) => section.options);
  const isMultiple = Boolean(multiple);

  // A copy of the value, for the pictures of options that are leaving.
  const [picked, setPicked] = useState<unknown>(props.defaultValue);
  const selected = toValues(props.value !== undefined ? props.value : picked);
  // For the picture of an option that leaves while highlighted.
  const highlighted = useRef<string | undefined>(undefined);

  const { contains } = BaseSelect.useFilter();
  const search = searchable ? query.trim() : '';
  const matches = (item: SelectOption) => search === '' || contains(item.label, search);
  const nothing = !flat.some(matches);

  const renderValue = (current: unknown) => {
    const text = toValues(current)
      .map((entry) => flat.find((item) => item.value === entry)?.label ?? entry)
      .join(', ');
    return <ValueText id={text}>{text || placeholder}</ValueText>;
  };

  const emptyText = (
    <div aria-hidden={searchable || undefined} className={message}>
      {emptyMessage}
    </div>
  );

  const select = (
    <BaseSelect.Root<string, Multiple>
      {...props}
      items={flat}
      multiple={multiple}
      disabled={disabled}
      onItemHighlighted={(item, details) => {
        highlighted.current = item;
        props.onItemHighlighted?.(item, details);
      }}
      onValueChange={(value, details) => {
        props.onValueChange?.(value, details);
        if (!details.isCanceled) setPicked(value);
      }}
    >
      {label ? (
        <BaseSelect.Label className={fieldLabel}>{label}</BaseSelect.Label>
      ) : null}
      <BaseSelect.Trigger
        ref={ref}
        data-field-control=""
        // Spread only when given: an explicit undefined would unhook Select.Label.
        {...(ariaLabel && { 'aria-label': ariaLabel })}
        {...(ariaLabelledBy && { 'aria-labelledby': ariaLabelledBy })}
        className={cn(
          'field-border group/trigger flex w-full cursor-pointer select-none items-center rounded-full',
          'text-left text-text motion-state',
          'data-placeholder:not-data-disabled:text-text-muted',
          'data-disabled:cursor-not-allowed data-disabled:text-disabled-text',
          fieldSizes[size],
        )}
      >
        <BaseSelect.Value className="min-w-0 flex-1">{renderValue}</BaseSelect.Value>
        <BaseSelect.Icon
          className={cn(
            'grid shrink-0 place-items-center text-text-muted motion-state data-popup-open:rotate-180',
            'group-data-disabled/trigger:text-disabled-text',
            fieldIcons[size],
          )}
        >
          <ChevronDown />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          className="z-modal outline-hidden"
          sideOffset={8}
          align="center"
          alignItemWithTrigger={false}
        >
          <BaseSelect.Popup
            className={cn(
              'flex max-h-[min(var(--available-height),25rem)] max-w-(--available-width) flex-col gap-1',
              // As wide as the field, and grown from the middle of its edge. A
              // very narrow field gets a 10rem menu, centred on it.
              'w-(--anchor-width) min-w-40',
              'data-[side=bottom]:origin-top data-[side=top]:origin-bottom',
              // The rows carry the gap below them, hence the smaller bottom padding.
              'rounded-[28px] bg-surface-raised p-2 pb-1 shadow-elevation-4 outline-hidden motion-pop',
              popupClassName,
            )}
          >
            {searchable ? (
              <div className="flex h-10 shrink-0 items-center gap-2 rounded-full bg-surface-inset pr-3.5 pl-4">
                <Search aria-hidden className="size-4 shrink-0 text-text-muted" />
                <BaseSelect.Input
                  aria-label={searchPlaceholder}
                  placeholder={searchPlaceholder}
                  className="min-w-0 flex-1 bg-transparent text-body-md text-text outline-hidden placeholder:text-text-muted"
                />
              </div>
            ) : null}
            {searchable ? (
              // What screen readers hear; the message they see folds with the rows.
              <>
                <BaseSelect.Empty className="sr-only">{emptyMessage}</BaseSelect.Empty>
              </>
            ) : null}
            <div className="flex min-h-0 flex-col">
              <FoldRow name="empty" present={nothing} className={row} ghost={emptyText}>
                {emptyText}
              </FoldRow>
              <BaseSelect.List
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

  return (
    <FieldFrame className={className} helper={helper} error={error} disabled={disabled}>
      {searchable ? (
        <BaseSelect.FilterProvider
          filter={null}
          autoHighlight
          value={query}
          onValueChange={setQuery}
        >
          {select}
        </BaseSelect.FilterProvider>
      ) : (
        select
      )}
    </FieldFrame>
  );
}

export type { SelectOption, SelectOptionGroup, SelectOptions } from './options';
