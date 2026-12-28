import { describe, expect, it } from 'vitest';

import { heightOf, indexAt, offsetsOf, rangeOf, scrollToShow } from './windowing';

const offsets = offsetsOf(10, (index) => (index === 2 ? 100 : 40), 2);

describe('windowing', () => {
  it('places each row under the one before it, with the gap between', () => {
    expect([...offsets.slice(0, 5)]).toEqual([0, 42, 84, 186, 228]);
    expect(heightOf(offsets, 2)).toBe(478);
    expect(
      heightOf(
        offsetsOf(0, () => 40, 2),
        2,
      ),
    ).toBe(0);
  });

  it('finds the row at a place', () => {
    expect(indexAt(offsets, -5)).toBe(0);
    expect(indexAt(offsets, 41)).toBe(0);
    expect(indexAt(offsets, 42)).toBe(1);
    expect(indexAt(offsets, 185)).toBe(2);
    expect(indexAt(offsets, 9999)).toBe(9);
  });

  it('draws the rows in view and a few beyond them', () => {
    expect(rangeOf(offsets, 90, 100, 0)).toEqual([2, 3]);
    expect(rangeOf(offsets, 90, 100, 2)).toEqual([0, 5]);
    expect(rangeOf(offsets, 400, 100, 20)).toEqual([0, 9]);
    expect(
      rangeOf(
        offsetsOf(0, () => 40, 2),
        0,
        100,
        2,
      ),
    ).toEqual([0, -1]);
  });

  it('scrolls only as far as it takes, clear of what covers the top', () => {
    const view = { scroll: 100, height: 200, covered: 40 };
    const row = (top: number, size = 40) => ({ top, size });
    expect(scrollToShow(row(180), view, 'auto')).toBe(100);
    expect(scrollToShow(row(120), view, 'auto')).toBe(80);
    expect(scrollToShow(row(400), view, 'auto')).toBe(240);
    // Too tall to fit: from its start.
    expect(scrollToShow(row(400, 500), view, 'auto')).toBe(360);
    expect(scrollToShow(row(400), view, 'start')).toBe(360);
    expect(scrollToShow(row(400), view, 'end')).toBe(240);
    expect(scrollToShow(row(400), view, 'center')).toBe(300);
  });
});
