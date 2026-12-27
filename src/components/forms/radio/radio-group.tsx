'use client';

import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';

import { cn } from '../../../lib/cn';

export interface RadioGroupProps<Value = string> extends Omit<
  BaseRadioGroup.Props<Value>,
  'className'
> {
  className?: string;
}

/** Holds the value of its radios. Name it with `aria-label` or `aria-labelledby`. */
export function RadioGroup<Value = string>({ className, ...props }: RadioGroupProps<Value>) {
  return <BaseRadioGroup {...props} className={cn('flex flex-col items-start gap-4', className)} />;
}
