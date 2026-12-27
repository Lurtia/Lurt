'use client';

import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { createContext, useContext, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { useIndicator } from '../../../lib/use-indicator';

export type SegmentedControlSize = 'sm' | 'md' | 'lg';

const SegmentedContext = createContext<{ size: SegmentedControlSize; fullWidth: boolean }>({
  size: 'md',
  fullWidth: false,
});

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
  return (
    <SegmentedContext.Provider value={{ size, fullWidth }}>
      <RadioGroup
        {...props}
        ref={ref}
        className={cn(
          // The indicator sits between the hover fills and the labels.
          'relative isolate flex items-center gap-0.5 rounded-full bg-row p-1',
          fullWidth ? 'w-full' : 'w-max',
          className,
        )}
      >
        {style ? (
          <span
            aria-hidden
            className="motion-indicator -z-10 rounded-full bg-accent"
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
  const { size, fullWidth } = useContext(SegmentedContext);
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
