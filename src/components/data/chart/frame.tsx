'use client';

import type { ComponentProps, ReactNode, Ref } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { ChartLegend, type LegendItem } from './legend';
import { ChartTable, type ChartTableProps } from './table';
import { ChartTooltip, type TooltipPoint } from './tooltip';
import type { ChartCursor } from './use-chart-cursor';

export interface ChartFrameProps extends Omit<ComponentProps<'div'>, 'children'> {
  height: number;
  empty: boolean;
  emptyLabel: ReactNode;
  legendLabel: string;
  legend: LegendItem[];
  cursor: ChartCursor;
  /** Reads out the point of the cursor. */
  valueText: string;
  tooltip: TooltipPoint | null;
  plot: HTMLElement | null;
  plotRef: Ref<HTMLDivElement>;
  table: Pick<ChartTableProps, 'columns' | 'rows' | 'note'>;
  /** The drawing: screen readers are told about it in words. */
  children: ReactNode;
}

/**
 * What every chart is made of: the legend, the plot, which is a slider over the
 * points, the tooltip and a table of the values.
 */
export function ChartFrame({
  height,
  empty,
  emptyLabel,
  legendLabel,
  legend,
  cursor,
  valueText,
  tooltip,
  plot,
  plotRef,
  table,
  children,
  className,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ...props
}: ChartFrameProps) {
  const name = {
    'aria-label': labelledBy ? label : (label ?? 'Chart'),
    'aria-labelledby': labelledBy,
  };
  const { ref, ...slider } = cursor.props;
  return (
    <div data-slot="chart" {...props} className={cn('flex w-full min-w-0 flex-col', className)}>
      <ChartLegend items={legend} label={legendLabel} />
      <div className="relative">
        {/* The size is read off this box, the slider fills it. */}
        <div ref={plotRef} className="chart-size relative w-full" style={{ height }}>
          <div
            ref={ref}
            data-slot="chart-plot"
            {...name}
            aria-describedby={describedBy}
            {...(empty
              ? // Still focusable, so that the focus stays when the values go.
                { role: 'group', tabIndex: -1 }
              : { ...slider, 'aria-valuetext': valueText })}
            className={cn(
              'motion-state absolute inset-0 touch-pan-y rounded-lg',
              'outline-hidden focus-visible:shadow-focus-accent',
            )}
          >
            {/* What leaves or grows while the plot changes size stays inside it. */}
            <div aria-hidden className="absolute inset-0 [clip-path:inset(-8px_-24px_0)]">
              {children}
            </div>
            <Presence present={empty}>
              <div className="motion-fade absolute inset-0 flex items-center justify-center p-4 text-center text-body-sm text-text-muted">
                {emptyLabel}
              </div>
            </Presence>
          </div>
        </div>
        <ChartTooltip point={tooltip} plot={plot} />
      </div>
      <ChartTable {...table} aria-label={name['aria-label']} aria-labelledby={labelledBy} />
    </div>
  );
}
