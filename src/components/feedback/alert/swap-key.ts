// What a Crossfade is keyed by: it fades whenever this changes.

import { Children, Fragment, isValidElement, type ReactNode } from 'react';

const ids = new WeakMap<object, number>();
let next = 0;

/** A number per component: names are shortened in a build, and can collide. */
function typeId(type: unknown) {
  if (typeof type === 'string') return type;
  const component = type as object;
  if (!ids.has(component)) ids.set(component, next++);
  return ids.get(component);
}

/** The children, with fragments opened. */
const parts = (node: ReactNode): ReactNode[] =>
  Children.toArray(node).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? parts(child.props.children)
      : [child],
  );

/**
 * Changes when plain text does, or when an element is replaced by one of
 * another component or `key`. New props leave it alone, so a button keeps its
 * focus while its label or loading state changes.
 */
export function swapKey(node: ReactNode) {
  const children = parts(node);
  if (!children.some(isValidElement)) return `text:${children.join('')}`;
  return `node:${children
    .map((child) => (isValidElement(child) ? `${typeId(child.type)}${child.key}` : ''))
    .join()}`;
}
