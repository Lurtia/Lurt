'use client';

import { cn } from '../../../lib/cn';
import { BottomLabels, gutterFor, References, ValueAxis } from './axes';
import { ChartFrame } from './frame';
import { Marks } from './marks';
import { along, axis, extent, formatNumber, isValue, percent } from './scale';
import { useSeriesColors } from './series-colors';
import { TooltipRows, type TooltipPoint } from './tooltip';
import type { ChartBaseProps, ChartReference, ChartSeries } from './types';
import { useChartCursor } from './use-chart-cursor';
import { useSize } from './use-size';

export interface ScatterPoint {
  /** Follows the point when the data changes. */
  key: string;
  x: number;
  y: number;
  /** Names the point in the tooltip and the table. */
  label: string;
  /** The `key` of its series, when there are series. */
  series?: string;
}

export interface ScatterChartProps extends ChartBaseProps {
  /**
   * A dot each. `activeIndex` counts in this array; the arrow keys walk the dots
   * from left to right.
   */
  points: readonly ScatterPoint[];
  /** The kinds of point, each in a colour of its own. */
  series?: readonly ChartSeries[];
  /** Horizontal lines, such as a median and a percentile of y. */
  references?: readonly ChartReference[];
  /** What x is, in the tooltip and the table. @default 'X' */
  xLabel?: string;
  /** What y is. @default 'Y' */
  yLabel?: string;
  /** Names the column of the points in the table. @default 'Point' */
  pointLabel?: string;
  /** Names the column of the series in the table, shown with two or more. @default 'Series' */
  seriesLabel?: string;
  /** Writes an x value, such as a date from a timestamp. */
  formatX?: (value: number) => string;
  /** The x values to name under the plot, instead of round ones. */
  xTicks?: readonly number[];
  /** The value axis starts at zero. @default true */
  zero?: boolean;
  /** A dot was clicked, or picked with Enter or Space. */
  onSelect?: (point: ScatterPoint, index: number) => void;
}

const top = 8;
const bottom = 24;
const inset = 12;

/**
 * How two measures of many things relate. Point at it, tap it or focus it and
 * use the arrow keys to read the dots one by one. Name it with `aria-label` or
 * `aria-labelledby`.
 */
