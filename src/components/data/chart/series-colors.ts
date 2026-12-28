'use client';

import { useState, type CSSProperties } from 'react';

import type { ChartSeries } from './types';

const colors = ['var(--lurt-chart-1)', 'var(--lurt-chart-2)', 'var(--lurt-chart-3)'];
// Forced colours have few inks: a line also takes a dash, see the data styles.
const forced = ['CanvasText', 'Highlight', 'GrayText'];

export interface PaintedSeries extends ChartSeries {
  /** Which of the fixed colours it holds, from 0. */
  slot: number;
  /** Sets the colour the `chart-*` utilities draw with. */
  style: CSSProperties;
}

/** Gives every key a slot of its own. The same map comes back if nothing changed. */
function assign(slots: ReadonlyMap<string, number>, series: readonly ChartSeries[]) {
  const next = new Map(slots);
  const taken = new Set<number>();
  const rest: string[] = [];
  for (const { key } of series) {
    const slot = next.get(key);
    if (slot === undefined || taken.has(slot)) rest.push(key);
    else taken.add(slot);
  }
  for (const key of rest) {
    let slot = 0;
    while (taken.has(slot)) slot += 1;
    taken.add(slot);
    next.set(key, slot);
  }
  return rest.length ? next : slots;
}

export function paint(slot: number, color?: string): CSSProperties {
  return {
    '--chart-color': color ?? colors[slot] ?? 'var(--lurt-text-muted)',
    '--chart-forced': forced[slot] ?? 'CanvasText',
  } as CSSProperties;
}

/** The series with their colours, which follow them and not their place. */
export function useSeriesColors(series: readonly ChartSeries[]): PaintedSeries[] {
  const [slots, setSlots] = useState(() => assign(new Map(), series));
  const next = assign(slots, series);
  if (next !== slots) setSlots(next);
  return series.map((each) => {
    const slot = next.get(each.key)!;
    return { ...each, slot, style: paint(slot, each.color) };
  });
}
