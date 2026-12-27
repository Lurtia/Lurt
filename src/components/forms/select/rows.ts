import type { Section, SelectOption } from './options';

/** A heading or an option of the list. */
export interface Row {
  key: string;
  /** Rows with the same section are one group. */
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
  let loose = 0;
  for (const { label, options } of sections) {
    // A group without options has nothing to head.
    if (options.length === 0) continue;
    const section = label === undefined ? `loose:${loose++}` : `group:${label}`;
    const shared = { section, group: label, gone: false };
    if (label !== undefined) rows.push({ ...shared, key: `heading:${label}`, option: undefined });
    for (const option of options) rows.push({ ...shared, key: `option:${option.value}`, option });
  }
  return rows;
}

/**
 * The new rows, with those that are gone still where they were: after the row
 * they followed.
 */
export function keepLeaving(previous: readonly Row[], next: readonly Row[]): Row[] {
  const staying = new Set(next.map((row) => row.key));
  const rows = [...next];
  let at = 0;
  for (const row of previous) {
    if (staying.has(row.key)) at = rows.findIndex((entry) => entry.key === row.key) + 1;
    else rows.splice(at++, 0, { ...row, gone: true });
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
