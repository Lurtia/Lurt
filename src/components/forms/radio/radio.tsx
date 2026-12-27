'use client';

import { Radio as BaseRadio } from '@base-ui/react/radio';

import { cn } from '../../../lib/cn';
import { Choice, type ChoiceTextProps } from '../choice/choice';

export type RadioSize = 'sm' | 'md';

const circle = [
  'grid shrink-0 place-items-center rounded-full border-[1.5px] outline-hidden motion-state',
  'focus-visible:shadow-focus-accent',
  'data-unchecked:not-data-disabled:border-line-input data-unchecked:not-data-disabled:bg-surface',
  'data-unchecked:not-data-disabled:group-hover/choice:bg-surface-hover',
  'data-checked:not-data-disabled:border-accent data-checked:not-data-disabled:bg-accent',
  'data-checked:not-data-disabled:group-hover/choice:border-accent-hover',
  'data-checked:not-data-disabled:group-hover/choice:bg-accent-hover',
  'text-on-accent data-disabled:bg-disabled-bg data-disabled:text-disabled-text',
  'data-disabled:data-unchecked:border-line data-disabled:data-checked:border-disabled-bg',
];

const sizes: Record<RadioSize, { control: string; dot: string }> = {
  sm: { control: 'size-4', dot: 'size-[6.4px]' },
  md: { control: 'size-5', dot: 'size-2' },
};

export interface RadioProps<Value = string>
  extends Omit<BaseRadio.Root.Props<Value>, 'className' | 'children'>, ChoiceTextProps {
  /** Goes on the outermost element; other props go on the control. */
  className?: string;
  /** @default 'sm' */
  size?: RadioSize;
}

/** One choice out of several. Put it in a `RadioGroup`. */
export function Radio<Value = string>({
  className,
  size = 'sm',
  label,
  description,
  ...props
}: RadioProps<Value>) {
  return (
    <Choice className={className} label={label} description={description}>
      {(aria) => (
        <BaseRadio.Root {...aria} {...props} className={cn(circle, sizes[size].control)}>
          <BaseRadio.Indicator
            className={cn('rounded-full bg-current motion-swap', sizes[size].dot)}
          />
        </BaseRadio.Root>
      )}
    </Choice>
  );
}
