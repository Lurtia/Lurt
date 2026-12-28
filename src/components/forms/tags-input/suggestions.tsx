'use client';

// The menu under a TagsInput (74-tags-input, "Publish article").

import { Autocomplete } from '@base-ui/react/autocomplete';
import { Tag as TagIcon } from 'lucide-react';
import { useCallback, useEffect, useState, type RefObject } from 'react';

import { cn } from '../../../lib/cn';
import { FoldRow } from '../select/fold-row';
import { keepLeaving, toRows, type Row } from '../select/rows';

const item = [
  // 20px is the pill of one line; a longer one wraps instead of being cut.
  'flex min-h-10 cursor-pointer select-none items-center gap-2.5 rounded-[20px] px-3.5 py-2',
  'text-body-md text-text outline-none motion-state data-highlighted:bg-surface-hover',
  // Forced colours drop the fill that shows the keyboard position.
  'forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2',
  'forced-colors:data-highlighted:outline-solid forced-colors:data-highlighted:outline-[Highlight]',
];

function Content({ value }: { value: string }) {
  return (
    <>
      <TagIcon aria-hidden className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 wrap-anywhere">{value}</span>
    </>
  );
}

const signature = (rows: readonly Row[]) => rows.map((row) => `${row.key} ${row.gone}`).join('\n');

/** The rows, each folding away as the typing drops it and unfolding as it returns. */
function Rows({ items, open }: { items: readonly string[]; open: boolean }) {
  const next = toRows([
    { label: undefined, options: items.map((value) => ({ value, label: value })) },
  ]);
  const [state, setState] = useState({ open, rows: next });
  // A closing menu keeps what it showed: the rows do not fold inside the fade.
  const rows = !open ? state.rows : state.open ? keepLeaving(state.rows, next) : next;
  if (open !== state.open || signature(rows) !== signature(state.rows)) setState({ open, rows });

  // The rows the menu opens with are just there; any added later unfolds.
  const [opened, setOpened] = useState(false);
  useEffect(() => setOpened(true), []);
  const forget = useCallback(
    (key: string) =>
      setState((current) => ({ ...current, rows: current.rows.filter((row) => row.key !== key) })),
    [],
  );

  return rows.map((row) => {
    const { value } = row.option!;
    return (
      <FoldRow
        key={row.key}
        name={row.key}
        present={!row.gone}
        appear={opened}
        onExit={row.gone ? () => forget(row.key) : undefined}
        className="flex flex-col pb-1"
        ghost={
          <div className={cn(item)}>
            <Content value={value} />
          </div>
        }
      >
        <Autocomplete.Item value={value} className={cn(item)}>
          <Content value={value} />
        </Autocomplete.Item>
      </FoldRow>
    );
  });
}

export function Suggestions({
  items,
  open,
  anchor,
  label,
  className,
}: {
  items: readonly string[];
  open: boolean;
  anchor: RefObject<HTMLElement | null>;
  label: string;
  className?: string | undefined;
}) {
  return (
    <Autocomplete.Portal>
      <Autocomplete.Positioner
        anchor={anchor}
        sideOffset={6}
        align="center"
        // Its field scrolled out of sight: what is left of it stays out of the way.
        className="z-modal data-anchor-hidden:pointer-events-none"
      >
        <Autocomplete.Popup
          data-tags-menu=""
          className={cn(
            'flex max-h-[min(var(--available-height),25rem)] w-(--anchor-width) max-w-(--available-width) min-w-40 flex-col',
            'data-[side=bottom]:origin-top data-[side=top]:origin-bottom',
            // The rows carry the gap below them, hence the smaller bottom padding.
            'rounded-[28px] bg-surface-raised p-2 pb-1 shadow-soft-5 outline-hidden motion-pop in-data-anchor-hidden:opacity-0',
            'forced-colors:outline-solid forced-colors:outline-1 forced-colors:outline-[CanvasText]',
            className,
          )}
        >
          <div aria-hidden className="shrink-0 px-3 pt-1.5 pb-1.5 text-label-xs text-text-muted">
            {label}
          </div>
          <Autocomplete.List aria-label={label} className="flex min-h-0 flex-col overflow-y-auto">
            <Rows items={items} open={open} />
          </Autocomplete.List>
        </Autocomplete.Popup>
      </Autocomplete.Positioner>
    </Autocomplete.Portal>
  );
}
