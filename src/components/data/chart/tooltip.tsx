'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { CrossFade } from '../internal/cross-fade';

export interface TooltipPoint {
  /** New with every change of the content, which then cross-fades. */
  id: string;
  /** The point it speaks of, in px from the start and the top of the plot. */
  x: number;
  y: number;
  /** Over the point, or beside a line that runs through the whole plot. */
  placement: 'above' | 'side';
  /** The dark bubble of a single value, rather than the card of several. */
  inverse: boolean;
  content: ReactNode;
}

const gap = { above: 6, side: 16 };

/** Where the bubble goes, inside the plot as far as it fits. */
function place(point: TooltipPoint, width: number, height: number, plot: HTMLElement) {
  const space = plot.clientWidth;
  const inside = (x: number) => Math.max(0, Math.min(x, space - width));
  if (point.placement === 'side') {
    const before = point.x - gap.side - width;
    return { x: inside(before >= 0 ? before : point.x + gap.side), y: 12 };
  }
  const above = point.y - gap.above - height;
  return { x: inside(point.x - width / 2), y: above >= 0 ? above : point.y + gap.above * 2 };
}

/**
 * The values of the picked point, gliding after it. Hidden from screen readers:
 * the plot reads the point out, and the table holds every value.
 */
export function ChartTooltip({
  point,
  plot,
}: {
  point: TooltipPoint | null;
  plot: HTMLElement | null;
}) {
  const positioner = useRef<HTMLDivElement>(null);
  const open = useRef(false);
  const last = useRef(point);
  if (point) last.current = point;
  const shown = point ?? last.current;

  useLayoutEffect(() => {
    const element = positioner.current;
    const wasOpen = open.current;
    open.current = false;
    if (!element || !plot || !point) return;
    const surface = element.firstElementChild as HTMLElement | null;
    // The content on its way in, at its own size: the box around it still eases.
    const content = [...element.querySelectorAll<HTMLElement>('[data-chart-tip]')].find(
      (each) => each.dataset.chartTip === point.id,
    );
    if (!surface || !content) return;
    const style = getComputedStyle(surface);
    const pixels = (value: string) => parseFloat(value) || 0;
    const width = content.offsetWidth + pixels(style.paddingLeft) + pixels(style.paddingRight);
    const height = content.offsetHeight + pixels(style.paddingTop) + pixels(style.paddingBottom);
    open.current = true;
    const { x, y } = place(point, width, height, plot);
    const rtl = getComputedStyle(plot).direction === 'rtl';
    const left = rtl ? plot.clientWidth - x - width : x;
    // It opens where it belongs, and only then glides.
    if (!wasOpen) element.style.transition = 'none';
    element.style.translate = `${left}px ${y}px`;
    if (!wasOpen) {
      element.getBoundingClientRect();
      element.style.transition = '';
    }
  });

  return (
    <div
      ref={positioner}
      aria-hidden
      className="chart-tip pointer-events-none absolute top-0 left-0 z-10"
    >
      {shown ? (
        <Presence present={Boolean(point)} appear>
          <div
            data-slot="chart-tooltip"
            data-side="top"
            className={cn(
              'motion-pop w-max rounded-lg px-3',
              // Forced colours drop the fill and the shadow.
              'forced-colors:border',
              shown.inverse
                ? 'bg-text py-2 text-bg shadow-float-label'
                : 'bg-button-secondary py-2.5 text-text shadow-soft-5',
            )}
          >
            <CrossFade id={shown.id}>
              <div data-chart-tip={shown.id} className="flex w-max flex-col">
                {shown.content}
              </div>
            </CrossFade>
          </div>
        </Presence>
      ) : null}
    </div>
  );
}

/** One value: what it is of, and the figure. */
export function TooltipValue({ title, value }: { title: ReactNode; value: ReactNode }) {
  return (
    <span className="flex flex-col gap-0.5">
      <span className="text-body-2xs">{title}</span>
      <bdi className="text-body-sm-semibold">{value}</bdi>
    </span>
  );
}

export interface TooltipRow {
  key: string;
  label: ReactNode;
  value: ReactNode;
  style?: React.CSSProperties;
  /** The one that is meant, of several. */
  picked?: boolean;
}

/** The values of every series at a point. */
export function TooltipRows({ title, rows }: { title: ReactNode; rows: TooltipRow[] }) {
  return (
    <span className="flex flex-col gap-1">
      <span className="text-body-2xs text-text-muted">{title}</span>
      {rows.map((row) => (
        <span
          key={row.key}
          data-picked={row.picked ? '' : undefined}
          // Its room is there picked or not, so nothing shifts.
          className={cn(
            '-mx-1.5 flex items-center gap-2 rounded-xs px-1.5 text-body-xs motion-state',
            row.picked &&
              'bg-accent-soft forced-colors:outline-1 forced-colors:outline-solid forced-colors:outline-[Highlight]',
          )}
        >
          {row.style ? (
            <span className="chart-mark size-2 shrink-0 rounded-full" style={row.style} />
          ) : null}
          <span className="text-text-muted">{row.label}</span>
          <bdi className="text-body-xs-semibold text-text">{row.value}</bdi>
        </span>
      ))}
    </span>
  );
}
