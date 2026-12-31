'use client';

import { Marks } from './marks';
import type { PaintedSeries } from './series-colors';

export type LegendShape = 'dot' | 'line' | 'dashed';

export interface LegendItem extends PaintedSeries {
  shape: LegendShape;
}

const shapes: Record<LegendShape, string> = {
  dot: 'chart-mark size-2',
  line: 'chart-mark h-1 w-4',
  dashed: 'chart-mark chart-dashes h-1 w-4',
};

/**
 * Which colour is which. One series needs no legend: the chart's name says what
 * it shows. It folds open with the second series, and shut again.
 */
export function ChartLegend({ items, label }: { items: LegendItem[]; label: string }) {
  const open = items.length > 1;
  return (
    <div className="chart-reveal shrink-0" data-open={open ? '' : undefined} inert={!open}>
      <div className="min-h-0 overflow-clip">
        <ul aria-label={label} className="flex flex-wrap gap-y-1 pb-4">
          <Marks>
            {items.map((item) => (
              <li key={item.key} className="chart-legend-item">
                <span className="flex min-w-0 items-center gap-2 overflow-clip">
                  <span
                    aria-hidden
                    className={`shrink-0 rounded-full ${shapes[item.shape]}`}
                    style={item.style}
                  />
                  <span className="whitespace-nowrap text-body-xs-medium text-text-muted">
                    {item.label}
                  </span>
                </span>
              </li>
            ))}
          </Marks>
        </ul>
      </div>
    </div>
  );
}
