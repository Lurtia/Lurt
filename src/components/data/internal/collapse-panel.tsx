'use client';

// The element of an open accordion answer or collapsible panel. Base UI animates
// it open and closed; this adds what it leaves out: a closing panel cannot be
// used any more, an open one eases to the new height of its content and is
// marked once it is still, and with reduced motion one answer of an accordion
// takes its room only when the other has gone.

import {
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ComponentProps,
} from 'react';

import { activeElementOf } from '../../../lib/has-focus';
import { prefersReducedMotion } from '../../../lib/motion-timing';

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

/** The answers of the list itself, not of an accordion nested in one of them. */
const answersOf = (list: Element) => [
  ...list.querySelectorAll<HTMLElement>(':scope > [data-list-key] > [data-slot=accordion-panel]'),
];

/**
 * With reduced motion an opening answer waits, unseen, while another one fades
 * out. Its room then changes hands in one step instead of two.
 */
function stopWaiting(list: Element) {
  const answers = answersOf(list);
  const fading = answers.some(
    (answer) =>
      answer.hasAttribute('data-closed') && !answer.hidden && !answer.hasAttribute('data-waiting'),
  );
  if (fading) return;
  for (const answer of answers) {
    if (answer.hasAttribute('data-open')) answer.removeAttribute('data-waiting');
  }
}

/**
 * A panel that is open and at rest is marked, so that it can let the focus rings
 * at its edge show. While it opens, closes or resizes it clips what does not fit.
 */
function settle(panel: HTMLElement, property: HeightVariable) {
  panel.toggleAttribute(
    'data-settled',
    panel.hasAttribute('data-open') &&
      !panel.hasAttribute('data-starting-style') &&
      panel.style.getPropertyValue(property) === 'auto',
  );
}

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
  settle(panel, property);
  Promise.all((panel.getAnimations?.() ?? []).map((animation) => animation.finished)).then(
    () => {
      if (panel.hasAttribute('data-open') && style.getPropertyValue(property) === target) {
        style.setProperty(property, 'auto');
        settle(panel, property);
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
  takesTurns = false,
  ref,
  ...props
}: ComponentProps<'div'> & {
  open: boolean;
  heightVariable: HeightVariable;
  /** The panel is closing around the focused element: move focus elsewhere. */
  onClosingWithFocus: (panel: HTMLElement) => void;
  /** An accordion answer: with reduced motion it waits for the one closing. */
  takesTurns?: boolean;
}) {
  const element = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => element.current as HTMLDivElement, []);
  const wasOpen = useRef(false);

  useLayoutEffect(() => {
    const panel = element.current;
    if (!panel) return;
    // Still there but on its way out: not to be tabbed into or clicked.
    const closing = !open && !panel.hidden;
    if (closing && panel.contains(activeElementOf(panel))) onClosingWithFocus(panel);
    panel.toggleAttribute('inert', closing);

    if (takesTurns) {
      // One that is reopened while still in sight keeps its room.
      const arriving = open && !wasOpen.current;
      wasOpen.current = open;
      if (arriving && prefersReducedMotion() && getComputedStyle(panel).opacity === '0') {
        panel.setAttribute('data-waiting', '');
      } else if (!open && panel.hidden) {
        panel.removeAttribute('data-waiting');
      }
      const list = panel.parentElement?.parentElement;
      if (list) stopWaiting(list);
    }
    settle(panel, heightVariable);
  });

  // The last answer to leave the page lets the waiting ones in.
  useLayoutEffect(() => {
    const list = takesTurns ? element.current?.parentElement?.parentElement : null;
    return () => {
      if (list) queueMicrotask(() => stopWaiting(list));
    };
  }, [takesTurns]);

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
