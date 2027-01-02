'use client';

import { useState, type CSSProperties } from 'react';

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
  /**
   * A category was clicked, or picked with Enter or Space. `series` is the one
   * of the bar, or of the segment of a stack; with one series it is always that
   * one. With several it is `undefined` for a click beside the bars, and for
   * keys until the arrows across the categories have picked a series: Up and
   * Down for columns, Left and Right for horizontal bars.
   */
  onSelect?: (datum: ChartDatum, index: number, series: ChartSeries | undefined) => void;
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
  emptyMessage = 'No data',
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

  const fill = heightProp === 'fill';
  const fixed = heightProp === 'fill' ? undefined : heightProp;
  const thickness = beside > 1 ? 12 : 20;
  // The room a horizontal bar, or a group of them, asks for.
  const natural = Math.max(36, beside * (thickness + 2) + 14);
  const height = fixed ?? (horizontal && count ? count * natural + bottom : 240);
  // What the plot measures, once it has, where it follows its container.
  const drawnHeight = (fill && size.height) || height;
  const rowHeight =
    horizontal && (fill || fixed !== undefined)
      ? (drawnHeight - bottom) / Math.max(1, count)
      : natural;
  const gutter = horizontal ? categoryWidth : gutterFor(scale, formatTick);
  const span = Math.max(0, size.width - gutter - (horizontal ? end : 0));

  const keyOf = (datum: ChartDatum) => datum.key ?? datum.label;
  const titleOf = (datum: ChartDatum) => datum.title ?? datum.label;
  const read = (index: number) =>
    painted.map((each, at) => {
      const value = spans[index]?.[at];
      return { ...each, text: value ? formatValue(value.value) : '–' };
    });

  // Which of several series is meant, as the pointer or the arrows say.
  const selectable = Boolean(onSelect) && painted.length > 1;
  const [segment, setSegment] = useState<string | null>(null);
  /** The series that have a bar in a category, in the order of their bars. */
  const keysAt = (index: number) =>
    painted.filter((_, at) => spans[index]?.[at]).map((each) => each.key);
  const seriesOf = (target: Element) =>
    target.closest<HTMLElement>('[data-chart-series]')?.dataset.chartSeries ?? null;

  const cursor = useChartCursor({
    count: empty ? 0 : count,
    start: 0,
    vertical: horizontal,
    activeIndex,
    defaultActiveIndex,
    onActiveIndexChange,
    onSelect:
      onSelect &&
      ((index, target) => {
        const key = target ? seriesOf(target) : segment;
        const picked =
          series.length === 1
            ? series[0]
            : series.find((each) => each.key === key && keysAt(index).includes(each.key));
        onSelect(data[index]!, index, picked);
      }),
    onPoint: selectable ? (target) => setSegment(seriesOf(target)) : undefined,
    onClear: () => setSegment(null),
    onCross: selectable
      ? (step, index) => {
          const keys = keysAt(index);
          // Before the first series is none of them: the category as a whole.
          const at = segment === null ? -1 : keys.indexOf(segment);
          setSegment(keys[Math.min(keys.length - 1, at + step)] ?? null);
        }
      : undefined,
    locate: (x, y, box, rtl) =>
      horizontal
        ? Math.floor(y / rowHeight)
        : Math.floor((((rtl ? box.width - x : x) - gutter) / (box.width - gutter)) * count),
  });

  // The series picked in the category that shows, if it has a bar there.
  const marked =
    selectable && segment !== null && keysAt(cursor.current).includes(segment) ? segment : null;
  const datum = data[cursor.current];
  const valueText = datum
    ? `${titleOf(datum)}: ${read(cursor.current)
        .filter((each) => marked === null || each.key === marked)
        .map((each) => (single ? each.text : `${each.label} ${each.text}`))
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
      id: `${keyOf(picked)}|${titleOf(picked)}|${rows.map((row) => `${row.label}${row.text}`)}`,
      // Over a tall stack it would hide the segments there are to pick from.
      placement: selectable && stacked && !horizontal ? 'side' : 'above',
      inverse: single,
      x: horizontal ? gutter + at * span : gutter + ((index + 0.5) / count) * span,
      y: horizontal ? index * rowHeight + 4 : top + (1 - at) * (drawnHeight - top - bottom),
      content: single ? (
        <TooltipValue title={titleOf(picked)} value={rows[0]!.text} />
      ) : (
        <TooltipRows
          title={titleOf(picked)}
          rows={rows.map((row) => ({
            ...row,
            value: row.text,
            picked: row.key === marked,
          }))}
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
            // Filling, the rows are shares of the height, so that a change of
            // the container moves the bars at once and not on a glide.
            top: fill
              ? `calc(${percent((index + 0.5) / count)} + ${(slot - beside / 2) * (thickness + 2) + 1}px)`
              : index * rowHeight +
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
      // The other bars of its category step back from the picked one.
      const picking = marked !== null && cursor.active === index;
      return (
        <div
          key={`${keyOf(each)}|${one.key}`}
          data-chart-bar={`${keyOf(each)}|${one.key}`}
          data-chart-series={one.key}
          data-picked={picking && one.key === marked ? '' : undefined}
          className={cn(
            'chart-mark absolute',
            onSelect && 'cursor-pointer',
            picking && one.key !== marked && 'opacity-40',
            picking &&
              one.key === marked &&
              'forced-colors:outline-2 forced-colors:outline-offset-1 forced-colors:outline-[Highlight] forced-colors:outline-solid',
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
      fill={fill}
      // Bars that lie are not squeezed into one another.
      minHeight={horizontal && count ? height : undefined}
      empty={empty}
      emptyMessage={emptyMessage}
      legend={painted.map((each) => ({ ...each, shape: 'dot' }))}
      legendLabel={legendLabel}
      cursor={cursor}
      valueText={valueText}
      tooltip={tooltip}
      plot={plot}
      plotRef={plotRef}
      table={{
        columns: [categoryLabel, ...series.map((each) => each.label)],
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
              <div className="absolute inset-x-0 top-0" style={{ bottom }}>
                <Marks>
                  {(empty ? [] : data).map((each, index) => (
                    <span
                      key={keyOf(each)}
                      title={titleOf(each)}
                      className="chart-glide absolute start-0 flex items-center pe-3 text-body-xs text-text-muted"
                      style={{
                        top: fill ? percent(index / count) : index * rowHeight,
                        height: fill ? percent(1 / count) : rowHeight,
                        width: gutter,
                      }}
                    >
                      <span className="truncate">{each.label}</span>
                    </span>
                  ))}
                </Marks>
              </div>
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
