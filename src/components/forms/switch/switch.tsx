'use client';

import { Switch as BaseSwitch } from '@base-ui/react/switch';

import { cn } from '../../../lib/cn';
import { Choice, type ChoiceTextProps } from '../choice/choice';

export type SwitchSize = 'sm' | 'md' | 'lg';

const track = [
  'inline-flex shrink-0 items-center rounded-full p-0.5 outline-hidden motion-state',
  // At least 24px high to hit, however low the track is.
  'relative after:absolute after:inset-x-0 after:top-1/2 after:h-6 after:-translate-y-1/2',
  'focus-visible:shadow-focus-accent',
  'data-unchecked:not-data-disabled:bg-line-input',
  'data-unchecked:not-data-disabled:group-hover/choice:bg-text-muted',
  'data-checked:not-data-disabled:bg-accent',
  'data-checked:not-data-disabled:group-hover/choice:bg-accent-hover',
  'data-disabled:bg-disabled-bg',
  // Forced colours drop backgrounds: draw the track's edge (the border takes
  // half the padding, so the thumb stays put) and fill it when checked. They
  // must beat the state colours above.
  'forced-colors:border forced-colors:border-[CanvasText] forced-colors:p-px',
  'forced-colors:data-checked:border-[Highlight]! forced-colors:data-checked:bg-[Highlight]!',
  'forced-colors:data-disabled:border-[GrayText]!',
  'forced-colors:data-disabled:data-checked:border-[GrayText]!',
  'forced-colors:data-disabled:data-checked:bg-[GrayText]!',
];

const thumb = [
  'block shrink-0 rounded-full bg-knob switch-thumb data-disabled:bg-disabled-text',
  'forced-colors:bg-[CanvasText]! forced-colors:data-checked:bg-[HighlightText]!',
  'forced-colors:data-disabled:bg-[GrayText]!',
  'forced-colors:data-disabled:data-checked:bg-[Canvas]!',
];

// The thumb's size, how far it travels and how much it stretches while pressed.
const sizes: Record<SwitchSize, { track: string; thumb: string }> = {
  sm: {
    track: 'h-4 w-7',
    thumb: 'h-3 [--switch-size:--spacing(3)] [--switch-travel:--spacing(3)] [--switch-stretch:3px]',
  },
  md: {
    track: 'h-5 w-9',
    thumb: 'h-4 [--switch-size:--spacing(4)] [--switch-travel:--spacing(4)] [--switch-stretch:4px]',
  },
  lg: {
    track: 'h-6 w-11',
    thumb: 'h-5 [--switch-size:--spacing(5)] [--switch-travel:--spacing(5)] [--switch-stretch:5px]',
  },
};

export interface SwitchProps
  extends Omit<BaseSwitch.Root.Props, 'className' | 'children'>, ChoiceTextProps {
  /** Goes on the outermost element; other props go on the control. */
  className?: string;
  /** @default 'sm' */
  size?: SwitchSize;
}

export function Switch({ className, size = 'sm', label, description, ...props }: SwitchProps) {
  return (
    <Choice className={className} label={label} description={description}>
      {(aria) => (
        <BaseSwitch.Root {...aria} {...props} className={cn(track, sizes[size].track)}>
          <BaseSwitch.Thumb className={cn(thumb, sizes[size].thumb)} />
        </BaseSwitch.Root>
      )}
    </Choice>
  );
}
