import type { ComponentProps } from 'react';

import { cn } from '../../../lib/cn';

/**
 * The decorative slot before the label of an option. An icon given on its own is
 * 16px; an avatar or a dot keeps its size.
 */
export function Leading({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      aria-hidden
      data-leading=""
      {...props}
      className={cn('grid shrink-0 place-items-center [&>svg]:size-4', className)}
    />
  );
}
