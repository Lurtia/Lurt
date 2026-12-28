// What is being typed that opens a list: `@` a mention, `/` a command. Worked
// out from the text and the caret alone, so paste, undo, a moved caret and an
// input method all give the same answer.

export type TriggerKind = 'mention' | 'command';

/** A list being asked for: `start` is the offset of its character. */
export interface Trigger {
  kind: TriggerKind;
  start: number;
  query: string;
}

/** The longest query: past it the character is plain text. */
const QUERY_MAX = 40;

/** What may stand right before the character. */
const before = /^[\s([{"'“‘\uFFFC]?$/;

/** A name may hold a space or two, but no brackets and no second `@`. */
const mentionEnds = /[\n\r@[\]()\uFFFC]/;

const commandQuery = /^(?:[\p{L}\p{N}]{1,20}(?: [\p{L}\p{N}]{0,20})?)?$/u;

/** A line that opens or closes a fenced block. */
const fenceLine = /^ {0,3}(?:```|~~~)/gm;

/** After an odd number of fence lines, or of backticks on its line. */
export function inCode(text: string, offset: number): boolean {
  if ((text.slice(0, offset).match(fenceLine)?.length ?? 0) % 2 === 1) return true;
  let ticks = 0;
  for (let i = text.lastIndexOf('\n', offset - 1) + 1; i < offset; i++) {
    if (text[i] === '`') ticks++;
  }
  return ticks % 2 === 1;
}

function mentionValid(text: string, caret: number, query: string) {
  // "@ noon" is not a mention, and neither is an `@` two words back.
  if (/^\s/.test(query) || /\s{2}/.test(query)) return false;
  // Inside the label of a mention that is there: a new link would nest in it.
  return !/^(?:\\.|[^[\]\\\n])*\]\(mention:/.test(text.slice(caret, caret + 400));
}

/** The list the caret is in, or `null`. The nearest character wins. */
export function triggerAt(
  text: string,
  caret: number,
  kinds: { mention: boolean; command: boolean },
): Trigger | null {
  const lowest = Math.max(0, caret - QUERY_MAX - 1);
  for (let index = caret - 1; index >= lowest; index--) {
    const char = text[index]!;
    if (char === '\n' || char === '\r') return null;
    const kind: TriggerKind | undefined =
      char === '@' && kinds.mention
        ? 'mention'
        : char === '/' && kinds.command
          ? 'command'
          : undefined;
    // `ada@acme.dev` is an address and `and/or` is prose.
    if (!kind || !before.test(index === 0 ? '' : text[index - 1]!)) {
      if (mentionEnds.test(char)) return null;
      continue;
    }
    const query = text.slice(index + 1, caret);
    const valid = kind === 'mention' ? mentionValid(text, caret, query) : commandQuery.test(query);
    if (!valid || inCode(text, index)) return null;
    return { kind, start: index, query };
  }
  return null;
}
