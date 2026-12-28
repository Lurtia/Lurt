'use client';

import { useEffect, useState, useSyncExternalStore, type ComponentProps } from 'react';

import { cn } from '../../../lib/cn';

export type SpinnerTone = 'accent' | 'neutral';
export type SpinnerSize = 'sm' | 'md' | 'lg' | 'xl';

// Diameter and line width in px.
const sizes: Record<SpinnerSize, { box: number; line: number; className: string }> = {
  sm: { box: 16, line: 2, className: 'size-4' },
  md: { box: 24, line: 3, className: 'size-6' },
  lg: { box: 32, line: 4, className: 'size-8' },
  xl: { box: 48, line: 5, className: 'size-12' },
};

// Nothing to subscribe to: the store only tells a render on the server, and its
// hydration, apart from a render in the browser.
const subscribe = () => () => {};

/**
 * A status region that arrives with its text already in it is not announced, so
 * one that appears in the browser, mounted or given a label, gets its text a
 * moment later. Text that came from the server stays.
 */
function useAnnounced(text: string | null) {
  const fromServer = useSyncExternalStore(
    subscribe,
    () => false,
    () => true,
  );
  const silent = !text;
  const [filled, setFilled] = useState(fromServer);
  // Without a label there is no region: the next label starts a new one.
  if (silent && filled) setFilled(false);

  useEffect(() => {
    if (filled || silent) return;
    const timer = setTimeout(() => setFilled(true), 100);
    return () => clearTimeout(timer);
  }, [filled, silent]);

  return filled ? text : null;
}

export interface SpinnerProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The colour. For a spinner on a fill, set a text colour in `className`. @default 'accent' */
  tone?: SpinnerTone;
  /** 16, 24, 32 or 48px across. @default 'sm' */
  size?: SpinnerSize;
  /**
   * What a screen reader hears, once, as the spinner appears. Pass `null` (or an
   * empty string) to hide the spinner from it, when the text next to it already
   * says what is happening; announce that text yourself, for example in a
   * `role="status"` that is on the page before the wait starts.
   * @default 'Loading'
   */
  label?: string | null;
}

/**
 * A wait of unknown length. It turns once a second on average, speeding up and
 * slowing down; under reduced motion it turns steadily. It fades in by itself. To
 * fade it out, wrap it in `Presence`; with something after it in a row, wrap a
 * `motion-collapse-x` box around it in that, so the space eases too. Set
 * `aria-busy` on what is loading.
 */
export function Spinner({
  tone = 'accent',
  size = 'sm',
  label = 'Loading',
  className,
  ...props
}: SpinnerProps) {
  const { box, line, className: sizeClass } = sizes[size];
  const radius = (box - line) / 2;
  const length = 2 * Math.PI * radius;
  const announced = useAnnounced(label);
  const circle = {
    cx: box / 2,
    cy: box / 2,
    r: radius,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: line,
  };

  return (
    <span
      role={label ? 'status' : undefined}
      aria-hidden={label ? undefined : true}
      {...props}
      className={cn(
        // `relative` holds the hidden label: left to a further ancestor, it can
        // lengthen the page from inside a scrolling box.
        'relative inline-block shrink-0 motion-spinner starting:opacity-0',
        tone === 'accent' ? 'text-accent' : 'text-text-muted',
        sizeClass,
        className,
      )}
    >
      <svg aria-hidden viewBox={`0 0 ${box} ${box}`} className="block size-full animate-spinner">
        <circle {...circle} opacity={0.22} />
        <circle
          {...circle}
          strokeLinecap="round"
          // A 100 degree arc, from twelve o'clock.
          strokeDasharray={`${(length * 100) / 360} ${length}`}
          transform={`rotate(-90 ${box / 2} ${box / 2})`}
        />
      </svg>
      {label ? <span className="sr-only">{announced}</span> : null}
    </span>
  );
}
