'use client';

import type { CSSProperties } from 'react';

import { cn } from '../../../lib/cn';
import { BottomLabels, gutterFor, ValueAxis } from './axes';
import { ChartFrame } from './frame';
import { Marks } from './marks';
import { along, axis, formatNumber, isValue, percent } from './scale';
import { useSeriesColors } from './series-colors';
import { TooltipRows, TooltipValue, type TooltipPoint } from './tooltip';
import type { ChartBaseProps, ChartDatum, ChartSeries } from './types';
import { useChartCursor } from './use-chart-cursor';
import { useSize } from './use-size';

export interface BarChartProps extends ChartBaseProps {
  data: readonly ChartDatum[];
  series: readonly ChartSeries[];
  /** Columns that stand, or bars that lie with their names beside them. @default 'vertical' */
  orientation?: 'vertical' | 'horizontal';
  /** The series of a category pile up instead of standing side by side. @default false */
  stacked?: boolean;
  /** Names the categories in the table. @default 'Category' */
  categoryLabel?: string;
  /** The room for the names of horizontal bars, in px. @default 96 */
  categoryWidth?: number;
  /** A category was clicked, or picked with Enter or Space. */
  onSelect?: (datum: ChartDatum, index: number) => void;
}

/** The room above the plot and the room of the axis below it, in px. */
const top = 8;
const bottom = 24;
/** The room after horizontal bars, for half of the last value under them. */
const end = 16;

/**
 * Compares values across categories, as columns or as bars. Point at it, tap it
 * or focus it and use the arrow keys to read a category. Name it with
 * `aria-label` or `aria-labelledby`.
 */
