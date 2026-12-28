'use client';

import { useLayoutEffect, type RefObject } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { fadePanels } from './tab-motion';

/**
 * Follows a Tabs from one panel to the next: eases its height, keeps focus that
 * was inside the old panel from falling to the body, and fades panels that are
 * added or removed. The panel on its way out must not take part in the layout.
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

    let panel = openPanel();
    let height = root.offsetHeight;
    let animation: Animation | undefined;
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

    const resize = new ResizeObserver(() => {
      height = root.offsetHeight;
    });
    resize.observe(root, { box: 'border-box' });

    // Runs after React has changed the panels and before the browser paints.
    const mutation = new MutationObserver((records) => {
      // Not the panels that arrive as the tabs mount.
      if (painted) fadePanels(root, records);
      const next = openPanel();
      if (next === panel) return;
      const previous = panel;
      panel = next;

      const active = doc.activeElement;
      if (focused && previous?.contains(focused) && (active === focused || active === doc.body)) {
        (next ?? own('[role="tab"][aria-selected="true"]'))?.focus({ preventScroll: true });
      }

      if (!painted || typeof root.animate !== 'function' || prefersReducedMotion()) return;

      // Mid-way through the last switch, carry on from what is on screen.
      const from = animation?.playState === 'running' ? root.offsetHeight : height;
      animation?.cancel();
      const to = root.offsetHeight;
      if (from === to) return;
      animation = root.animate(
        [
          { height: `${from}px`, overflow: 'clip' },
          { height: `${to}px`, overflow: 'clip' },
        ],
        motionTiming(root, 'base', 'standard'),
      );
    });
    mutation.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['inert'],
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
