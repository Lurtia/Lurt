/** A part of a text, from `start` up to but not including `end`. */
export type CommandPaletteMatch = readonly [start: number, end: number];

// As the search compares: whatever the case and accents.
let collator: Intl.Collator | undefined;

/** Where `query` is in `text`, by the same measure the built-in filter keeps a command. */
export function matchRanges(text: string, query: string): CommandPaletteMatch[] {
  const ranges: CommandPaletteMatch[] = [];
  if (!query) return ranges;
  collator ??= new Intl.Collator(undefined, {
    usage: 'search',
    sensitivity: 'base',
    ignorePunctuation: true,
  });
  for (let start = 0; start <= text.length - query.length; start += 1) {
    const end = start + query.length;
    // Punctuation counts for nothing in the comparison: a match does not start on it.
    if (collator.compare(text.charAt(start), query.charAt(0)) !== 0) continue;
    if (collator.compare(text.slice(start, end), query) !== 0) continue;
    ranges.push([start, end]);
    start = end - 1;
  }
  return ranges;
}
