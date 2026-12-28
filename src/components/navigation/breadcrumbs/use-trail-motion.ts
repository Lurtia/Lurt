'use client';

import { useLayoutEffect, type RefObject } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/** Where an element is in the trail: from its inline start and its top. */
interface Place {
  start: number;
  top: number;
  width: number;
  height: number;
}

/** A pill on its way from one size to another. */
interface Stretch {
  animation: Animation;
  /** Holds the label at its final width meanwhile, so that it does not rewrap. */
  hold?: Animation;
  from: { width: number; height: number };
  to: { width: number; height: number };
}

const running = (animation?: Animation) =>
  animation !== undefined && animation.playState !== 'idle' && animation.playState !== 'finished';

const focusable = 'a[href], button, [tabindex]';

const same = (a: number, b: number) => Math.abs(a - b) <= 0.5;

/** The laid out size, in fractions of a pixel and whatever scales an ancestor. */
function sizeOf(element: HTMLElement) {
  const { width, height } = getComputedStyle(element);
  return { width: parseFloat(width) || 0, height: parseFloat(height) || 0 };
}

/**
 * Moves a trail from one path to the next. Crumbs take their final place at
 * once and fade; this eases what a fade cannot: the size of the trail and of a
 * pill whose label changes, and the crumbs that shift along the trail or onto
 * another line. It takes leaving crumbs out of the layout, and keeps focus from
 * falling to the page when the focused crumb goes away.
 */
