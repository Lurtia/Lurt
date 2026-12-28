'use client';

import { Progress } from '@base-ui/react/progress';
import { Children, useId, useRef, useSyncExternalStore, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { CrossFade } from '../../data/internal/cross-fade';
import { progressStroke, type ProgressTone } from './tones';
import { useArcShare } from './use-arc-share';
import { figureText, filledShare, finiteValue } from './value';

/** 64px (`md`) or 128px (`lg`) across. */
export type ProgressCircleSize = 'md' | 'lg';

// Diameter and line width in px, as drawn: the 64px ring and the 128px example.
const sizes = {
  md: { box: 64, line: 6, root: 'size-16', figure: 'text-body-sm-semibold leading-4' },
  lg: { box: 128, line: 10, root: 'size-32', figure: 'text-heading-h2 leading-[29px]' },
};

const subscribe = () => () => {};

export interface ProgressCircleProps extends Omit<
  Progress.Root.Props,
  'children' | 'className' | 'value'
> {
  /** Added to the root, after the component's own classes. */
  className?: string;
  /**
   * Between `min` and `max`, 0 to 100 unless set; a value outside stops at the
   * end, and one that is not a number counts as `min`.
   * @default 0
   */
  value?: number;
  /**
   * Colour only: say in words what it means.
   * @default 'accent'
   */
  tone?: ProgressTone;
  /** 64px or 128px. @default 'md' */
  size?: ProgressCircleSize;
  /**
   * The value written in the ring in place of the percentage. About seven
   * characters fit the 64px ring: use `notation: 'compact'` for large numbers.
   */
  format?: Intl.NumberFormatOptions;
  /**
   * A word under the figure, such as "used". It describes the progressbar, and
   * wraps inside the ring: keep it short. One that comes, goes or changes eases.
   */
  caption?: ReactNode;
}

/**
 * A `progressbar` drawn as a ring, with the percentage in it, or the value in
 * `format`. Name it with `aria-label` or `aria-labelledby`.
 */
export function ProgressCircle({
  className,
  value = 0,
  min = 0,
  max = 100,
  tone = 'accent',
  size = 'md',
  caption,
  format,
  locale,
  'aria-describedby': describedBy,
  ...props
}: ProgressCircleProps) {
  const { box, line, root, figure } = sizes[size];
  const radius = (box - line) / 2;
  const length = 2 * Math.PI * radius;
  const current = finiteValue(value, min);
  const fraction = filledShare(current, min, max);
  const captionId = useId();
  const captioned = caption != null && typeof caption !== 'boolean' && caption !== '';
  const arc = useRef<SVGCircleElement>(null);
  // The value the figure counts to: aria-valuenow, as Base UI computes it.
  const end = Math.min(Math.max(current, min), max);
  const shown = useArcShare(arc, fraction, end, length);
  // Text put together from several parts is one caption.
  const parts = Children.toArray(caption);
  const isText = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  const captionKey = !captioned ? '' : isText ? `text:${parts.join('')}` : 'node';
  // As Base UI: the server does not know the visitor's locale, so both sides of
  // hydration write en-US.
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const text = figureText(shown, {
    end,
    format,
    locale: locale ?? (hydrated ? undefined : 'en-US'),
  });
  const circle = { cx: box / 2, cy: box / 2, r: radius, strokeWidth: line, fill: 'none' };

  return (
    <Progress.Root
      {...props}
      value={current}
      min={min}
      max={max}
      format={format}
      locale={locale}
      data-tone={tone}
      // A progressbar's content is not read out, so the caption is given to it.
      aria-describedby={
        [describedBy, captioned && captionId].filter(Boolean).join(' ') || undefined
      }
      className={cn(
        'relative inline-grid shrink-0 grid-cols-1 place-items-center',
        root,
        className,
      )}
    >
      <svg aria-hidden viewBox={`0 0 ${box} ${box}`} className="col-start-1 row-start-1 size-full">
        {/* In forced colours a hairline ring, so the thick arc stands apart from it. */}
        <circle
          {...circle}
          className="stroke-neutral-soft forced-colors:stroke-[CanvasText] forced-colors:[stroke-width:1px]"
        />
        {/* A new circle for a new size, or the arc would sweep from the old
            offset through shares it never had. */}
        <circle
          key={size}
          {...circle}
          ref={arc}
          data-arc=""
          data-empty={fraction === 0 ? '' : undefined}
          className={cn(
            'motion-progress-arc forced-colors:stroke-[Highlight]',
            progressStroke[tone],
          )}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - fraction)}
          // A round cap draws a dot even for an empty arc.
          opacity={fraction === 0 ? 0 : 1}
          transform={`rotate(-90 ${box / 2} ${box / 2})`}
        />
      </svg>
      {/* No wider than the hole of the ring, however long the caption, which
          wraps even where the page does not. */}
      <div
        aria-hidden
        className="col-start-1 row-start-1 flex w-3/4 min-w-0 flex-col items-center text-center whitespace-normal"
      >
        {/* Its own direction, or a right-to-left page shows "41 GB" as "GB 41". */}
        <span dir="auto" className={cn('text-text tabular-nums', figure)}>
          {text}
        </span>
        <div id={captionId} className="self-stretch">
          {/* Unclipped: a leaving caption fades whole, not cut through its letters. */}
          <CrossFade id={captionKey} clip={false}>
            {captioned ? (
              <div className="pt-0.5 text-body-xs leading-[15px] wrap-anywhere text-text-muted">
                {caption}
              </div>
            ) : null}
          </CrossFade>
        </div>
      </div>
    </Progress.Root>
  );
}
