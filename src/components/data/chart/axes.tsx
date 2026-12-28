'use client';

import { CrossFade } from '../internal/cross-fade';
import { Marks } from './marks';
import { along, percent, type Axis } from './scale';
import type { ChartReference } from './types';

/** Room for the value labels, from the longest of them. */
export function gutterFor(axis: Axis, format: (value: number) => string) {
  const longest = Math.max(...axis.ticks.map((tick) => format(tick).length));
  return Math.max(40, longest * 7 + 12);
}

const tickText = 'text-body-2xs whitespace-nowrap text-text-muted';

/**
 * Grid lines and their values. The lines go across the plot and the values
 * stand at the start, or, `vertical`, the lines stand and the values are below.
 */
export function ValueAxis({
  axis,
  format,
  gutter,
  vertical = false,
}: {
  axis: Axis | null;
  format: (value: number) => string;
  /** Where the lines start, in px from the start. */
  gutter: number;
  vertical?: boolean;
}) {
  return (
    <Marks>
      {(axis?.ticks ?? []).map((tick, index) => {
        const at = percent(along(tick, axis!));
        const label = (
          <CrossFade inline id={format(tick)}>
            <bdi>{format(tick)}</bdi>
          </CrossFade>
        );
        return vertical ? (
          <div
            key={index}
            className="chart-glide absolute inset-y-0 w-0"
            style={{ insetInlineStart: at }}
          >
            <span className="absolute inset-y-0 bottom-6 start-0 border-s border-divider" />
            <span className={`absolute bottom-0 flex w-0 justify-center ${tickText}`}>{label}</span>
          </div>
        ) : (
          <div key={index} className="chart-glide absolute inset-x-0 h-0" style={{ bottom: at }}>
            <span className={`absolute start-0 flex h-0 items-center ${tickText}`}>{label}</span>
            <span
              className="chart-glide absolute end-0 top-0 border-t border-divider"
              style={{ insetInlineStart: gutter }}
            />
          </div>
        );
      })}
    </Marks>
  );
}

export interface PlacedLabel {
  key: string;
  label: string;
  /** 0 to 1 along the axis. */
  at: number;
}

/**
 * Names along the bottom, each centred on its place. Where they would run into
 * each other only every second or third one shows.
 */
export function BottomLabels({ labels, width }: { labels: PlacedLabel[]; width: number }) {
  const longest = Math.max(0, ...labels.map((each) => each.label.length));
  const spacing =
    labels.length > 1 ? (width * (labels.at(-1)!.at - labels[0]!.at)) / (labels.length - 1) : width;
  const step = width > 0 && spacing > 0 ? Math.ceil((longest * 6 + 8) / spacing) : 1;
  return (
    <Marks>
      {labels.map((each, index) => (
        <span
          key={each.key}
          className={`chart-glide absolute bottom-0 flex w-0 justify-center ${tickText}`}
          style={{ insetInlineStart: percent(each.at), opacity: index % step ? 0 : undefined }}
        >
          <span className="shrink-0">{each.label}</span>
        </span>
      ))}
    </Marks>
  );
}

/** Dashed lines across the plot, each with its name at the end. */
export function References({
  references,
  axis,
}: {
  references: readonly ChartReference[];
  axis: Axis;
}) {
  return (
    <Marks>
      {references.map((each) => (
        <div
          key={each.key ?? each.label}
          data-chart-reference
          className="chart-glide absolute inset-x-0 h-0 border-t border-dashed border-line-input"
          style={{ bottom: percent(along(each.value, axis)) }}
        >
          <span className={`absolute end-0 bottom-0.5 ${tickText}`}>{each.label}</span>
        </div>
      ))}
    </Marks>
  );
}