export function useTrailMotion(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const box = ref.current;
    const list = box?.querySelector<HTMLOListElement>(':scope > ol');
    if (!box || !list) return;

    const items = () => Array.from(list.querySelectorAll<HTMLLIElement>(':scope > li'));
    // Each crumb's separator and pill, which move apart from each other.
    const parts = () => Array.from(list.querySelectorAll<HTMLElement>(':scope > li > div > *'));

    const places = new WeakMap<Element, Place>();
    // What the hook took out of the layout, and so may put back.
    const lifted = new WeakSet<Element>();
    const slides = new Map<HTMLElement, Animation>();
    // Pills easing to a new size of their own, such as a title that arrived.
    const stretches = new Map<HTMLElement, Stretch>();
    let resizes: Animation[] = [];
    let size = sizeOf(box);
    // Where the running resize set out from.
    let origin = size;

    const direction = () => (getComputedStyle(list).direction === 'rtl' ? -1 : 1);

    /** How far a running slide draws an element from where the layout has it. */
    const slideOf = (element: Element) => {
      // Empty where there is no layout, as in jsdom.
      const [x = '', y = ''] = (getComputedStyle(element).translate || '').split(' ');
      return { x: parseFloat(x) || 0, y: parseFloat(y) || 0 };
    };

    const place = (element: Element): Place => {
      const outer = list.getBoundingClientRect();
      const inner = element.getBoundingClientRect();
      const slide = slideOf(element);
      const start = direction() < 0 ? outer.right - inner.right : inner.left - outer.left;
      // Rects are as drawn: a dialog that is still growing in, or a scaled
      // preview, would have crumbs kept and slid at the wrong size.
      const laidOut = sizeOf(list);
      const scaleX = outer.width / laidOut.width || 1;
      const scaleY = outer.height / laidOut.height || 1;
      return {
        start: start / scaleX - slide.x * direction(),
        top: (inner.top - outer.top) / scaleY - slide.y,
        width: inner.width / scaleX,
        height: inner.height / scaleY,
      };
    };

    /** Whether a crumb, or what holds the element, is on its way out. */
    const isLeaving = (element: Element) => {
      const leaving = element.closest('[data-ending-style]');
      return leaving !== null && list.contains(leaving);
    };

    const record = () => {
      size = sizeOf(box);
      for (const element of [...items(), ...parts()]) {
        if (!isLeaving(element)) places.set(element, place(element));
      }
    };

    const busy = () =>
      [...resizes, ...Array.from(stretches.values(), (stretch) => stretch.animation)].some(running);
    const stopStretches = () => {
      for (const { animation, hold } of stretches.values()) {
        animation.cancel();
        hold?.cancel();
      }
    };
    // Wrapping changes with the room there is, without a change to the crumbs.
    // A trail that is not shown has no places: what was last seen is kept, and
    // nothing moves from it when it is shown again with another path.
    const hidden = () => box.checkVisibility?.() === false;
    let unseen = hidden();
    const observer = new ResizeObserver(() => {
      if (hidden()) unseen = true;
      else if (!busy()) {
        unseen = false;
        record();
      }
    });
    observer.observe(box, { box: 'border-box' });

    // The crumb that last had focus, kept while it is removed or made inert.
    let focused: { element: HTMLElement; item: HTMLElement | null } | null = null;
    const onFocusIn = (event: FocusEvent) => {
      const element = event.target as HTMLElement;
      focused = { element, item: element.closest('li') };
    };
    const onFocusOut = (event: FocusEvent) => {
      const element = event.target as HTMLElement;
      // Kept when the crumb going away, or losing what made it focusable,
      // caused the blur. Looked at afterwards: an element that React is about
      // to remove blurs while it is still in place.
      queueMicrotask(() => {
        const stayed = element.isConnected && element.matches(focusable);
        if (stayed && !isLeaving(element) && focused?.element === element) {
          if (element.ownerDocument.activeElement !== element) focused = null;
        }
      });
    };
    box.addEventListener('focusin', onFocusIn);
    box.addEventListener('focusout', onFocusOut);

    const keepFocus = () => {
      if (!focused) return;
      const { element, item } = focused;
      const gone = !element.isConnected || isLeaving(element);
      const unfocusable = !gone && !element.matches(focusable);
      const active = element.ownerDocument.activeElement;
      if (!(gone || unfocusable) || (active !== element && active !== element.ownerDocument.body)) {
        return;
      }
      // The same crumb if it stayed, else the current one, else the last.
      const stayed = items().filter((li) => !li.hasAttribute('data-ending-style'));
      const crumb =
        stayed.find((li) => li === item) ??
        stayed.find((li) => li.querySelector('[aria-current]')) ??
        stayed.at(-1);
      // With no crumbs left, the landmark holds the focus.
      const target =
        crumb?.querySelector<HTMLElement>(':scope > div > :last-child') ?? box.parentElement;
      if (!target) return;
      if (!target.matches(focusable)) {
        target.tabIndex = -1;
        target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
      }
      target.focus({ preventScroll: true });
    };

    // Runs after React has changed the crumbs and before the browser paints.
    const mutations = new MutationObserver(() => {
      // A leaving crumb, or the separator of one that now starts the trail,
      // fades where it was and no longer takes up room.
      for (const item of [...items(), ...parts()]) {
        const at = places.get(item);
        // Not `inert`, which a caller may set on a pill for good.
        const leaving = item.hasAttribute('data-ending-style');
        if (leaving && at) {
          lifted.add(item);
          item.style.position = 'absolute';
          item.style.insetInlineStart = `${at.start}px`;
          item.style.top = `${at.top}px`;
          // Kept, or it would rewrap as the trail narrows around it.
          item.style.width = `${at.width}px`;
          item.style.maxWidth = 'none';
        } else if (!leaving && lifted.delete(item)) {
          item.removeAttribute('style');
        }
      }
      keepFocus();

      // To measure the new layout, stop a running resize and note where it was.
      const [last] = resizes;
      const resizing = running(last);
      const drawn = resizing ? sizeOf(box) : size;
      const elapsed = resizing ? last!.currentTime : null;
      const target = size;
      for (const animation of resizes) animation.cancel();
      resizes = [];

      const before = new Map(parts().map((element) => [element, places.get(element)]));
      const stretched = new Map(
        Array.from(stretches)
          .filter(([, stretch]) => running(stretch.animation))
          .map(([element, stretch]) => [
            element,
            { ...stretch, drawn: sizeOf(element), elapsed: stretch.animation.currentTime },
          ]),
      );
      stopStretches();
      stretches.clear();
      if (hidden()) {
        unseen = true;
        return;
      }
      record();
      const wasUnseen = unseen;
      unseen = false;
      if (wasUnseen || typeof box.animate !== 'function') return;

      // The last crumb leaving is an exit, over when the crumbs are.
      const emptied = items().every((li) => li.hasAttribute('data-ending-style'));
      if (prefersReducedMotion()) {
        // Nothing resizes, so an emptied trail holds its size while it fades.
        if (emptied && drawn.width && drawn.height) {
          const still = { width: `${drawn.width}px`, height: `${drawn.height}px` };
          resizes = [box.animate([still, still], motionTiming(box, 'quick', 'standard'))];
        }
        return;
      }

      const timing = motionTiming(box, 'base', 'standard');
      // Heading where it already was, the trail keeps its course; otherwise it
      // turns from what is on screen.
      const onCourse = resizing && same(size.width, target.width) && same(size.height, target.height);
      const from = onCourse ? origin : drawn;
      if (!same(from.width, size.width) || !same(from.height, size.height)) {
        const frame = ({ width, height }: typeof size) => ({
          width: `${width}px`,
          height: `${height}px`,
          maxWidth: 'none',
          overflow: 'clip',
        });
        // The list keeps its final width, so that nothing rewraps on the way.
        // Rounded up: a fraction short of the crumbs would wrap the last one.
        const width = `${Math.ceil(sizeOf(list).width)}px`;
        const still = { width, minWidth: width };
        const boxTiming = emptied ? motionTiming(box, 'fast', 'exit') : timing;
        resizes = [
          box.animate([frame(from), frame(size)], boxTiming),
          list.animate([still, still], boxTiming),
        ];
        if (onCourse) for (const animation of resizes) animation.currentTime = elapsed;
        origin = from;
      }

      for (const [element, was] of before) {
        const now = places.get(element);
        if (!was || !now || isLeaving(element)) continue;

        // A pill whose label changed eases to its size. The margins keep the
        // room it takes at the final one, so no line rewraps on the way. A
        // label that is not text eases its width only where it ends on one
        // line, or it would rewrap on every frame.
        const last = stretched.get(element);
        const onWay = last && same(last.to.width, now.width) && same(last.to.height, now.height);
        const start = last ? (onWay ? last.from : last.drawn) : was;
        const label = element.querySelector<HTMLElement>(':scope > [data-crumb-label]');
        const wider = (label || now.height <= 36) && !same(start.width, now.width);
        const taller = !same(start.height, now.height);
        if (wider || taller) {
          const frame = ({ width, height }: Stretch['to']) => ({
            ...(wider && {
              width: `${width}px`,
              minWidth: `${width}px`,
              marginInlineEnd: `${now.width - width}px`,
              justifyContent: 'flex-start',
              whiteSpace: 'nowrap',
            }),
            ...(taller && {
              height: `${height}px`,
              minHeight: `${height}px`,
              marginBottom: `${now.height - height}px`,
            }),
            overflow: 'clip',
          });
          const to = { width: now.width, height: now.height };
          let hold: Animation | undefined;
          if (wider && label) {
            const width = `${sizeOf(label).width}px`;
            const still = { width, minWidth: width, flexShrink: 0 };
            hold = label.animate([still, still], timing);
          }
          const animation = element.animate([frame(start), frame(to)], timing);
          if (onWay) {
            animation.currentTime = last.elapsed;
            if (hold) hold.currentTime = last.elapsed;
          }
          stretches.set(element, { animation, hold, from: start, to });
        }

        // Where the layout has not moved it, a running slide carries on.
        if (same(was.start, now.start) && same(was.top, now.top)) continue;
        const slide = slides.get(element);
        const offset = running(slide) ? slideOf(element) : { x: 0, y: 0 };
        slide?.cancel();
        const x = (was.start - now.start) * direction() + offset.x;
        const y = was.top - now.top + offset.y;
        const keyframes = [{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }];
        slides.set(element, element.animate(keyframes, timing));
      }
    });
    record();
    mutations.observe(list, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['inert', 'href'],
    });

    return () => {
      mutations.disconnect();
      observer.disconnect();
      box.removeEventListener('focusin', onFocusIn);
      box.removeEventListener('focusout', onFocusOut);
      for (const animation of [...resizes, ...slides.values()]) animation.cancel();
      stopStretches();
    };
  }, [ref]);
}
