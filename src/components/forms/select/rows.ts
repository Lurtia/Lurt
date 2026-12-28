import type { Section, SelectOption } from './options';

/** A heading or an option of the list. */
export interface Row {
  key: string;
  /** Rows with the same section are one group; those without one are 'loose'. */
  section: string;
  /** The heading of the group, when it has one. */
  group: string | undefined;
  /** Missing on a heading. */
  option: SelectOption | undefined;
  /** No longer among the options, and on its way out. */
  gone: boolean;
}

export function toRows(sections: readonly Section[]): Row[] {
  const rows: Row[] = [];
  const labels = new Map<string, number>();
  for (const { label, options } of sections) {
    // A group without options has nothing to head.
    if (options.length === 0) continue;
    // Groups with the same label stay apart.
    const repeat = label === undefined ? 0 : (labels.get(label) ?? 0);
    if (label !== undefined) labels.set(label, repeat + 1);
    const name = repeat ? `${label} ${repeat}` : label;
    const section = label === undefined ? 'loose' : `group:${name}`;
    const shared = { section, group: label, gone: false };
    if (label !== undefined) rows.push({ ...shared, key: `heading:${name}`, option: undefined });
    for (const option of options) rows.push({ ...shared, key: `option:${option.value}`, option });
  }
  return rows;
}

/**
 * The new rows, with those that are gone still where they were: after the row
 * they followed, but never in the middle of a group they are not of, which would
 * split it and mount its rows again.
 */
export function keepLeaving(previous: readonly Row[], next: readonly Row[]): Row[] {
  const staying = new Set(next.map((row) => row.key));
  const rows = [...next];
  let at = 0;
  for (const row of previous) {
    if (staying.has(row.key)) at = rows.findIndex((entry) => entry.key === row.key) + 1;
    else {
      const before = rows[at - 1]?.section;
      // Loose rows are not wrapped, so anything may sit between them.
      if (before && before !== 'loose' && before !== row.section) {
        while (rows[at]?.section === before) at++;
      }
      rows.splice(at++, 0, { ...row, gone: true });
    }
  }
  return rows;
}

/** The rows in runs of the same section. */
export function toRuns(rows: readonly Row[]): Row[][] {
  const runs: Row[][] = [];
  for (const row of rows) {
    const run = runs.at(-1);
    if (run && run[0]!.section === row.section) run.push(row);
    else runs.push([row]);
  }
  return runs;
}
