import type { ComponentProps } from 'react';

import { cn } from '../../../lib/cn';

export type KeyboardKeySize = 'sm' | 'md';

export interface KeyboardKeyProps extends ComponentProps<'kbd'> {
  /** @default 'sm' */
  size?: KeyboardKeySize;
  /** The Figma "Pressed" state, for showing that the key is held down. */
  pressed?: boolean;
}

/** One key cap. Set several side by side with `gap-1` for a shortcut. */
export function KeyboardKey({
  className,
  size = 'sm',
  pressed = false,
  ...props
}: KeyboardKeyProps) {
  return (
    <kbd
      {...props}
      data-pressed={pressed ? '' : undefined}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[6px] border border-divider font-sans motion-state',
        size === 'sm' ? 'h-5 px-1.5 text-label-2xs' : 'h-7 px-[9px] text-label-sm',
        pressed ? 'bg-key-pressed text-text' : 'bg-key text-text-muted shadow-elevation-1',
        className,
      )}
    />
  );
}
