'use client';

// The list of `@` and `/`, under the character that opened it. Focus stays in the
// text, which drives the list: it says which row is highlighted and picks it.

import { Popover as BasePopover } from '@base-ui/react/popover';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';

import { cn } from '../../../lib/cn';
import { Spinner } from '../../feedback/spinner';
import { fieldMenu, listRow, optionRow } from '../field/field-menu';
import { FoldRow } from '../select/fold-row';
import { keepLeaving, type Row } from '../select/rows';

/** One row of the list. */
export interface Suggestion {
  /** Tells the rows apart, and is part of the id of the option. */
  key: string;
  label: string;
  description?: string | undefined;
  /** Quietly at the end of the row. */
  hint?: string | undefined;
  icon?: ReactNode;
}

/** The id of a row, for `aria-activedescendant`. */
export const suggestionId = (listId: string, key: string) =>
  `${listId}-option-${encodeURIComponent(key)}`;

const item = [...optionRow, 'gap-2.5 px-3.5 text-body-md'];

function Content({ suggestion }: { suggestion: Suggestion }) {
  const { icon, label, description, hint } = suggestion;
  return (
    <>
      {icon ? (
        <span
          aria-hidden
          className="flex shrink-0 items-center justify-center [&>svg]:size-4 [&>svg]:shrink-0"
        >
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 wrap-anywhere">
        {label}
        {description ? (
          <span className="block text-body-sm text-text-muted">{description}</span>
        ) : null}
      </span>
      {hint ? (
        <span aria-hidden className="shrink-0 font-mono text-label-xs text-text-muted">
          {hint}
        </span>
      ) : null}
    </>
  );
}

const loadingKey = 'loading';

interface ListProps {
  id: string;
  open: boolean;
  items: readonly Suggestion[];
  loading: boolean;
  loadingLabel: string;
  activeKey: string | undefined;
  onActiveChange: (key: string) => void;
  onPick: (key: string) => void;
}

const signature = (rows: readonly Row[]) =>
  rows.map((row) => `${row.key} ${row.option?.label} ${row.gone}`).join('\n');

/** The rows, each folding away as the typing drops it and unfolding as it returns. */
function Rows({
  id,
  open,
  items,
  loading,
  loadingLabel,
  activeKey,
  onActiveChange,
  onPick,
}: ListProps) {
  const byKey = new Map(items.map((entry) => [entry.key, entry]));
  const row = (key: string, label: string): Row => ({
    key,
    section: 'loose',
    group: undefined,
    option: { value: key, label },
    gone: false,
  });
  const next = items.map((entry) => row(`item:${entry.key}`, entry.label));
  if (loading) next.push(row(loadingKey, loadingLabel));

  // What each row showed, kept for those on their way out.
  const [shown] = useState(() => new Map<string, Suggestion>());
  for (const [key, entry] of byKey) shown.set(key, entry);

  const [state, setState] = useState({ open, rows: next });
  // A closing list keeps what it showed: the rows do not fold inside the fade.
  const rows = !open ? state.rows : state.open ? keepLeaving(state.rows, next) : next;
  if (open !== state.open || signature(rows) !== signature(state.rows)) setState({ open, rows });

  // The rows the list opens with are just there; any added later unfolds.
  const [opened, setOpened] = useState(false);
  useEffect(() => setOpened(true), []);
  const forget = useCallback(
    (key: string) =>
      setState((current) => ({ ...current, rows: current.rows.filter((r) => r.key !== key) })),
    [],
  );

  return rows.map(({ key, gone }) => {
    const value = key.slice('item:'.length);
    const suggestion = key === loadingKey ? undefined : shown.get(value);
    const content =
      suggestion === undefined ? (
        <div className={cn(item, 'cursor-default gap-2.5 text-text-muted')}>
          <Spinner label={null} />
          {loadingLabel}
        </div>
      ) : (
        <div className={cn(item)}>
          <Content suggestion={suggestion} />
        </div>
      );
    return (
      <FoldRow
        key={key}
        name={key}
        present={!gone}
        appear={opened}
        onExit={gone ? () => forget(key) : undefined}
        className={listRow}
        ghost={content}
      >
        {suggestion === undefined ? (
          content
        ) : (
          <div
            role="option"
            id={suggestionId(id, value)}
            aria-selected={value === activeKey}
            data-highlighted={value === activeKey ? '' : undefined}
            className={cn(item)}
            // The caret stays in the text.
            onMouseDown={(event) => event.preventDefault()}
            onMouseMove={() => onActiveChange(value)}
            onClick={() => onPick(value)}
          >
            <Content suggestion={suggestion} />
          </div>
        )}
      </FoldRow>
    );
  });
}

export interface SuggestionMenuProps extends ListProps {
  /** Names the list, and heads it. */
  label: string;
  /**
   * The box of the character that opened the list, in the viewport. A new
   * function moves the list.
   */
  rect: () => DOMRect;
  /** The element the character is in: the list follows it as it scrolls. */
  context: RefObject<HTMLElement | null>;
}

export function SuggestionMenu({ label, rect, context, ...list }: SuggestionMenuProps) {
  const { id, open, activeKey } = list;
  const listRef = useRef<HTMLDivElement>(null);
  const anchor = useMemo(
    () => ({
      getBoundingClientRect: rect,
      get contextElement() {
        return context.current ?? undefined;
      },
    }),
    [rect, context],
  );

  // By hand: `scrollIntoView` would scroll the page as well.
  useLayoutEffect(() => {
    const box = listRef.current;
    if (!box || activeKey === undefined) return;
    const option = box.querySelector<HTMLElement>(`#${CSS.escape(suggestionId(id, activeKey))}`);
    if (!option) return;
    const outer = box.getBoundingClientRect();
    const inner = option.getBoundingClientRect();
    // The rects are scaled while the popup is coming in; the scroll is not.
    const scale = box.offsetHeight ? outer.height / box.offsetHeight : 1;
    const above = outer.top - inner.top;
    const below = inner.bottom - outer.bottom;
    if (above > 0) box.scrollTop -= Math.ceil(above / scale);
    else if (below > 0) box.scrollTop += Math.ceil(below / scale);
  }, [id, activeKey]);

  return (
    // The text opens and closes the list, so the popover's own reasons are not taken.
    <BasePopover.Root open={open} modal={false}>
      <BasePopover.Portal>
        <BasePopover.Positioner
          anchor={anchor}
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          // The text scrolled out of sight: what is left of the list stays out of the way.
          className="z-modal data-anchor-hidden:pointer-events-none"
        >
          <BasePopover.Popup
            initialFocus={false}
            finalFocus={false}
            // Not a dialog: it is the list of the field that keeps the focus.
            role="presentation"
            data-editor-menu=""
            className={cn(
              fieldMenu,
              'w-72 origin-(--transform-origin) shadow-soft-5',
              'forced-colors:outline-solid forced-colors:outline-1 forced-colors:outline-[CanvasText]',
            )}
          >
            <div aria-hidden className="shrink-0 px-3 pt-1.5 pb-1.5 text-label-xs text-text-muted">
              {label}
            </div>
            <div
              ref={listRef}
              role="listbox"
              id={id}
              aria-label={label}
              tabIndex={-1}
              className="flex min-h-0 flex-col overflow-y-auto outline-hidden"
            >
              <Rows {...list} />
            </div>
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
