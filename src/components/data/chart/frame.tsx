'use client';

import type { ComponentProps, ReactNode, Ref } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { ChartLegend, type LegendItem } from './legend';
import { ChartTable, type ChartTableProps } from './table';
import { ChartTooltip, type TooltipPoint } from './tooltip';
import type { ChartCursor } from './use-chart-cursor';

/** The least a plot that fills its container gets, in px. */
const floor = 120;

export interface ChartFrameProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The height of the plot, or what it asks for where it fills its container. */
  height: number;
  /** The chart takes the height of its container. */
  fill: boolean;
  /** The least a filling plot gets. @default 120 */
  minHeight?: number | undefined;
  empty: boolean;
  emptyMessage: ReactNode;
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
  fill,
  minHeight = floor,
  empty,
  emptyMessage,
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
    <div
      data-slot="chart"
      {...props}
      className={cn('flex w-full min-w-0 flex-col', fill && 'h-full min-h-0', className)}
    >
      <ChartLegend items={legend} label={legendLabel} />
      <div
        className={cn('relative', fill && 'flex-auto')}
        // What is in it is out of the flow, so its size never follows the drawing.
        style={fill ? { flexBasis: height, minHeight } : undefined}
      >
        {/* The size is read off this box, the slider fills it. A height that
            follows the container is not eased: it would trail behind. */}
        <div
          ref={plotRef}
          className={fill ? 'absolute inset-0' : 'chart-size relative w-full'}
          style={fill ? undefined : { height }}
        >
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
                {emptyMessage}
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
