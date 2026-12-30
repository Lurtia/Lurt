import { describe, expect, it } from 'vitest';

import { keyShortcutsOf } from './key-shortcuts';

describe('keyShortcutsOf', () => {
  it.each([
    ['⌘N', 'Meta+N'],
    ['⇧⌘P', 'Shift+Meta+P'],
    ['⌃⌥⌫', 'Control+Alt+Backspace'],
    ['⌘ K', 'Meta+K'],
    ['Ctrl+K', 'Control+K'],
    ['ctrl shift p', 'Control+Shift+P'],
    ['Cmd + Enter', 'Meta+Enter'],
    ['C', 'C'],
    ['?', '?'],
    ['F2', 'F2'],
    ['Esc', 'Escape'],
  ])('reads %s', (hint, keys) => {
    expect(keyShortcutsOf(hint)).toBe(keys);
  });

  it.each(['', '⌘', 'Ctrl+', 'G D', 'G then D', '⌘K ⌘S', 'Double click', 'Ctrl+K / ⌘K'])(
    'leaves “%s” unsaid',
    (hint) => {
      expect(keyShortcutsOf(hint)).toBeUndefined();
    },
  );
});
