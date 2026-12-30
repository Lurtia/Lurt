'use client';

import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { flushSync } from 'react-dom';

import { cn } from '../../../lib/cn';

export interface RadioGroupProps<Value = string> extends Omit<
  BaseRadioGroup.Props<Value>,
  'className'
> {
  /** Goes on the group, merged with its own classes. */
  className?: string;
}

/** Home and End pick the first and last radio, which Base UI leaves out. */
function pickEnd(event: KeyboardEvent<HTMLDivElement>) {
  const { key, currentTarget: group, target } = event;
  if (event.defaultPrevented || (key !== 'Home' && key !== 'End')) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  // Not from a text field among the radios, nor from a group nested in this one.
  const own = (element: Element) =>
    element.getAttribute('role') === 'radio' && element.closest('[role="radiogroup"]') === group;
  if (!own(target as Element)) return;

  const radios = [...group.querySelectorAll<HTMLElement>('[role="radio"]')].filter(
    (radio) => own(radio) && radio.getAttribute('aria-disabled') !== 'true',
  );
  if (key === 'End') radios.reverse();
  const scope = group.getRootNode() as Document | ShadowRoot;
  for (const radio of radios) {
    // A hidden one does not take focus: go on to the next, as the arrows do.
    radio.focus();
    if (scope.activeElement !== radio) continue;
    event.preventDefault();
    radio.click();
    return;
  }
}

/**
 * Holds the value of its radios. Name it with `aria-label` or `aria-labelledby`.
 * A `value` of `null` picks none. To mark it invalid, put it in a `Field` with
 * the message, or set `aria-invalid`.
 */
export function RadioGroup<Value = string>({
  className,
  ref,
  value,
  defaultValue,
  onValueChange,
  onKeyDown,
  ...props
}: RadioGroupProps<Value>) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);

  // Base UI does not follow a form reset, so the uncontrolled value lives here.
  // A reset goes back to the default of the last render, as native radios do:
  // after a form action of React that is what has just been saved.
  const latest = useRef(defaultValue);
  useLayoutEffect(() => {
    latest.current = defaultValue;
  });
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
        flushSync(() => setOwnValue(() => latest.current));
        // The reset unchecks them even where the value stays.
        for (const input of inputs) {
          input.checked = input.previousElementSibling?.getAttribute('aria-checked') === 'true';
        }
      });
    };
    scope.addEventListener('reset', onReset, true);
    return () => scope.removeEventListener('reset', onReset, true);
  }, []);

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
      onKeyDown={(event) => {
        onKeyDown?.(event);
        pickEnd(event);
      }}
      className={cn('flex flex-col items-start gap-4', className)}
    />
  );
}
