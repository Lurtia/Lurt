import { prefersReducedMotion } from '../../../lib/motion-timing';
import { changesHeight } from '../changes-height';
import type { OverlayPlacement } from '../types';
import type { createFade } from './popover-fade';

// What a popover needs from the DOM and Base UI has no part for: easing a change
// of content, scrolling what does not fit, a name without a title, the move to
// another trigger, and focus when the focused control goes.

/**
 * Goes on the content of the popup, inside the body that scrolls, as a callback
 * ref. `hold` is told the side the panel should keep, and `undefined` when it is
 * free to pick one again. `fade` cross-fades what another trigger brings.
 * Returns the cleanup.
 */
export function fitPopup(
  content: HTMLDivElement | null,
  hold: (side: OverlayPlacement | undefined) => void,
  fade: ReturnType<typeof createFade>,
  // The trigger the popup is open on, for one that no `aria-controls` points at.
  openTrigger?: (popup: HTMLElement) => Element | null | undefined,
) {
  if (!content) return;
  const body = content.parentElement!;
  const popup = body.parentElement!;
  const positioner = popup.parentElement!;
  const root = popup.getRootNode() as Document;

  let previous = 0;
  let following = false;

  // Gives the body the height of its content, so that a change of it eases, and
  // lets it scroll when the popup cannot grow that far.
  const measure = () => {
    const height = parseFloat(getComputedStyle(content).height);
    // Not laid out, or hidden.
    if (!height) return;
    // It keeps its height while the panel slides to another trigger: each change
    // of it would restart the slide. It eases once the panel is there. Under
    // reduced motion it would jump through what is still fading out.
    if (positioner.hasAttribute('data-moving') || (fade.running && prefersReducedMotion())) {
      body.toggleAttribute('data-clipped', fade.running || height > body.clientHeight + 1);
      return;
    }
    // Content that changes keeps the panel on the side it is on: a smaller one
    // would otherwise be thrown back to the side it asked for.
    if (previous && height !== previous) hold(popup.dataset.side as OverlayPlacement);
    previous = height;

    const style = getComputedStyle(popup);
    // The body reaches as far into the popup's padding as the content has of its
    // own, on both sides, so that a focus ring is not cut off.
    const bleed = 2 * parseFloat(getComputedStyle(content).paddingTop);
    const room =
      parseFloat(style.maxHeight) -
      parseFloat(style.paddingTop) -
      parseFloat(style.paddingBottom) +
      bleed;
    // Just short of filling it: Base UI flips a panel that does, and content
    // that grows must scroll where it is, not throw the panel to another side.
    const limit = Math.floor(room) - 2;
    const tooTall = height > limit + 0.5;
    // No taller than can be seen: easing towards more would be over in an instant,
    // and easing back from it would start late and end in a snap.
    body.style.height = tooTall ? `${limit}px` : following ? '' : `${height}px`;
    body.toggleAttribute('data-scrollable', tooTall);
    // Clips what has not got its room yet, while the height eases, and what is
    // fading out of a panel that gets shorter.
    body.toggleAttribute('data-clipped', fade.running || height > body.clientHeight + 1);

    if (!tooTall) {
      // Without this, a panel that gets room again would drop focus on the page.
      if (root.activeElement === body) popup.focus({ preventScroll: true });
      body.removeAttribute('tabindex');
    } else if (!body.hasAttribute('tabindex')) {
      // Keys scroll what has focus, or around it, never a child of it.
      body.tabIndex = 0;
      const active = root.activeElement;
      if (active === popup) body.focus({ preventScroll: true });
      else if (active && content.contains(active)) active.scrollIntoView({ block: 'nearest' });
    }
  };

  // Content that eases its own height, such as a month with another number of
  // weeks, is followed: an easing of the body's would start over on every frame
  // and only begin when the content has arrived. These events come before the
  // content has moved, so the body is not resized under its ResizeObserver.
  const follows = (event: TransitionEvent) => {
    if (event.propertyName !== 'height') return;
    following = changesHeight(content);
    measure();
  };
  const transitions = ['transitionrun', 'transitionend', 'transitioncancel'] as const;
  for (const type of transitions) content.addEventListener(type, follows);

  const findTrigger = () =>
    openTrigger
      ? openTrigger(popup)
      : Array.from(root.querySelectorAll('[aria-controls]')).find(
          (element) => element.getAttribute('aria-controls') === popup.id,
        );

  // A dialog needs a name: without a title or a label it takes its trigger's.
  // A popup with no role must not have one.
  let borrowed: string | undefined;
  const name = () => {
    const current = popup.getAttribute('aria-labelledby');
    if (!popup.hasAttribute('role') || popup.hasAttribute('aria-label')) return;
    if (current && current !== borrowed) return;
    const id = findTrigger()?.id;
    if (!id || id === current) return;
    borrowed = id;
    popup.setAttribute('aria-labelledby', id);
  };

  // Another trigger took over: only that move is animated, as a transition left
  // on would make the popup trail behind a scrolling page.
  let trigger = findTrigger();
  let move = 0;
  const follow = () => {
    const next = findTrigger();
    if (!next || next === trigger) return;
    const moved = trigger !== undefined;
    trigger = next;
    name();
    if (!moved) return;
    // Another trigger has its own room.
    hold(undefined);
    const current = ++move;
    positioner.setAttribute('data-moving', '');
    fade.run();
    const arrive = () => {
      if (current !== move) return;
      const arrow = popup.querySelector(':scope > [data-side]');
      const running = [positioner, arrow].flatMap((element) => element?.getAnimations?.() ?? []);
      if (running.length) {
        // A slide that is cancelled has given way to another: look again.
        const finished = running.map((animation) => animation.finished);
        void Promise.allSettled(finished).then(() => requestAnimationFrame(arrive));
        return;
      }
      positioner.removeAttribute('data-moving');
      measure();
    };
    requestAnimationFrame(arrive);
  };

  // A control that is removed or disabled while it has focus leaves focus on the
  // page, and Firefox and WebKit do not say so: it goes to the panel instead.
  let held = popup.contains(root.activeElement) ? root.activeElement : null;
  const remember = (event: FocusEvent) => {
    held = event.target as Element;
  };
  popup.addEventListener('focusin', remember);
  const controls = new MutationObserver(() => {
    if (!held || (held.isConnected && !held.matches(':disabled'))) return;
    held = null;
    const active = root.activeElement;
    if (!active || active === popup.ownerDocument.body || active.matches(':disabled')) {
      popup.focus({ preventScroll: true });
    }
  });
  controls.observe(content, { childList: true, subtree: true, attributeFilter: ['disabled'] });

  const detach = fade.attach(content, measure);

  // Before Base UI moves focus in, so that long content opens at its top.
  measure();

  const sizes = new ResizeObserver(measure);
  sizes.observe(content);
  // Its height changes on every frame of the easing, and when the window does.
  sizes.observe(body);

  // Base UI writes the room there is on the positioner, and the body does not
  // resize by itself when it gets more.
  const space = new MutationObserver(measure);
  space.observe(positioner, { attributeFilter: ['style'] });

  const triggers = new MutationObserver(follow);
  triggers.observe(popup.ownerDocument.body, {
    subtree: true,
    attributeFilter: ['aria-controls', 'data-popup-open'],
  });
  // Base UI takes the name away when a title goes.
  const names = new MutationObserver(name);
  names.observe(popup, { attributeFilter: ['aria-labelledby', 'aria-label'] });
  // The trigger points at the popup only once both are in the DOM.
  const frame = requestAnimationFrame(() => {
    follow();
    name();
  });

  return () => {
    popup.removeEventListener('focusin', remember);
    for (const type of transitions) content.removeEventListener(type, follows);
    hold(undefined);
    move++;
    detach();
    controls.disconnect();
    sizes.disconnect();
    space.disconnect();
    triggers.disconnect();
    names.disconnect();
    cancelAnimationFrame(frame);
  };
}
