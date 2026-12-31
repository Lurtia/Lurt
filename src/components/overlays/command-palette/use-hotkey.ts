'use client';

import { useEffect, useRef, type RefObject } from 'react';

const modifiers = ['mod', 'meta', 'ctrl', 'alt', 'shift'] as const;

/** Whether the keys were typed where they make text. */
const typing = (target: Element) =>
  target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])') !==
  null;

/** Whether `event` is the key combination `hotkey`, such as `mod+shift+p`. */
function matches(event: KeyboardEvent, hotkey: string) {
  const parts = hotkey.toLowerCase().split('+');
  // `mod++` is the plus key.
  const key = parts.pop() || '+';
  const wanted = new Set(parts.filter((part) => (modifiers as readonly string[]).includes(part)));
  if (wanted.has('mod')) {
    // Ctrl on an Apple keyboard edits text, so it is not taken there.
    wanted.add(/mac|iphone|ipad|ipod/i.test(navigator.platform) ? 'meta' : 'ctrl');
  }
  if (event.metaKey !== wanted.has('meta') || event.ctrlKey !== wanted.has('ctrl')) return false;
  if (event.altKey !== wanted.has('alt')) return false;
  const letter = /^[a-z]$/.test(key);
  // A symbol may need Shift to be typed at all, which its layout decides.
  if ((letter || wanted.has('shift')) && event.shiftKey !== wanted.has('shift')) return false;
  if (event.key.toLowerCase() === key) return true;
  // Another alphabet, or Alt on a Mac: go by where the letter is on the keyboard.
  return letter && !/^[\x20-\x7e]$/.test(event.key) && event.code === `Key${key.toUpperCase()}`;
}

/**
 * Listens on the window for the keys that open or close the palette. Anything
 * that handles them first and calls `preventDefault` wins, and so does a dialog
 * that has focus, unless it is the palette itself.
 */
export function useHotkey(
  hotkey: string | false,
  own: RefObject<Element | null>,
  toggle: (event: KeyboardEvent) => void,
) {
  const latest = useRef(toggle);
  useEffect(() => {
    latest.current = toggle;
  });

  useEffect(() => {
    if (!hotkey) return;
    const listen = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || !matches(event, hotkey)) return;
      const target = event.target instanceof Element ? event.target : null;
      // A key that types something is text wherever text goes.
      const plain = !event.metaKey && !event.ctrlKey && !event.altKey;
      if (plain && target && typing(target)) return;
      const dialog = target?.closest('dialog, [role="dialog"], [role="alertdialog"]');
      if (dialog && !own.current?.contains(target)) return;
      // Also when held down, or the browser's own search would open.
      event.preventDefault();
      if (!event.repeat) latest.current(event);
    };
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, [hotkey, own]);
}
