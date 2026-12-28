'use client';

// The element of an open answer. Base UI animates it open and closed; this adds
// what it leaves out: a closing answer cannot be used any more, an open one
// eases to the new height of its content and stops clipping it once it is still,
// and with reduced motion one answer takes its room only when the other has gone.

import {
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ComponentProps,
} from 'react';

import { prefersReducedMotion } from '../../../lib/motion-timing';
import { focusNear } from './focus-near';

const HEIGHT = '--accordion-panel-height';

/** Something inside is changing its own height, and the panel only has to follow. */
const animatesItsHeight = (content: Element) =>
  content.getAnimations?.({ subtree: true }).some(
    ({ playState, effect }) =>
      playState !== 'finished' &&
      playState !== 'idle' &&
      (effect as KeyframeEffect | null)?.getKeyframes().some((frame) => 'height' in frame),
  ) ?? false;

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
 * An answer that is open and at rest lets the focus rings at its edge show. While
 * it opens, closes or resizes it clips what does not fit yet.
 */
function settle(panel: HTMLElement) {
  panel.toggleAttribute(
    'data-settled',
    panel.hasAttribute('data-open') &&
      !panel.hasAttribute('data-starting-style') &&
      panel.style.getPropertyValue(HEIGHT) === 'auto',
  );
}

/** Lets the panel's own transition run from one content height to the next. */
function ease(panel: HTMLElement, from: number, to: number) {
  const { style } = panel;
  // `auto` cannot be transitioned from. Halfway through opening, the running
  // transition turns towards the new height by itself.
  if (style.getPropertyValue(HEIGHT) === 'auto') {
    style.setProperty(HEIGHT, `${from}px`);
    void panel.offsetHeight;
  }
  const target = `${to}px`;
  style.setProperty(HEIGHT, target);
  settle(panel);
  Promise.all((panel.getAnimations?.() ?? []).map((animation) => animation.finished)).then(
    () => {
      if (panel.hasAttribute('data-open') && style.getPropertyValue(HEIGHT) === target) {
        style.setProperty(HEIGHT, 'auto');
        settle(panel);
      }
    },
    // Turned around by a newer change, which takes over.
    () => {},
  );
}

export function AccordionPanelElement({
  open,
  ref,
  ...props
}: ComponentProps<'div'> & { open: boolean }) {
  const element = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => element.current as HTMLDivElement, []);
  const wasOpen = useRef(false);

  useLayoutEffect(() => {
    const panel = element.current;
    if (!panel) return;
    // Still there but on its way out: not to be tabbed into or clicked.
    const closing = !open && !panel.hidden;
    const item = panel.parentElement;
    const list = item?.parentElement;
    if (closing && item && list && panel.contains(document.activeElement)) focusNear(list, item);
    panel.toggleAttribute('inert', closing);

    // One that is reopened while still in sight keeps its room.
    const arriving = open && !wasOpen.current;
    wasOpen.current = open;
    if (arriving && prefersReducedMotion() && getComputedStyle(panel).opacity === '0') {
      panel.setAttribute('data-waiting', '');
    } else if (!open && panel.hidden) {
      panel.removeAttribute('data-waiting');
    }
    if (list) stopWaiting(list);
    settle(panel);
  });

  // The last answer to leave the page lets the waiting ones in.
  useLayoutEffect(() => {
    const list = element.current?.parentElement?.parentElement;
    return () => {
      if (list) queueMicrotask(() => stopWaiting(list));
    };
  }, []);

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
    ease(panel, before.height, height);
  }, []);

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
