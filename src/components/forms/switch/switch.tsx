'use client';

import { Switch as BaseSwitch } from '@base-ui/react/switch';

import { cn } from '../../../lib/cn';
import { Choice, type ChoiceTextProps } from '../choice/choice';

export type SwitchSize = 'sm' | 'md' | 'lg';

const track = [
  'inline-flex shrink-0 items-center rounded-full p-0.5 outline-hidden motion-state',
  'focus-visible:shadow-focus-accent',
  'data-unchecked:not-data-disabled:bg-line-input',
  'data-unchecked:not-data-disabled:group-hover/choice:bg-text-muted',
  'data-checked:not-data-disabled:bg-accent',
  'data-checked:not-data-disabled:group-hover/choice:bg-accent-hover',
  'data-disabled:bg-disabled-bg',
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
          <BaseSwitch.Thumb
            className={cn(
              'block shrink-0 rounded-full bg-knob switch-thumb data-disabled:bg-disabled-text',
              sizes[size].thumb,
            )}
          />
        </BaseSwitch.Root>
      )}
    </Choice>
  );
}
