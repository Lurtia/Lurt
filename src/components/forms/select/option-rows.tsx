'use client';

// The rows of a menu that is filtered or whose options change while it is open,
// for Select and Combobox. Base UI would drop a filtered or removed option at
// once, so the filtering happens here and each row folds away.

import { useCallback, useEffect, useState, type ReactNode } from 'react';

import { listRow } from '../field/field-menu';
import { FoldRow } from './fold-row';
import type { Section, SelectOption } from './options';
import { keepLeaving, toRows, toRuns, type Row } from './rows';

const groupLabel =
  'flex min-h-8 items-start px-4 pt-3 pb-1.5 text-overline-sm wrap-anywhere uppercase text-text-muted';

const signature = (list: readonly Row[]) =>
  list.map((entry) => `${entry.key} ${entry.gone}`).join('\n');

// Far more rows than a menu shows at once. Those past it leave at once: nobody
// sees them go, and folding hundreds of them stalls the page for a moment.
const inSight = 30;

export function OptionRows({
  sections,
  shown,
  render,
  ghost,
  headingClassName = groupLabel,
}: {
  sections: Section[];
  /** Whether the search keeps the option. */
  shown: (option: SelectOption) => boolean;
  /** The option itself. */
  render: (option: SelectOption) => ReactNode;
  /** A picture of the option, for while it leaves. */
  ghost: (option: SelectOption) => ReactNode;
  /** The look of a group's heading. @default that of a select menu */
  headingClassName?: string;
}) {
  const next = toRows(sections);
  const [kept, setKept] = useState(next);
  const rows = keepLeaving(kept, next);
  if (signature(rows) !== signature(kept)) setKept(rows);
  // The rows the list opens with are just there; any added later unfolds.
  const [opened, setOpened] = useState(false);
  useEffect(() => setOpened(true), []);
  const forget = useCallback(
    (key: string) => setKept((list) => list.filter((entry) => entry.key !== key)),
    [],
  );

  const stays = (entry: Row) => !entry.gone && entry.option !== undefined && shown(entry.option);

  // The options there were, to tell which of those leaving could not be seen.
  const there = rows.filter(stays).map((entry) => entry.key);
  const [last, setLast] = useState({ there, unseen: new Set<string>() });
  if (there.join('\n') !== last.there.join('\n')) {
    const now = new Set(there);
    const unseen = new Set(last.there.slice(inSight).filter((key) => !now.has(key)));
    setLast({ there, unseen });
  }

  // The options without a group are not wrapped: they are told apart by their
  // own keys, so none mounts again when a group beside them comes or goes.
  return toRuns(rows).flatMap((run) => {
    const { section, group } = run[0]!;
    const present = run.some(stays);
    const content = run.map((entry) => {
      const item = entry.option;
      const fold = {
        name: entry.key,
        appear: opened,
        onExit: entry.gone ? () => forget(entry.key) : undefined,
        className: listRow,
      };
      if (item === undefined) {
        const heading = (
          <div aria-hidden className={headingClassName}>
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
          present={stays(entry)}
          instant={last.unseen.has(entry.key)}
          ghost={ghost(item)}
        >
          {render(item)}
        </FoldRow>
      );
    });

    if (group === undefined) return content;
    // Not the Group of Base UI: that hides itself as soon as its last option is
    // filtered out.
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
