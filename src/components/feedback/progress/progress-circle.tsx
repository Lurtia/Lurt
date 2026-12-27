'use client';

import { Progress } from '@base-ui/react/progress';
import { useRef, useSyncExternalStore, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { progressStroke, type ProgressTone } from './tones';
import { useArcShare } from './use-arc-share';
import { figureText, filledShare, finiteValue } from './value';

export type ProgressCircleSize = 'md' | 'lg';

// Diameter and line width in px, as drawn: the 64px ring and the 128px example.
const sizes = {
  md: { box: 64, line: 6, root: 'size-16', figure: 'text-body-sm-semibold leading-4' },
  lg: { box: 128, line: 10, root: 'size-32', figure: 'text-heading-h2 leading-[29px]' },
};

const subscribe = () => () => {};

export interface ProgressCircleProps extends Omit<Progress.Root.Props, 'className' | 'value'> {
  className?: string;
  /** Between `min` and `max`, 0 to 100 unless set. @default 0 */
  value?: number;
  /** @default 'accent' */
  tone?: ProgressTone;
  /** 64px or 128px. @default 'md' */
  size?: ProgressCircleSize;
  /** A word under the percentage, such as "used". */
  caption?: ReactNode;
}

/** A ring with the percentage in it. Name it with `aria-label` or `aria-labelledby`. */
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
  children,
  ...props
}: ProgressCircleProps) {
  const { box, line, root, figure } = sizes[size];
  const radius = (box - line) / 2;
  const length = 2 * Math.PI * radius;
  const current = finiteValue(value, min);
  const fraction = filledShare(current, min, max);
  const arc = useRef<SVGCircleElement>(null);
  const shown = useArcShare(arc, fraction, length);
  // As Base UI: the server does not know the visitor's locale, so both sides of
  // hydration write en-US.
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const text = figureText(shown, {
    value: current,
    min,
    max,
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
      className={cn('relative inline-grid shrink-0 place-items-center', root, className)}
    >
      {children}
      <svg aria-hidden viewBox={`0 0 ${box} ${box}`} className="col-start-1 row-start-1 size-full">
        <circle {...circle} className="stroke-neutral-soft" />
        <circle
          {...circle}
          ref={arc}
          data-arc=""
          className={cn('motion-progress-arc', progressStroke[tone])}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - fraction)}
          // A round cap draws a dot even for an empty arc.
          opacity={fraction === 0 ? 0 : 1}
          transform={`rotate(-90 ${box / 2} ${box / 2})`}
        />
      </svg>
      <span aria-hidden className="col-start-1 row-start-1 flex flex-col items-center gap-0.5">
        <span className={cn('text-text tabular-nums', figure)}>{text}</span>
        {caption ? (
          <span className="text-body-xs leading-[15px] text-text-muted">{caption}</span>
        ) : null}
      </span>
    </Progress.Root>
  );
}
