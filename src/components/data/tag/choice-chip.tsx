'use client';

import { Toggle as BaseToggle } from '@base-ui/react/toggle';
import { Check } from 'lucide-react';
import { useContext, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { swapKey } from '../../feedback/alert/swap-key';
import { ToggleGroupContext } from '../../forms/toggle/toggle-group-context';
import { CrossFade } from '../internal/cross-fade';
import { useListKey } from '../internal/list-motion';
import { choiceChipVariants } from './tag-variants';

export type ChoiceChipSize = 'sm' | 'md';

export interface ChoiceChipProps extends Omit<BaseToggle.Props, 'className' | 'children'> {
  className?: string;
  /** 28 or 32px high. @default 'sm' */
  size?: ChoiceChipSize;
  /** The label. It names the chip, so keep it the same whether selected or not. */
  children?: ReactNode;
}

const checkSize: Record<ChoiceChipSize, { slot: string; icon: string }> = {
  sm: { slot: 'group-data-pressed/chip:w-3.5', icon: 'size-3.5' },
  md: { slot: 'group-data-pressed/chip:w-4', icon: 'size-4' },
};

/**
 * A small on/off filter: a toggle button, selected when `pressed`. In a
 * `ToggleGroup` of `variant="separate"`, give each a `value`; a chip that joins or
 * leaves the group unfolds or folds away. A wrapping group whose chips come and
 * go should also `render={<TagGroup />}`, so that none jumps between lines.
 */
export function ChoiceChip({ className, size = 'sm', children, ...props }: ChoiceChipProps) {
  // The library's group animates the children that carry their list key.
  const group = useContext(ToggleGroupContext);
  const listKey = useListKey();

  return (
    <BaseToggle
      data-slot="choice-chip"
      data-list-key={group ? listKey : undefined}
      {...props}
      className={cn(choiceChipVariants({ size }), className)}
    >
      <span
        aria-hidden
        className={cn(
          'flex w-0 shrink-0 justify-center overflow-clip opacity-0 motion-chip-check',
          'group-data-pressed/chip:me-1 group-data-pressed/chip:opacity-100',
          checkSize[size].slot,
        )}
      >
        <Check className={cn('shrink-0', checkSize[size].icon)} />
      </span>
      <span className="flex min-w-0">
        <CrossFade inline id={swapKey(children)} className="min-h-4 max-w-full">
          <span className="truncate [&>svg]:inline">{children}</span>
        </CrossFade>
      </span>
    </BaseToggle>
  );
}
