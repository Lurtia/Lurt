'use client';

import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { cn } from '../../../lib/cn';

export interface RadioGroupProps<Value = string> extends Omit<
  BaseRadioGroup.Props<Value>,
  'className'
> {
  className?: string;
}

/**
 * Holds the value of its radios. Name it with `aria-label` or `aria-labelledby`.
 * A `value` of `null` picks none.
 */
export function RadioGroup<Value = string>({
  className,
  ref,
  value,
  defaultValue,
  onValueChange,
  ...props
}: RadioGroupProps<Value>) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);

  // Base UI does not follow a form reset, so the uncontrolled value lives here.
  const [initial] = useState(() => defaultValue);
  const [ownValue, setOwnValue] = useState(() => defaultValue);
  const current = value !== undefined ? value : ownValue;

  useEffect(() => {
    const group = root.current;
    if (!group) return;
    const scope = group.getRootNode();
    const onReset = (event: Event) => {
      // The form resets its inputs after this event, unless a listener cancels it.
      setTimeout(() => {
        if (event.defaultPrevented) return;
        const inputs = [...group.querySelectorAll<HTMLInputElement>('input[type="radio"]')].filter(
          (input) => input.form === event.target,
        );
        if (inputs.length === 0) return;
        flushSync(() => setOwnValue(() => initial));
        // The reset unchecks them even where the value stays.
        for (const input of inputs) {
          input.checked = input.previousElementSibling?.getAttribute('aria-checked') === 'true';
        }
      });
    };
    scope.addEventListener('reset', onReset, true);
    return () => scope.removeEventListener('reset', onReset, true);
  }, [initial]);

  return (
    <BaseRadioGroup
      {...props}
      ref={root}
      // `undefined` would tell Base UI that it holds the value itself.
      value={(current === undefined ? null : current) as Value}
      onValueChange={(next, details) => {
        onValueChange?.(next, details);
        if (!details.isCanceled) setOwnValue(() => next);
      }}
      className={cn('flex flex-col items-start gap-4', className)}
    />
  );
}
