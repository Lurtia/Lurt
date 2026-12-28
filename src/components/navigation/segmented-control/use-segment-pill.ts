'use client';

import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import type { GroupState } from './segment-motion';

/** The radios, and the copies of the ones that are on their way out. */
const segments = '[role=radio], [data-leaving]';

/** Where `element` is inside `container`; offset* ignore transforms. */
function placeOf(element: HTMLElement, container: HTMLElement) {
  let left = 0;
  let top = 0;
  for (let node: HTMLElement | null = element; node && node !== container;) {
    left += node.offsetLeft;
    top += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { left, top, width: element.offsetWidth, height: element.offsetHeight };
}

interface Placed {
  pill: HTMLElement;
  target: HTMLElement;
  glide?: Animation;
  /** Where the glide set out from. */
  from?: Keyframe;
}

/**
 * Keeps the pill on the selected segment.
 *
 * The position is written at once, in the frame the layout changes, so the pill
 * stays with its label while segments join or leave. A new selection glides
 * there on the indicator's duration and curve, and the end of that glide moves
 * with the segment: a CSS transition of the position would start over on every
 * frame of a resize and barely move.
 */
export function useSegmentPill(groupRef: RefObject<HTMLElement | null>, state: GroupState) {
  const pill = useRef<HTMLSpanElement | null>(null);
  const placed = useRef<Placed | null>(null);
  // A control inside a hidden panel measures as nothing: no pill until it shows.
  const [measured, setMeasured] = useState(false);
  const [hidden, setHidden] = useState(true);

  const place = useCallback(() => {
    const group = groupRef.current;
    if (!group) return;
    state.empty = !group.querySelector(segments);
    // No pill in a track nothing shows: it would measure as nothing, or keep a
    // track with no segments from hiding.
    const gone = state.empty || group.offsetWidth === 0;
    if (gone) setMeasured(false);
    const selected = group.querySelector<HTMLElement>('[data-checked]:not([data-leaving])');
    // With nothing else selected it goes out with the segment that is leaving.
    const target = selected ?? group.querySelector<HTMLElement>('[data-checked]');
    setHidden(!selected);
    if (!target) {
      // It fades where it is, and comes back where it is wanted next.
      placed.current = null;
      return;
    }
    const to = placeOf(target, group);
    // A segment that is only now growing in has no width yet, and still a pill.
    if (selected && !gone) setMeasured(true);

    const element = pill.current;
    if (!element) return;
    const box: Keyframe = {
      width: `${to.width}px`,
      height: `${to.height}px`,
      translate: `${to.left}px ${to.top}px`,
    };
    const write = () => Object.assign(element.style, box);
    const last = placed.current?.pill === element ? placed.current : null;
    let { glide, from } = last ?? {};
    if (last && last.target !== target && element.animate && !prefersReducedMotion()) {
      // From where it is seen now, part of the way through a glide or not.
      const { width, height, translate } = getComputedStyle(element);
      from = { width, height, translate };
      glide?.cancel();
      write();
      glide = element.animate([from, box], motionTiming(element, 'base', 'standard'));
    } else {
      write();
      if (glide && glide.playState !== 'finished') {
        (glide.effect as KeyframeEffect).setKeyframes([from!, box]);
      }
    }
    // Nothing selected: forget the spot, so that the next one is not slid to.
    placed.current = selected ? { pill: element, target, glide, from } : null;
  }, [groupRef, state]);

  const pillRef = useCallback(
    (element: HTMLSpanElement | null) => {
      pill.current = element;
      if (element) place();
    },
    [place],
  );

  useLayoutEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    const resize = new ResizeObserver(place);
    // A segment moves when another one changes size, not only when the track does.
    const watch = () => {
      for (const node of [group, ...group.querySelectorAll(segments)]) {
        resize.observe(node, { box: 'border-box' });
      }
    };
    const mutation = new MutationObserver((records) => {
      if (records.every((record) => record.target === pill.current)) return;
      watch();
      place();
    });
    watch();
    place();
    mutation.observe(group, { subtree: true, childList: true, attributes: true });
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, [groupRef, place]);

  return { pillRef, measured, hidden };
}
