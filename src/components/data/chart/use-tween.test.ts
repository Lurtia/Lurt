import { describe, expect, it } from 'vitest';

import { areaPath, linePath, pair, type PathPoint } from './use-tween';

const point = (key: string, x: number, y: number, move = false): PathPoint => ({
  key,
  x,
  y,
  move,
});

describe('line shapes', () => {
  const points = [point('a', 0, 10, true), point('b', 50, 20), point('c', 100, 5, true)];

  it('starts again after a gap, and closes each run down to the baseline', () => {
    expect(linePath(points)).toBe('M 0 10 L 50 20 M 100 5');
    expect(areaPath(100)(points)).toBe(
      'M 0 100 L 0 10 L 50 20 L 50 100 Z M 100 100 L 100 5 L 100 100 Z',
    );
  });

  it('grows a new point out of the one before it', () => {
    const pairs = pair(points.slice(0, 2), points, 100);
    expect(pairs[2]!.from).toMatchObject({ x: 50, y: 20 });
    expect(pairs[2]!.to).toEqual(points[2]);
  });

  it('folds a point that goes onto the one that stays', () => {
    const pairs = pair(points, points.slice(0, 2), 100);
    expect(pairs.map((each) => each.to.key)).toEqual(['a', 'b', 'c']);
    expect(pairs[2]!.to).toMatchObject({ x: 50, y: 20 });
  });

  it('grows from the baseline when nothing was there', () => {
    expect(pair([], points, 100).map((each) => each.from.y)).toEqual([100, 100, 100]);
  });
});
