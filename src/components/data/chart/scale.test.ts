import { describe, expect, it } from 'vitest';

import { along, axis, formatNumber, percent } from './scale';

describe('axis', () => {
  it('takes a series too long to spread into Math.min', () => {
    const values = Array.from({ length: 200_000 }, (_, index) => index % 1000);
    expect(axis(values).ticks.at(-1)).toBe(1000);
  });

  it('takes about four round steps from zero', () => {
    expect(axis([28, 34, 48]).ticks).toEqual([0, 15, 30, 45, 60]);
    expect(axis([220, 910, 180]).ticks).toEqual([0, 250, 500, 750, 1000]);
  });

  it('gives whole values whole ticks', () => {
    expect(axis([1, 3]).ticks).toEqual([0, 1, 2, 3]);
    expect(axis([0.2, 0.9]).ticks).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it('goes below zero for losses', () => {
    const { min, max, ticks } = axis([14, -12]);
    expect([min, max]).toEqual([-16, 16]);
    expect(ticks).toContain(0);
  });

  it('has room around nothing, zeroes and a single value', () => {
    expect(axis([]).max).toBeGreaterThan(axis([]).min);
    expect(axis([0, 0]).max).toBeGreaterThan(0);
    const one = axis([5], { zero: false });
    expect(one.min).toBeLessThan(5);
    expect(one.max).toBeGreaterThan(5);
  });

  it('can leave zero out', () => {
    expect(axis([230, 310], { zero: false }).min).toBeGreaterThan(0);
  });

  it('writes numbers, places and percentages', () => {
    expect(formatNumber(12480)).toBe('12,480');
    expect(along(15, { min: 0, max: 60 })).toBe(0.25);
    expect(percent(1 / 3)).toBe('33.3333333333%');
  });
});
