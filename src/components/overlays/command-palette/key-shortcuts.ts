// What a key hint says, such as `⇧⌘P`, in the words of `aria-keyshortcuts`.

const modifierMarks: Record<string, string> = {
  '⌘': 'Meta',
  '⌃': 'Control',
  '⌥': 'Alt',
  '⇧': 'Shift',
};

const modifierWords: Record<string, string> = {
  cmd: 'Meta',
  command: 'Meta',
  meta: 'Meta',
  ctrl: 'Control',
  control: 'Control',
  alt: 'Alt',
  option: 'Alt',
  shift: 'Shift',
};

const namedKeys: Record<string, string> = {
  '⌫': 'Backspace',
  backspace: 'Backspace',
  '⌦': 'Delete',
  del: 'Delete',
  delete: 'Delete',
  '↵': 'Enter',
  '⏎': 'Enter',
  enter: 'Enter',
  return: 'Enter',
  '⎋': 'Escape',
  esc: 'Escape',
  escape: 'Escape',
  '⇥': 'Tab',
  tab: 'Tab',
  space: 'Space',
  '↑': 'ArrowUp',
  '↓': 'ArrowDown',
  '←': 'ArrowLeft',
  '→': 'ArrowRight',
  home: 'Home',
  end: 'End',
};

/**
 * The value of `aria-keyshortcuts` for a hint of modifiers and one key.
 * Anything else, such as two keys one after the other, is `undefined`: said
 * wrong, it is worse than not said.
 */
export function keyShortcutsOf(hint: string): string | undefined {
  const keys: string[] = [];
  let rest = hint.trim();
  for (;;) {
    const mark = modifierMarks[rest.charAt(0)];
    if (mark) {
      keys.push(mark);
      rest = rest.slice(1).replace(/^\s*(\+\s*)?/, '');
      continue;
    }
    const word = /^([a-z]+)(\s*\+\s*|\s+)/i.exec(rest);
    const named = word && modifierWords[word[1]!.toLowerCase()];
    if (!named) break;
    keys.push(named);
    rest = rest.slice(word[0].length);
  }

  const name = rest.toLowerCase();
  const key =
    namedKeys[name] ??
    (/^f([1-9]|1[0-2])$/.test(name) ? name.toUpperCase() : undefined) ??
    // One visible character; `+` is what joins the keys.
    (/^[^\s+]$/u.test(rest) && !modifierMarks[rest] ? rest.toUpperCase() : undefined);
  return key && [...keys, key].join('+');
}