export function BarChart({
  data,
  series,
  orientation = 'vertical',
  stacked = false,
  categoryLabel = 'Category',
  categoryWidth = 96,
  height: heightProp,
  formatValue = formatNumber,
  formatTick = formatValue,
  emptyLabel = 'No data',
  legendLabel = 'Legend',
  activeIndex,
  defaultActiveIndex,
  onActiveIndexChange,
  onSelect,
  ...props
}: BarChartProps) {
  const horizontal = orientation === 'horizontal';
  const painted = useSeriesColors(series);
  const [plotRef, size, plot] = useSize<HTMLDivElement>();
  const count = data.length;
  const single = series.length === 1;
  // How many bars stand side by side in a category.
  const beside = stacked ? 1 : Math.max(1, series.length);

  // Where each value starts and ends on the value axis: a stack builds up from
  // zero, upwards and downwards apart.
  const spans = data.map((datum) => {
    let above = 0;
    let below = 0;
    return painted.map((each) => {
      const value = datum.values[each.key];
      if (!isValue(value)) return null;
      if (!stacked) return { value, from: Math.min(0, value), to: Math.max(0, value) };
      if (value < 0) {
        below += value;
        return { value, from: below, to: below - value };
      }
      above += value;
      return { value, from: above - value, to: above };
    });
  });
  const ends = spans.flatMap((each) => each.flatMap((span) => (span ? [span.from, span.to] : [])));
  const empty = ends.length === 0;
  const scale = axis(ends);
  const zero = along(0, scale);

  const thickness = beside > 1 ? 12 : 20;
  const rowHeight =
    horizontal && heightProp !== undefined
      ? (heightProp - bottom) / Math.max(1, count)
      : Math.max(36, beside * (thickness + 2) + 14);
  const height = heightProp ?? (horizontal && count ? count * rowHeight + bottom : 240);
  const gutter = horizontal ? categoryWidth : gutterFor(scale, formatTick);
  const span = Math.max(0, size.width - gutter - (horizontal ? end : 0));

  const keyOf = (datum: ChartDatum) => datum.key ?? datum.label;
  const titleOf = (datum: ChartDatum) => datum.title ?? datum.label;
  const read = (index: number) =>
    painted.map((each, at) => {
      const value = spans[index]?.[at];
      return { ...each, text: value ? formatValue(value.value) : '–' };
    });

  const cursor = useChartCursor({
    count: empty ? 0 : count,
    start: 0,
    vertical: horizontal,
    activeIndex,
    defaultActiveIndex,
    onActiveIndexChange,
    onSelect: onSelect && ((index) => onSelect(data[index]!, index)),
    locate: (x, y, box, rtl) =>
      horizontal
        ? Math.floor(y / rowHeight)
        : Math.floor((((rtl ? box.width - x : x) - gutter) / (box.width - gutter)) * count),
  });

  const datum = data[cursor.current];
  const valueText = datum
    ? `${titleOf(datum)}: ${read(cursor.current)
        .map((each) => (single ? each.text : `${each.name} ${each.text}`))
        .join(', ')}`
    : '';

  let tooltip: TooltipPoint | null = null;
  const picked = cursor.active === null ? undefined : data[cursor.active];
  if (picked && !empty) {
    const index = cursor.active!;
    const rows = read(index);
    const reach = Math.max(0, ...spans[index]!.map((each) => each?.to ?? 0));
    const at = along(reach, scale);
    tooltip = {
      id: `${keyOf(picked)}|${titleOf(picked)}|${rows.map((row) => `${row.name}${row.text}`)}`,
      placement: 'above',
      inverse: single,
      x: horizontal ? gutter + at * span : gutter + ((index + 0.5) / count) * span,
      y: horizontal ? index * rowHeight + 4 : top + (1 - at) * (height - top - bottom),
      content: single ? (
        <TooltipValue title={titleOf(picked)} value={rows[0]!.text} />
      ) : (
        <TooltipRows
          title={titleOf(picked)}
          rows={rows.map((row) => ({ ...row, value: row.text }))}
        />
      ),
    };
  }

  const bars = data.flatMap((each, index) =>
    painted.map((one, at) => {
      const value = spans[index]![at];
      if (!value) return null;
      const down = value.value < 0;
      const slot = stacked ? 0 : at;
      // Only the far end of a bar, or of a stack, is round.
      const last =
        !stacked ||
        !spans[index]!.some((other, later) => later > at && other && other.value < 0 === down);
      // A stack's pieces keep 2px between them.
      const inner = stacked && (down ? value.to !== 0 : value.from !== 0);
      const low = along(value.from, scale);
      const high = along(value.to, scale);
      const wide = `min(${beside > 1 ? 24 : 32}px, ${percent(0.7 / (count * beside))})`;
      const offset = slot - beside / 2;
      const style: CSSProperties & Record<`--${string}`, string> = horizontal
        ? {
            ...one.style,
            '--chart-from-start': percent(zero),
            '--chart-from-end': percent(1 - zero),
            insetInlineStart: percent(low),
            insetInlineEnd: percent(1 - high),
            top:
              index * rowHeight +
              (rowHeight - beside * thickness - (beside - 1) * 2) / 2 +
              slot * (thickness + 2),
            height: thickness,
            marginInlineStart: inner && !down ? 2 : 0,
            marginInlineEnd: inner && down ? 2 : 0,
          }
        : {
            ...one.style,
            '--chart-from-start': percent(1 - zero),
            '--chart-from-end': percent(zero),
            insetInlineStart: `calc(${percent((index + 0.5) / count)} + ${offset} * ${wide} + ${(offset + 0.5) * 2}px)`,
            width: wide,
            top: percent(1 - high),
            bottom: percent(low),
            marginBottom: inner && !down ? 2 : 0,
            marginTop: inner && down ? 2 : 0,
          };
      return (
        <div
          key={`${keyOf(each)}|${one.key}`}
          data-chart-bar={`${keyOf(each)}|${one.key}`}
          className={cn(
            'chart-mark absolute',
            horizontal ? 'chart-bar-horizontal' : 'chart-bar',
            last &&
              (horizontal
                ? down
                  ? 'rounded-s-md'
                  : 'rounded-e-md'
                : down
                  ? 'rounded-b-md'
                  : 'rounded-t-md'),
          )}
          style={style}
        />
      );
    }),
  );

  return (
    <ChartFrame
      {...props}
      height={height}
      empty={empty}
      emptyLabel={emptyLabel}
      legend={painted.map((each) => ({ ...each, shape: 'dot' }))}
      legendLabel={legendLabel}
      cursor={cursor}
      valueText={valueText}
      tooltip={tooltip}
      plot={plot}
      plotRef={plotRef}
      table={{
        columns: [categoryLabel, ...series.map((each) => each.name)],
        rows: data.map((each, index) => ({
          key: keyOf(each),
          cells: [titleOf(each), ...read(index).map((row) => row.text)],
        })),
      }}
    >
      {/* Turned the other way, the old drawing fades out under the new one. */}
      <Marks>
        <div
          key={orientation}
          data-chart-layer={orientation}
          className="motion-fade absolute inset-0"
        >
          {horizontal ? (
            <>
              <div
                className="absolute inset-y-0"
                style={{ insetInlineStart: gutter, insetInlineEnd: end }}
              >
                <ValueAxis vertical axis={empty ? null : scale} format={formatTick} gutter={0} />
              </div>
              <Marks>
                {(empty ? [] : data).map((each, index) => (
                  <span
                    key={keyOf(each)}
                    title={titleOf(each)}
                    className="chart-glide absolute start-0 flex items-center pe-3 text-body-xs text-text-muted"
                    style={{ top: index * rowHeight, height: rowHeight, width: gutter }}
                  >
                    <span className="truncate">{each.label}</span>
                  </span>
                ))}
              </Marks>
              <div
                className="absolute top-0"
                style={{ insetInlineStart: gutter, insetInlineEnd: end, bottom }}
              >
                <Marks>{empty ? [] : bars}</Marks>
              </div>
            </>
          ) : (
            <>
              <div className="absolute inset-x-0" style={{ top, bottom }}>
                <ValueAxis axis={empty ? null : scale} format={formatTick} gutter={gutter} />
              </div>
              <div
                className="chart-glide absolute end-0"
                style={{ insetInlineStart: gutter, top, bottom }}
              >
                <Marks>{empty ? [] : bars}</Marks>
              </div>
              <div
                className="chart-glide absolute end-0 bottom-0 h-4"
                style={{ insetInlineStart: gutter }}
              >
                <BottomLabels
                  width={span}
                  labels={(empty ? [] : data).map((each, index) => ({
                    key: keyOf(each),
                    label: each.label,
                    at: (index + 0.5) / count,
                  }))}
                />
              </div>
            </>
          )}
        </div>
      </Marks>
    </ChartFrame>
  );
}
