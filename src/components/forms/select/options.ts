export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectOptionGroup {
  /** The heading above these options. */
  label: string;
  options: readonly SelectOption[];
}

export type SelectOptions = ReadonlyArray<SelectOption | SelectOptionGroup>;

export interface Section {
  label: string | undefined;
  options: SelectOption[];
}

/** Options that follow each other without a group share a section without a heading. */
export function toSections(options: SelectOptions): Section[] {
  const sections: Section[] = [];
  for (const entry of options) {
    if ('options' in entry) {
      sections.push({ label: entry.label, options: [...entry.options] });
      continue;
    }
    const last = sections.at(-1);
    if (last && last.label === undefined) last.options.push(entry);
    else sections.push({ label: undefined, options: [entry] });
  }
  return sections;
}
