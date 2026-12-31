'use client';

// A touch screen has no hover: a finger that rests on a reaction shows who
// reacted, and lifting it then reacts to nothing. The next press puts the names
// away.

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';

/** How long a finger rests before it is a long press, in ms. */
const delay = 500;
/** How far it may drift meanwhile, in px. Further, and it is scrolling. */
const slack = 10;

export function useHeldNames() {
  const [held, setHeld] = useState<string | null>(null);
  // The press under way, or the last one.
  const press = useRef({ finger: false, long: false, x: 0, y: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);

  useEffect(() => {
    if (held === null) return;
    const away = () => setHeld(null);
    document.addEventListener('pointerdown', away, true);
    return () => document.removeEventListener('pointerdown', away, true);
  }, [held]);

  return {
    held,
    release: () => setHeld(null),
    /** The handlers of one reaction; `named` when there is someone to name. */
    bind: (key: string, named: boolean) => ({
      onPointerDown(event: PointerEvent) {
        stop();
        const finger = event.pointerType === 'touch';
        press.current = { finger, long: false, x: event.clientX, y: event.clientY };
        if (!finger || !named) return;
        timer.current = setTimeout(() => {
          press.current.long = true;
          setHeld(key);
        }, delay);
      },
      onPointerMove(event: PointerEvent) {
        const { x, y } = press.current;
        if (Math.hypot(event.clientX - x, event.clientY - y) > slack) stop();
      },
      onPointerUp: stop,
      onPointerCancel: stop,
      // What Android opens under a resting finger.
      onContextMenu(event: MouseEvent) {
        if (press.current.finger && named) event.preventDefault();
      },
    }),
    /** Whether this click ends a long press, and so is not one. From the keyboard it never is. */
    endsLongPress: (event: MouseEvent) => event.detail > 0 && press.current.long,
  };
}
