'use client';

// SVG paths cannot be transitioned in every browser, so a line is moved from one
// shape to the next here, on the clock of an animation with the motion tokens.

import { useLayoutEffect, useRef, useState } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

export interface PathPoint {
  /** Follows the point when the data changes. */
  key: string;
  x: number;
  y: number;
  /** A gap comes before it: the line starts again. */
  move: boolean;
}

/** Where a point comes from, or goes to: the nearest one that is in both. */
function neighbour(
  points: readonly PathPoint[],
  index: number,
  other: ReadonlyMap<string, PathPoint>,
) {
  for (let at = index - 1; at >= 0; at -= 1) {
    const found = other.get(points[at]!.key);
    if (found) return found;
  }
  for (let at = index + 1; at < points.length; at += 1) {
    const found = other.get(points[at]!.key);
    if (found) return found;
  }
  return undefined;
}

/** Each point of either shape, where it starts and where it ends. */
export function pair(from: readonly PathPoint[], to: readonly PathPoint[], baseline: number) {
  const was = new Map(from.map((point) => [point.key, point]));
  const will = new Map(to.map((point) => [point.key, point]));
  const pairs = to.map((point, index) => {
    const start = was.get(point.key) ?? neighbour(to, index, was) ?? { ...point, y: baseline };
    return { from: { ...point, x: start.x, y: start.y }, to: point };
  });
  // Those that go fold onto what stays, from their own place in the line.
  from.forEach((point, index) => {
    if (will.has(point.key)) return;
    const target = neighbour(from, index, will) ?? { ...point, y: baseline };
    const after = from[index - 1]?.key;
    const place = pairs.findIndex((each) => each.to.key === after) + 1;
    pairs.splice(place, 0, { from: point, to: { ...point, x: target.x, y: target.y } });
  });
  return pairs;
}

const between = (a: number, b: number, progress: number) => a + (b - a) * progress;

/**
 * Keeps the `d` of a path on `draw(points)`, easing from one shape to the next.
 * Give the path the returned `ref` and `d`.
 */
export function useTweenedPath(
  points: readonly PathPoint[],
  draw: (points: readonly PathPoint[]) => string,
  baseline: number,
) {
  const ref = useRef<SVGPathElement>(null);
  const target = draw(points);
  // What React renders, once: after that the path is set here.
  const [first] = useState(target);
  const drawn = useRef(points);

  useLayoutEffect(() => {
    const path = ref.current;
    if (!path) return;
    const finish = () => {
      drawn.current = points;
      path.setAttribute('d', target);
    };
    if (
      draw(drawn.current) === target ||
      typeof path.animate !== 'function' ||
      prefersReducedMotion()
    ) {
      finish();
      return;
    }
    const pairs = pair(drawn.current, points, baseline);
    const clock = path.animate([{ opacity: 1 }, { opacity: 1 }], {
      ...motionTiming(path, 'base', 'standard'),
      fill: 'forwards',
    });
    let frame = 0;
    const step = () => {
      const progress =
        clock.playState === 'finished' ? 1 : (clock.effect?.getComputedTiming().progress ?? 1);
      if (progress >= 1) {
        finish();
        clock.cancel();
        return;
      }
      drawn.current = pairs.map(({ from, to }) => ({
        ...to,
        x: between(from.x, to.x, progress),
        y: between(from.y, to.y, progress),
      }));
      path.setAttribute('d', draw(drawn.current));
      frame = requestAnimationFrame(step);
    };
    step();
    return () => {
      cancelAnimationFrame(frame);
      clock.cancel();
    };
  }, [target]);

  return { ref, d: first };
}

const round = (value: number) => Math.round(value * 1000) / 1000;
const at = (x: number, y: number) => `${round(x)} ${round(y)}`;

/** The runs of points that no gap divides. */
function runs(points: readonly PathPoint[]) {
  const all: PathPoint[][] = [];
  for (const point of points) {
    if (point.move || all.length === 0) all.push([point]);
    else all.at(-1)!.push(point);
  }
  return all;
}

export const linePath = (points: readonly PathPoint[]) =>
  runs(points)
    .map((run) => `M ${run.map((point) => at(point.x, point.y)).join(' L ')}`)
    .join(' ');

/** The area between the line and the baseline. */
export const areaPath = (baseline: number) => (points: readonly PathPoint[]) =>
  runs(points)
    .map((run) => {
      const line = run.map((point) => at(point.x, point.y)).join(' L ');
      return `M ${at(run[0]!.x, baseline)} L ${line} L ${at(run.at(-1)!.x, baseline)} Z`;
    })
    .join(' ');
