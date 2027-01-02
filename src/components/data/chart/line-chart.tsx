'use client';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { BottomLabels, gutterFor, References, ValueAxis } from './axes';
import { ChartFrame } from './frame';
import { Marks, useHasMounted } from './marks';
import { along, axis, formatNumber, isValue, percent } from './scale';
import { useSeriesColors, type PaintedSeries } from './series-colors';
import { TooltipRows, TooltipValue, type TooltipPoint } from './tooltip';
import type { ChartBaseProps, ChartDatum, ChartReference, ChartSeries } from './types';
import { useChartCursor } from './use-chart-cursor';
import { useSize } from './use-size';
import { areaPath, linePath, useTweenedPath, type PathPoint } from './use-tween';

export interface LineChartSeries extends ChartSeries {
  /** A plan or a pace rather than what happened. @default false */
  dashed?: boolean;
  /** Fills the room under the line. @default false */
  area?: boolean;
}

export interface LineChartProps extends ChartBaseProps {
  /** The points along the x axis, evenly spaced, in order. */
  data: readonly ChartDatum[];
  /**
   * A line each. A line stops where its values are `null`: that is how progress
   * ends at today while the axis runs on.
   */
  series: readonly LineChartSeries[];
  references?: readonly ChartReference[];
  /** The value axis starts at zero. Filled areas need it. @default true */
  zero?: boolean;
  /** Names the points of the x axis in the table. @default 'Category' */
  categoryLabel?: string;
  /** A point was clicked, or picked with Enter or Space. */
  onSelect?: (datum: ChartDatum, index: number) => void;
}

const top = 8;
const bottom = 24;
/** Room for half a dot and half a label at both ends. */
const inset = 12;

/** On its own, so that one turned on later starts from the values of then. */
function Area({ name, points, baseline }: { name: string; points: PathPoint[]; baseline: number }) {
  const area = useTweenedPath(points, areaPath(baseline), baseline);
  return <path {...area} data-chart-area={name} className="chart-area" />;
}

function Line({
  series,
  points,
  baseline,
}: {
  series: PaintedSeries & LineChartSeries;
  points: PathPoint[];
  baseline: number;
}) {
  const line = useTweenedPath(points, linePath, baseline);
  return (
    <>
      <Presence present={Boolean(series.area)}>
        <g className="motion-fade">
          <Area name={series.key} points={points} baseline={baseline} />
        </g>
      </Presence>
      <path
        {...line}
        data-chart-line={series.key}
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className={cn('chart-stroke', series.dashed && 'chart-stroke-dashed')}
      />
    </>
  );
}

/**
 * Values over time or along steps, such as progress towards a goal. Point at it,
 * tap it or focus it and use the arrow keys to read a point. Name it with
 * `aria-label` or `aria-labelledby`.
 */
