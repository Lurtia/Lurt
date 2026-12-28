'use client';

import { isValidElement, useState, type ReactNode } from 'react';

import { Presence } from '../../../lib/presence';

const componentIds = new WeakMap<object, number>();
let lastId = 0;

// Tells one icon from another: by its key if it has one, else by its component.
function iconKey(icon: ReactNode) {
  if (!isValidElement(icon)) return '';
  if (icon.key != null) return `key:${icon.key}`;
  if (typeof icon.type === 'string' || typeof icon.type === 'symbol') return String(icon.type);
  const type: object = icon.type;
  let id = componentIds.get(type);
  if (id === undefined) componentIds.set(type, (id = ++lastId));
  return `component:${id}`;
}

/** Cross-fades to another icon instead of replacing it at once. */
export function IconSwap({ children }: { children: ReactNode }) {
  const current = iconKey(children);
  // Every icon shown so far, in a fixed order: an element React moves loses its
  // running transition. Presence keeps drawing an old one while it leaves.
  const [keys, setKeys] = useState([current]);
  if (!keys.includes(current)) setKeys([...keys, current]);

  return (
    <span className="grid">
      {keys.map((key) => (
        <Presence key={key} present={key === current} appear={keys.length > 1}>
          <span data-icon-layer className="col-start-1 row-start-1 motion-swap">
            {key === current ? children : null}
          </span>
        </Presence>
      ))}
    </span>
  );
}
