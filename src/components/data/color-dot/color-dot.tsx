import type { ComponentProps } from 'react';

import { cn } from '../../../lib/cn';

export interface ColorDotProps extends Omit<ComponentProps<'span'>, 'color' | 'children'> {
  /** Any CSS colour, such as `var(--lurt-success)`. @default the subtle text colour */
  color?: string | undefined;
}

/**
 * A small round mark of a colour, such as that of a label or a status, next to
 * its name. It is hidden from screen readers, since the name says it; where it
 * stands alone, name it with `aria-label`.
 */
export function ColorDot({
  className,
  color,
  style,
  'aria-label': ariaLabel,
  ...props
}: ColorDotProps) {
  return (
    <span
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      {...props}
      className={cn(
        'inline-block size-2.5 shrink-0 rounded-full bg-text-subtle motion-state',
        // Forced colours would repaint it as the page: it keeps its colour, with an edge.
        'forced-colors:border forced-colors:border-[CanvasText] forced-colors:forced-color-adjust-none',
        className,
      )}
      style={color ? { backgroundColor: color, ...style } : style}
    />
  );
}
