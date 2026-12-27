'use client';

// The element of an open answer. Base UI animates it open and closed; this adds
// what it leaves out: a closing answer cannot be used any more.

import { useImperativeHandle, useLayoutEffect, useRef, type ComponentProps } from 'react';

import { focusNear } from './focus-near';

export function AccordionPanelElement({
  open,
  ref,
  ...props
}: ComponentProps<'div'> & { open: boolean }) {
  const element = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => element.current as HTMLDivElement, []);

  useLayoutEffect(() => {
    const panel = element.current;
    if (!panel) return;
    // Still there but on its way out: not to be tabbed into or clicked.
    const closing = !open && !panel.hidden;
    const item = panel.parentElement;
    const list = item?.parentElement;
    if (closing && item && list && panel.contains(document.activeElement)) focusNear(list, item);
    panel.toggleAttribute('inert', closing);
  });

  return <div {...props} ref={element} />;
}
