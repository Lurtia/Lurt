import { Children, cloneElement, Fragment, isValidElement, type ReactNode } from 'react';

/**
 * The children with those of fragments among them, so that each one joins and
 * leaves by itself.
 */
export function unwrapFragments(children: ReactNode, prefix = ''): ReactNode[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return [child];
    const key = `${prefix}${child.key}`;
    return child.type === Fragment
      ? unwrapFragments(child.props.children, key)
      : [cloneElement(child, { key })];
  });
}