export function ScatterChart({
  points,
  series,
  references = [],
  xLabel = 'X',
  yLabel = 'Y',
  pointLabel = 'Point',
  seriesLabel = 'Series',
  formatX = formatNumber,
  xTicks,
  zero = true,
  height: heightProp = 240,
  formatValue = formatNumber,
  formatTick = formatValue,
  emptyMessage = 'No data',
  legendLabel = 'Legend',
  activeIndex,
  defaultActiveIndex,
  onActiveIndexChange,
  onSelect,
  ...props
}: ScatterChartProps) {
  const painted = useSeriesColors(series ?? [{ key: '', label: yLabel }]);
  const [plotRef, size, plot] = useSize<HTMLDivElement>();
  const many = painted.length > 1;
  const fill = heightProp === 'fill';
  const height = fill ? 240 : heightProp;
  // What the plot measures, once it has, where it follows its container.
  const drawnHeight = (fill && size.height) || height;

  // By place in `points`, those that can be drawn, from left to right.
  const order = points
    .map((point, index) => ({ point, index }))
    .filter(({ point }) => isValue(point.x) && isValue(point.y))
    .sort((a, b) => a.point.x - b.point.x || a.point.y - b.point.y)
    .map(({ index }) => index);
  const drawn = order.map((index) => points[index]!);
  const empty = drawn.length === 0;

  const xs = [...drawn.map((point) => point.x), ...(xTicks ?? [])];
  const xRound = axis(xs, { zero: false });
  // Given ticks span the axis as they are.
  const xScale = xTicks?.length
    ? { ...extent(xs), ticks: [...xTicks] }
    : xRound;
  const scale = axis(
    empty ? [] : [...drawn, ...references].map((each) => ('y' in each ? each.y : each.value)),
    { zero },
  );
  const gutter = gutterFor(scale, formatTick);
  const start = gutter + inset;
  const span = Math.max(0, size.width - start - inset);
  const across = (value: number) => (xScale.max === xScale.min ? 0.5 : along(value, xScale));

  const seriesOf = (point: ScatterPoint) =>
    painted.find((each) => each.key === point.series) ?? painted[0]!;

  // The cursor counts from left to right, the props in `points`.
  const toPlace = (index: number | null | undefined) => {
    if (index === null || index === undefined) return index;
    // A point that is not drawn is no point to show, least of all the first one.
    const place = order.indexOf(index);
    return place < 0 ? null : place;
  };
  const cursor = useChartCursor({
    count: drawn.length,
    start: 0,
    activeIndex: toPlace(activeIndex),
    defaultActiveIndex: toPlace(defaultActiveIndex),
    onActiveIndexChange:
      onActiveIndexChange &&
      ((place) => onActiveIndexChange(place === null ? null : order[place]!)),
    onSelect: onSelect && ((place) => onSelect(drawn[place]!, order[place]!)),
    locate: (x, y, box, rtl) => {
      const room = box.width - start - inset;
      const fromStart = (rtl ? box.width - x : x) - start;
      let nearest: number | null = null;
      let best = Infinity;
      drawn.forEach((point, place) => {
        // In px, so that a step across counts as much as one up.
        const distance = Math.hypot(
          across(point.x) * room - fromStart,
          top + (1 - along(point.y, scale)) * (box.height - top - bottom) - y,
        );
        if (distance < best) [nearest, best] = [place, distance];
      });
      return nearest;
    },
  });

  const describe = (point: ScatterPoint) =>
    [
      `${xLabel} ${formatX(point.x)}`,
      `${yLabel} ${formatValue(point.y)}`,
      ...(many ? [seriesOf(point).label] : []),
    ].join(', ');
  const current = drawn[cursor.current];
  const valueText = current ? `${current.label}: ${describe(current)}` : '';

  const picked = cursor.active === null ? undefined : drawn[cursor.active];
  const tooltip: TooltipPoint | null = picked
    ? {
        id: `${picked.key}|${picked.label}|${describe(picked)}`,
        placement: 'above',
        inverse: false,
        x: start + across(picked.x) * span,
        y: top + (1 - along(picked.y, scale)) * (drawnHeight - top - bottom) - 4,
        content: (
          <TooltipRows
            title={picked.label}
            rows={[
              { key: 'x', label: xLabel, value: formatX(picked.x) },
              { key: 'y', label: yLabel, value: formatValue(picked.y) },
              ...(many
                ? [
                    {
                      key: 'series',
                      label: seriesOf(picked).label,
                      value: '',
                      style: seriesOf(picked).style,
                    },
                  ]
                : []),
            ]}
          />
        ),
      }
    : null;

  return (
    <ChartFrame
      {...props}
      height={height}
      fill={fill}
      empty={empty}
      emptyMessage={emptyMessage}
      legend={series ? painted.map((each) => ({ ...each, shape: 'dot' })) : []}
      legendLabel={legendLabel}
      cursor={cursor}
      valueText={valueText}
      tooltip={tooltip}
      plot={plot}
      plotRef={plotRef}
      table={{
        note: references.map((each) => `${each.label}: ${formatValue(each.value)}`).join(', '),
        columns: [pointLabel, xLabel, yLabel, ...(many ? [seriesLabel] : [])],
        rows: drawn.map((point) => ({
          key: point.key,
          cells: [
            point.label,
            formatX(point.x),
            formatValue(point.y),
            ...(many ? [seriesOf(point).label] : []),
          ],
        })),
      }}
    >
      <div className="absolute inset-x-0" style={{ top, bottom }}>
        <ValueAxis axis={empty ? null : scale} format={formatTick} gutter={gutter} />
      </div>
      <div
        className="chart-glide absolute"
        style={{ insetInlineStart: start, insetInlineEnd: inset, top, bottom }}
      >
        <References references={empty ? [] : references} axis={scale} />
        <Marks>
          {drawn.map((point, place) => {
            const active = place === cursor.active;
            return (
              <span
                key={point.key}
                data-chart-point={point.key}
                data-active={active ? '' : undefined}
                className={cn(
                  'chart-mark chart-dot absolute -ms-1.5 -mb-1.5 size-3 rounded-full',
                  'border-2 border-surface-raised outline-2 outline-transparent',
                  'data-active:z-[1] data-active:scale-[1.35] data-active:outline-text',
                  'forced-colors:data-active:outline-[Highlight]',
                )}
                style={{
                  ...seriesOf(point).style,
                  insetInlineStart: percent(across(point.x)),
                  bottom: percent(along(point.y, scale)),
                }}
              />
            );
          })}
        </Marks>
      </div>
      <div
        className="chart-glide absolute bottom-0 h-4"
        style={{ insetInlineStart: start, insetInlineEnd: inset }}
      >
        <BottomLabels
          width={span}
          labels={(empty ? [] : xScale.ticks).map((tick) => ({
            key: String(tick),
            label: formatX(tick),
            at: across(tick),
          }))}
        />
      </div>
    </ChartFrame>
  );
}
