'use client';

import { useCallback, useContext, useLayoutEffect, useState } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { Presence } from '../../../lib/presence';
import { useLoadingAnnouncement } from '../button/use-loading-announcement';
import { InField } from './in-field';

/**
 * Whether a control is loading, by its own prop or else by the `Field` around
 * it, and what to announce: nothing where the field's message already says it.
 */
export function useFieldLoading(loading: boolean | undefined, label: string | undefined) {
  const field = useContext(InField);
  return {
    loading: loading ?? field?.loading ?? false,
    loadingLabel: label ?? (field?.said ? '' : 'Loading'),
  };
}

/** 24px from the outer edge, less the border of the field. */
const inset = 23;
/** Where tags leave less room than this, the line gives up some of its inset. */
const shortest = 32;
const least = 11;

interface Span {
  left: number;
  right: number;
}

/** How far a slide, such as that of tags closing up, draws `element` from its place. */
function slide(element: HTMLElement, box: HTMLElement) {
  let by = 0;
  for (let at = element; at !== box; at = at.parentElement!) {
    by += parseFloat(getComputedStyle(at).translate) || 0;
  }
  return by;
}

/**
 * How far in from each end the line stays so as to be under the text alone, or
 * nothing where the field is not rendered.
 */
function around(line: HTMLElement, area: string): Span | null {
  const box = line.parentElement!;
  const text = box.querySelector<HTMLElement>(area);
  if (!text || !box.offsetWidth) return null;
  // A wrapped field has its tags above the line.
  if (box.hasAttribute('data-wrapped')) return { left: inset, right: inset };
  const outer = box.getBoundingClientRect();
  const inner = text.getBoundingClientRect();
  // A dialog that is still growing scales both.
  const scale = outer.width / box.offsetWidth || 1;
  const style = getComputedStyle(text);
  // Where the text is going to be: the line makes its own way there.
  const by = slide(text, box);
  const start =
    (inner.left - outer.left) / scale - by - box.clientLeft + parseFloat(style.paddingLeft);
  const end =
    (outer.right - inner.right) / scale + by - box.clientLeft + parseFloat(style.paddingRight);
  let left = Math.max(inset, start);
  let right = Math.max(inset, end);
  const missing = () => Math.max(shortest - (box.clientWidth - left - right), 0);
  right = Math.max(right - missing(), Math.min(right, Math.max(end, least)));
  left = Math.max(left - missing(), Math.min(left, Math.max(start, least)));
  return { left, right };
}

/**
 * Keeps the line between the addons or tags beside `area`, frame by frame:
 * nothing says when one of them has moved. An addon folds, and the line keeps up
 * with it. Tags jump to their new place and slide there (`slides`): the line
 * eases after them.
 */
function useTextArea(line: HTMLElement | null, area: string | undefined, slides: boolean) {
  useLayoutEffect(() => {
    if (!line || !area) return;
    let frame = 0;
    let applied: Span | undefined;
    // An animation, so that it keeps time with the slides.
    let way: Animation | undefined;
    const follow = () => {
      frame = requestAnimationFrame(follow);
      const next = around(line, area);
      // A slide leaves a trace of rounding in every frame: that is not a move.
      if (
        !next ||
        (applied &&
          Math.abs(next.left - applied.left) < 0.1 &&
          Math.abs(next.right - applied.right) < 0.1)
      ) {
        return;
      }
      const to = { left: `${next.left}px`, right: `${next.right}px` };
      if (slides && applied && !prefersReducedMotion() && typeof line.animate === 'function') {
        // From where it is drawn, also in the middle of an earlier way.
        const { left, right } = getComputedStyle(line);
        way?.cancel();
        way = line.animate([{ left, right }, to], motionTiming(line, 'base', 'standard'));
      }
      applied = next;
      Object.assign(line.style, to);
    };
    follow();
    return () => {
      cancelAnimationFrame(frame);
      way?.cancel();
    };
  }, [line, area, slides]);
}

export interface LoadingLineProps {
  loading: boolean;
  /** Said once when loading starts. An empty string says nothing. */
  label: string;
  /**
   * Selects the text area inside the box, where addons or tags share the strip
   * the line is in.
   */
  area?: string | undefined;
  /** What is beside the area jumps to its new place and slides there, as tags do. */
  slides?: boolean;
}

/**
 * The line along the bottom of a field that is loading. It goes inside the box
 * that draws the field's border, which must be positioned, and it lets every
 * click through. Mark the control itself `aria-busy`.
 */
export function LoadingLine({ loading, label, area, slides = false }: LoadingLineProps) {
  const anchor = useLoadingAnnouncement(loading, label);
  const [line, setLine] = useState<HTMLSpanElement | null>(null);
  const attach = useCallback(
    (element: HTMLSpanElement | null) => {
      anchor.current = element;
      setLine(element);
    },
    [anchor],
  );
  useTextArea(line, area, slides);

  return (
    <Presence present={loading}>
      <span ref={attach} aria-hidden data-field-loading="" className="field-loading motion-fade">
        <span />
      </span>
    </Presence>
  );
}
