'use client';

// The element of an open accordion answer or collapsible panel. Base UI animates
// it open and closed; this adds what it leaves out: a closing panel cannot be
// used any more, and an open one eases to the new height of its content.

import {
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ComponentProps,
} from 'react';

/** Something inside is changing its own height, and the panel only has to follow. */
const animatesItsHeight = (content: Element) =>
  content.getAnimations?.({ subtree: true }).some(
    ({ playState, effect }) =>
      playState !== 'finished' &&
      playState !== 'idle' &&
      (effect as KeyframeEffect | null)?.getKeyframes().some((frame) => 'height' in frame),
  ) ?? false;

/** The variable Base UI sets the panel's height with. */
type HeightVariable = '--accordion-panel-height' | '--collapsible-panel-height';

/** Lets the panel's own transition run from one content height to the next. */
function ease(panel: HTMLElement, property: HeightVariable, from: number, to: number) {
  const { style } = panel;
  // `auto` cannot be transitioned from. Halfway through opening, the running
  // transition turns towards the new height by itself.
  if (style.getPropertyValue(property) === 'auto') {
    style.setProperty(property, `${from}px`);
    void panel.offsetHeight;
  }
  const target = `${to}px`;
  style.setProperty(property, target);
  Promise.all((panel.getAnimations?.() ?? []).map((animation) => animation.finished)).then(
    () => {
      if (panel.hasAttribute('data-open') && style.getPropertyValue(property) === target) {
        style.setProperty(property, 'auto');
      }
    },
    // Turned around by a newer change, which takes over.
    () => {},
  );
}

export function CollapsePanel({
  open,
  heightVariable,
  onClosingWithFocus,
  ref,
  ...props
}: ComponentProps<'div'> & {
  open: boolean;
  heightVariable: HeightVariable;
  /** The panel is closing around the focused element: move focus elsewhere. */
  onClosingWithFocus: (panel: HTMLElement) => void;
}) {
  const element = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => element.current as HTMLDivElement, []);

  useLayoutEffect(() => {
    const panel = element.current;
    if (!panel) return;
    // Still there but on its way out: not to be tabbed into or clicked.
    const closing = !open && !panel.hidden;
    if (closing && panel.contains(document.activeElement)) onClosingWithFocus(panel);
    panel.toggleAttribute('inert', closing);
  });

  // The content's size as last seen.
  const size = useRef<{ width: number; height: number }>(null);
  const follow = useCallback(() => {
    const panel = element.current;
    const content = panel?.firstElementChild as HTMLElement | null | undefined;
    if (!panel || !content) return;
    const before = size.current;
    const width = content.offsetWidth;
    const height = content.offsetHeight;
    size.current = { width, height };
    // A new width reflows the text, as when the window is resized: follow it.
    if (!before || height === before.height || width !== before.width) return;
    if (!panel.hasAttribute('data-open') || animatesItsHeight(content)) return;
    ease(panel, heightVariable, before.height, height);
  }, [heightVariable]);

  // A change React renders is caught before anything has seen the new layout;
  // the observer catches the rest, such as an image loading.
  useLayoutEffect(follow);
  useLayoutEffect(() => {
    const content = element.current?.firstElementChild;
    if (!content || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(follow);
    observer.observe(content, { box: 'border-box' });
    return () => observer.disconnect();
  }, [follow]);

  return <div {...props} ref={element} />;
}