export function LineChart({
  data,
  series,
  references = [],
  zero = true,
  categoryLabel = 'Category',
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
}: LineChartProps) {
  const painted = useSeriesColors(series) as (PaintedSeries & LineChartSeries)[];
  const [plotRef, size, plot] = useSize<HTMLDivElement>();
  const mounted = useHasMounted();
  const count = data.length;
  const fill = heightProp === 'fill';
  const height = fill ? 240 : heightProp;
  const single = series.length === 1;

  const values = data.flatMap((datum) => series.map((each) => datum.values[each.key]));
  const finite = values.filter(isValue);
  const empty = finite.length === 0;
  const scale = axis(empty ? [] : [...finite, ...references.map((each) => each.value)], { zero });
  const gutter = gutterFor(scale, formatTick);
  const start = gutter + inset;
  const span = Math.max(0, size.width - start - inset);
  const across = (index: number) => (count === 1 ? 0.5 : index / (count - 1));
  // In the units of the SVG, whose box is 100 by 100.
  const down = (value: number) => (1 - along(value, scale)) * 100;
  const baseline = down(Math.max(scale.min, Math.min(scale.max, 0)));

  const keyOf = (datum: ChartDatum) => datum.key ?? datum.label;
  const titleOf = (datum: ChartDatum) => datum.title ?? datum.label;
  const read = (index: number) =>
    painted.map((each) => {
      const value = data[index]?.values[each.key];
      return { ...each, value, text: isValue(value) ? formatValue(value) : '–' };
    });

  // Progress is read where it got to: a plan that runs on does not count.
  const happened = series.filter((each) => !each.dashed);
  let latest = count - 1;
  while (
    latest > 0 &&
    !(happened.length ? happened : series).some((each) => isValue(data[latest]!.values[each.key]))
  )
    latest -= 1;

  const cursor = useChartCursor({
    count: empty ? 0 : count,
    start: latest,
    activeIndex,
    defaultActiveIndex,
    onActiveIndexChange,
    onSelect: onSelect && ((index) => onSelect(data[index]!, index)),
    locate: (x, _y, box, rtl) => {
      const room = box.width - start - inset;
      return Math.round((((rtl ? box.width - x : x) - start) / room) * (count - 1)) || 0;
    },
  });

  const datum = data[cursor.current];
  const valueText = datum
    ? `${titleOf(datum)}: ${read(cursor.current)
        .map((each) => (single ? each.text : `${each.label} ${each.text}`))
        .join(', ')}`
    : '';

  const picked = cursor.active === null ? undefined : data[cursor.active];
  let tooltip: TooltipPoint | null = null;
  if (picked && !empty) {
    const rows = read(cursor.active!);
    tooltip = {
      id: `${keyOf(picked)}|${titleOf(picked)}|${rows.map((row) => `${row.label}${row.text}`)}`,
      placement: 'side',
      inverse: single,
      x: start + across(cursor.active!) * span,
      y: top,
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

  // Where the crosshair was, for while it fades out.
  const at = percent(across(cursor.current));

  const lines = painted.map((each) => {
    const points: PathPoint[] = [];
    let gap = true;
    data.forEach((datum, index) => {
      const value = datum.values[each.key];
      if (!isValue(value)) {
        gap = true;
        return;
      }
      points.push({ key: keyOf(datum), x: across(index) * 100, y: down(value), move: gap });
      gap = false;
    });
    return { series: each, points };
  });
  // A value with a gap on both sides has no line to be seen on.
  const alone = lines.flatMap(({ series, points }) =>
    points
      .filter((point, index) => point.move && (points[index + 1]?.move ?? true))
      .map((point) => ({ series, point })),
  );

  return (
    <ChartFrame
      {...props}
      height={height}
      fill={fill}
      empty={empty}
      emptyMessage={emptyMessage}
      legend={painted.map((each) => ({ ...each, shape: each.dashed ? 'dashed' : 'line' }))}
      legendLabel={legendLabel}
      cursor={cursor}
      valueText={valueText}
      tooltip={tooltip}
      plot={plot}
      plotRef={plotRef}
      table={{
        note: references.map((each) => `${each.label}: ${formatValue(each.value)}`).join(', '),
        columns: [categoryLabel, ...series.map((each) => each.label)],
        rows: data.map((each, index) => ({
          key: keyOf(each),
          cells: [titleOf(each), ...read(index).map((row) => row.text)],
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
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible rtl:-scale-x-100"
        >
          <Marks>
            {(empty ? [] : lines).map(({ series, points }) => (
              <g key={series.key} className="motion-fade" style={series.style}>
                <Line series={series} points={points} baseline={baseline} />
              </g>
            ))}
          </Marks>
        </svg>
        <Marks>
          {(empty ? [] : alone).map(({ series, point }) => (
            <span
              key={`${series.key}|${point.key}`}
              className="chart-mark chart-dot absolute -ms-1 -mb-1 size-2 rounded-full"
              style={{
                ...series.style,
                insetInlineStart: percent(point.x / 100),
                bottom: percent(1 - point.y / 100),
              }}
            />
          ))}
        </Marks>
        <Presence present={tooltip !== null} appear={mounted}>
          <span
            data-chart-crosshair
            className="chart-glide absolute inset-y-0 -ms-px border-s border-line-input"
            style={{ insetInlineStart: at }}
          />
        </Presence>
        <Marks>
          {(tooltip ? read(cursor.current) : []).flatMap((each) =>
            isValue(each.value) ? (
              <span
                key={each.key}
                data-chart-dot={each.key}
                className="chart-mark chart-dot absolute -ms-[7px] -mb-[7px] size-3.5 rounded-full border-2 border-surface-raised"
                style={{
                  ...each.style,
                  insetInlineStart: at,
                  bottom: percent(along(each.value, scale)),
                }}
              />
            ) : (
              []
            ),
          )}
        </Marks>
      </div>
      <div
        className="chart-glide absolute bottom-0 h-4"
        style={{ insetInlineStart: start, insetInlineEnd: inset }}
      >
        <BottomLabels
          width={span}
          labels={(empty ? [] : data).map((each, index) => ({
            key: keyOf(each),
            label: each.label,
            at: across(index),
          }))}
        />
      </div>
    </ChartFrame>
  );
}
