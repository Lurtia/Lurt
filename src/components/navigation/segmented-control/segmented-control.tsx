'use client';

import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import {
  createContext,
  useContext,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { useIndicator } from '../../../lib/use-indicator';

export type SegmentedControlSize = 'sm' | 'md' | 'lg';

const SegmentedContext = createContext<{
  size: SegmentedControlSize;
  fullWidth: boolean;
  /** The sliding pill is there to show the selection. */
  sliding: boolean;
}>({ size: 'md', fullWidth: false, sliding: false });

export interface SegmentedControlProps extends Omit<RadioGroup.Props<string>, 'className' | 'ref'> {
  className?: string;
  /** @default 'md' */
  size?: SegmentedControlSize;
  /** Fills its container and shares the width between the segments. */
  fullWidth?: boolean;
}

/** One of a few options, always selected: give it `value` or `defaultValue`. */
export function SegmentedControl({
  className,
  size = 'md',
  fullWidth = false,
  children,
  ...props
}: SegmentedControlProps) {
  const { ref, style, hidden } = useIndicator<HTMLDivElement>('[data-checked]');

  const sliding = style !== undefined;

  return (
    <SegmentedContext.Provider value={{ size, fullWidth, sliding }}>
      <RadioGroup
        {...props}
        ref={ref}
        className={cn(
          // The indicator sits between the hover fills and the labels.
          'relative isolate flex items-center gap-0.5 rounded-full bg-row p-1',
          'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
          fullWidth ? 'w-full' : 'w-max',
          className,
        )}
      >
        {sliding ? (
          <span
            aria-hidden
            className={cn(
              'motion-indicator -z-10 rounded-full bg-accent',
              // Under reduced motion and in forced colours the segments show it.
              'motion-reduce:hidden forced-colors:hidden',
            )}
            style={style}
            data-hidden={hidden || undefined}
          />
        ) : null}
        {children}
      </RadioGroup>
    </SegmentedContext.Provider>
  );
}

const sizes: Record<SegmentedControlSize, string> = {
  sm: 'h-6 text-label-sm',
  md: 'h-8 text-label-md',
  lg: 'h-10 text-label-lg',
};

export interface SegmentProps extends Omit<Radio.Root.Props<string>, 'className'> {
  className?: string;
  /** A 16px icon before the label. A segment with no label needs `aria-label`. */
  icon?: ReactNode;
}

export function Segment({ className, icon, children, ...props }: SegmentProps) {
  const { size, fullWidth, sliding } = useContext(SegmentedContext);

  return (
    <Radio.Root
      {...props}
      nativeButton
      render={<button type="button" />}
      className={cn(
        'relative flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4',
        'whitespace-nowrap text-text-muted outline-hidden select-none',
        'motion-indicated focus-visible:shadow-focus-accent',
        // The track is a tinted fill, where surface-hover does not show.
        'before:absolute before:inset-0 before:-z-20 before:rounded-full before:motion-state',
        'not-data-disabled:hover:before:bg-row-hover',
        'not-data-disabled:not-data-checked:hover:text-text',
        'data-checked:text-on-accent data-disabled:cursor-not-allowed',
        'data-disabled:not-data-checked:text-disabled-text',
        // Its own fill until the pill is measured (as on the server), and in
        // place of it under reduced motion, where the two fills cross-fade.
        !sliding && 'data-checked:bg-accent',
        'motion-reduce:data-checked:bg-accent',
        // Forced colours drop fills and the focus shadow, and turn the hidden
        // outline into one around every segment.
        'forced-colors:outline-0 forced-colors:focus-visible:outline-2',
        'forced-colors:focus-visible:outline-offset-2 forced-colors:focus-visible:outline-solid',
        'forced-colors:focus-visible:outline-[Highlight]',
        // The unadjusted segment would keep its shadows.
        'forced-colors:focus-visible:shadow-none forced-colors:data-checked:forced-color-adjust-none',
        'forced-colors:data-checked:bg-[Highlight] forced-colors:data-checked:text-[HighlightText]',
        'forced-colors:data-checked:data-disabled:bg-[GrayText]',
        'forced-colors:data-disabled:not-data-checked:text-[GrayText]',
        sizes[size],
        fullWidth && 'flex-1',
        className,
      )}
    >
      {icon ? (
        <span aria-hidden className="grid size-4 shrink-0 place-items-center [&_svg]:size-4">
          {icon}
        </span>
      ) : null}
      {children}
    </Radio.Root>
  );
}
