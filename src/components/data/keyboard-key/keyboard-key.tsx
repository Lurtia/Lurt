import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../lib/cn';

export type KeyboardKeySize = 'sm' | 'md';

export interface KeyboardKeyProps extends ComponentProps<'kbd'> {
  /** @default 'sm' */
  size?: KeyboardKeySize;
  /**
   * The Figma "Pressed" state, for showing that the key is held down. It is
   * only a look: screen readers are not told.
   * @default false
   */
  pressed?: boolean;
}

function isText(node: ReactNode): boolean {
  if (Array.isArray(node)) return node.every(isText);
  return typeof node === 'string' || typeof node === 'number';
}

/**
 * One key cap. Set several side by side with `gap-1` for a shortcut, in a
 * wrapper with `dir="ltr"` so that `⌘K` does not read `K⌘` right to left.
 */
export function KeyboardKey({
  className,
  size = 'sm',
  pressed = false,
  children,
  ...props
}: KeyboardKeyProps) {
  return (
    <kbd
      {...props}
      data-pressed={pressed ? '' : undefined}
      className={cn(
        'inline-flex max-w-full shrink-0 items-center justify-center rounded-[6px] border border-divider py-0.5 text-center font-sans wrap-break-word motion-key',
        size === 'sm' ? 'min-h-5 px-1.5 text-label-2xs' : 'min-h-7 px-[9px] text-label-sm',
        pressed
          ? // Forced colours drop the fill and the shadow that tell it apart.
            'bg-key-pressed text-text forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none'
          : 'bg-key text-text-muted shadow-elevation-1',
        className,
      )}
    >
      {/* Its own direction: right to left, a `[` key would be drawn as `]`. */}
      {isText(children) ? <bdi className="min-w-0">{children}</bdi> : children}
    </kbd>
  );
}
