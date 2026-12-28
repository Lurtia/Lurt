'use client';

import { useLayoutEffect, type RefObject } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { fadePanels } from './tab-motion';

/** True while something in the panel is easing its own height. */
function resizing(panel: HTMLElement | undefined, own: Animation | undefined) {
  return panel?.getAnimations?.({ subtree: true }).some(
    (animation) =>
      animation !== own &&
      animation.playState === 'running' &&
      (animation.effect as KeyframeEffect)
        .getKeyframes()
        .some((frame) => 'height' in frame || 'gridTemplateRows' in frame),
  );
}

/**
 * Follows a Tabs from one panel to the next, and through changes to what the
 * open one holds: eases the height, keeps focus that was inside the old panel
 * from falling to the body, and fades panels that are added or removed. The
 * panel on its way out must not take part in the layout.
 */
export function usePanelChange(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const doc = root.ownerDocument;

    // Only these tabs' own parts, not those of tabs nested in them.
    const own = (selector: string) =>
      Array.from(root.querySelectorAll<HTMLElement>(selector)).find(
        (element) => element.closest('[data-tabs]') === root,
      );
    // A closing panel is inert.
    const openPanel = () => own('[role="tabpanel"]:not([inert])');
    // In something of the caller's, such as a card, the panel is what has to
    // change height, or the card around it would jump.
    const wrapped = (panel: HTMLElement | undefined) =>
      panel !== undefined && panel.parentElement !== root;
    const boxOf = (panel: HTMLElement | undefined) => (wrapped(panel) ? panel! : root);

    let panel = openPanel();
    let box = boxOf(panel);
    let height: number | undefined;
    let slot = { offsetTop: 0, offsetLeft: 0, offsetWidth: 0 };
    const note = () => {
      // Without a box, as in a hidden dialog, there is no height to ease from.
      height = root.offsetHeight ? box.offsetHeight : undefined;
      if (panel) {
        const { offsetTop, offsetLeft, offsetWidth } = panel;
        slot = { offsetTop, offsetLeft, offsetWidth };
      }
    };
    note();
    const resize = new ResizeObserver(note);
    resize.observe(box, { box: 'border-box' });

    // The grid lays a closing panel of its own over the open one. One in a
    // wrapper has to be told where that is.
    const placed = new WeakSet<HTMLElement>();
    // What cuts a closing one off; it goes if the panel is opened again.
    const clips = new WeakMap<HTMLElement, Animation>();
    const place = (old: HTMLElement, at: { offsetTop: number; offsetLeft: number }) => {
      placed.add(old);
      Object.assign(old.style, {
        // From the edges of the root, not of the grid row the classes name.
        gridArea: 'auto',
        top: `${at.offsetTop}px`,
        left: `${at.offsetLeft}px`,
        right: 'auto',
        // Its own, so that its text does not wrap anew as it fades.
        width: `${slot.offsetWidth}px`,
      });
    };
    const unplace = (element: HTMLElement) => {
      if (!placed.delete(element)) return;
      clips.get(element)?.cancel();
      for (const name of ['grid-area', 'top', 'left', 'right', 'width', 'max-height']) {
        element.style.removeProperty(name);
      }
    };

    let animation: Animation | undefined;
    let goal = 0;
    // Without a defaultValue the first panel arrives before the first paint:
    // that is part of mounting, not a change to ease.
    let painted = panel !== undefined;
    const frame = requestAnimationFrame(() => {
      painted = true;
    });
    let focused: Node | null = root.contains(doc.activeElement) ? doc.activeElement : null;

    const onFocusIn = (event: FocusEvent) => {
      focused = event.target as Node;
    };
    const onFocusOut = (event: FocusEvent) => {
      const left = event.target as Node;
      // Forget it if the user moved on, not if it is being taken away.
      queueMicrotask(() => {
        if (focused === left && left.isConnected && doc.activeElement !== left) focused = null;
      });
    };
    root.addEventListener('focusin', onFocusIn);
    root.addEventListener('focusout', onFocusOut);

    // Runs after React has changed the panels and before the browser paints.
    const mutation = new MutationObserver((records) => {
      // Not the panels that arrive as the tabs mount.
      if (painted) fadePanels(root, records);
      const next = openPanel();
      const previous = panel;
      panel = next;
      const switched = next !== previous;

      if (switched) {
        const active = doc.activeElement;
        if (focused && previous?.contains(focused) && (active === focused || active === doc.body)) {
          (next ?? own('[role="tab"][aria-selected="true"]'))?.focus({ preventScroll: true });
        }
        if (next) unplace(next);
        if (wrapped(previous)) place(previous!, next ?? slot);
      } else if (resizing(next, animation)) {
        // It changes no nodes on the way, so it is only followed.
        return;
      }

      // Mid-way through the last change, carry on from what is on screen.
      const running = animation?.playState === 'running' ? animation : undefined;
      const time = running?.currentTime ?? 0;
      const from = running ? box.offsetHeight : height;
      running?.cancel();
      const target = boxOf(next);
      const to = target.offsetHeight;
      if (running && !switched && to === goal) {
        // Something else changed: the animation goes on as it was.
        running.currentTime = time;
        running.play();
        return;
      }

      if (target !== box) {
        resize.disconnect();
        box = target;
        resize.observe(box, { box: 'border-box' });
      }
      height = to;
      goal = to;
      if (switched && wrapped(previous)) previous!.style.maxHeight = `${to}px`;
      if (!painted || typeof root.animate !== 'function' || prefersReducedMotion()) return;
      if (from === undefined || from === to) return;
      const frames = [
        { height: `${from}px`, overflow: 'clip' },
        { height: `${to}px`, overflow: 'clip' },
      ];
      const timing = motionTiming(root, 'base', 'standard');
      animation = target.animate(frames, timing);
      // The closing panel in a wrapper is cut off along with the new one.
      if (switched && wrapped(previous)) {
        const clip = frames.map(({ height }) => ({ maxHeight: height }));
        clips.set(previous!, previous!.animate(clip, timing));
      }
    });
    mutation.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['inert', 'hidden', 'open'],
    });

    return () => {
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('focusout', onFocusOut);
      resize.disconnect();
      mutation.disconnect();
      cancelAnimationFrame(frame);
      animation?.cancel();
    };
  }, [ref]);
}
