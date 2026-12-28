'use client';

import { CheckboxGroup as BaseCheckboxGroup } from '@base-ui/react/checkbox-group';
import { Field } from '@base-ui/react/field';
import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { AutoHeight } from '../field/auto-height';
import { GroupMessage } from './group-message';
import { present } from './present';

export type CheckboxGroupLayout = 'vertical' | 'horizontal' | 'tiles' | 'nested';

/**
 * Besides these, takes every prop of Base UI's `CheckboxGroup`, among them
 * `allValues` for a parent checkbox. Give it a `label`, or an `aria-label`.
 */
export interface CheckboxGroupProps extends Omit<
  BaseCheckboxGroup.Props,
  'className' | 'children'
> {
  /** The name of the group. */
  label?: ReactNode;
  /** A line under the label. */
  description?: ReactNode;
  /**
   * Marks the group and its boxes invalid. A message is shown under the options;
   * `true` marks them without one. Without it, what a Base UI `Form` or the
   * browser's validation reports is shown.
   */
  error?: ReactNode;
  /**
   * How the options are laid out. `tiles` is for `CheckboxTile`s; `nested`
   * indents everything but the `parent` checkbox.
   * @default 'vertical'
   */
  layout?: CheckboxGroupLayout;
  /** The name under which the checked values are sent with a form. */
  name?: string;
  /** Goes on the group, merged with its own classes. */
  className?: string;
  /** `Checkbox`es, or `CheckboxTile`s, each with a `value`. */
  children?: ReactNode;
}

const layouts: Record<CheckboxGroupLayout, string> = {
  vertical: 'flex-col items-start gap-3',
  horizontal: 'flex-row flex-wrap items-start gap-x-6 gap-y-3',
  // 2px apart, with small corners where two tiles meet.
  tiles: [
    'flex-col gap-0.5',
    '[&>*:not(:first-child)]:rounded-t-[6px] [&>*:not(:last-child)]:rounded-b-[6px]',
  ].join(' '),
  // Under the text of the parent: a 20px box and a 10px gap.
  nested: 'flex-col items-start gap-3 [&>*:not(:has([data-parent]))]:ms-7.5',
};

/**
 * Calls `reset` when the form of the checkboxes in `group` is reset, which Base
 * UI does not follow.
 */
function useGroupReset(group: RefObject<HTMLElement | null>, reset: () => void) {
  const latest = useRef(reset);
  useEffect(() => {
    latest.current = reset;
  });

  useEffect(() => {
    const element = group.current;
    if (!element) return;
    const scope = element.getRootNode();
    let pending: ReturnType<typeof setTimeout>;
    const onReset = (event: Event) => {
      const inputs = [...element.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
      if (!inputs.some((input) => input.form === event.target)) return;
      // Each checkbox first puts its input back to what it shows, in a timer of
      // its own, which may have been set after this one: wait one more.
      pending = setTimeout(() => {
        pending = setTimeout(() => {
          if (!event.defaultPrevented) latest.current();
        });
      });
    };
    // Capture: a `form` attribute can point at a form anywhere in the document.
    scope.addEventListener('reset', onReset, true);
    return () => {
      scope.removeEventListener('reset', onReset, true);
      clearTimeout(pending);
    };
  }, [group]);
}

/**
 * Related checkboxes under one label, with one description and one message. Its
 * value is the list of checked values; with `allValues`, a `parent` checkbox
 * checks or clears them all.
 */
export function CheckboxGroup({
  className,
  label,
  description,
  error,
  layout = 'vertical',
  name,
  disabled,
  value,
  defaultValue,
  onValueChange,
  children,
  ref,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  ...props
}: CheckboxGroupProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current!, []);

  // Base UI does not follow a form reset, so the uncontrolled value lives here.
  const [initial] = useState(() => defaultValue ?? []);
  const [own, setOwn] = useState(initial);
  useGroupReset(root, () => setOwn(initial));

  const hasLabel = present(label);
  const hasDescription = present(description);
  const labelledBy = ariaLabelledBy ?? (hasLabel ? `${id}label` : undefined);
  const describedBy = [hasDescription && `${id}description`, ariaDescribedBy]
    .filter(Boolean)
    .join(' ');
  const headText = cn(
    'block motion-state',
    disabled
      ? 'text-disabled-text forced-colors:text-[GrayText]'
      : 'in-[fieldset:disabled]:text-disabled-text forced-colors:in-[fieldset:disabled]:text-[GrayText]',
  );

  return (
    // Without a box of its own: the group is the element that shows.
    <Field.Root
      className="contents"
      name={name}
      disabled={disabled ?? false}
      invalid={present(error) || undefined}
    >
      <BaseCheckboxGroup
        {...props}
        ref={root}
        data-field=""
        data-marked={present(error) || undefined}
        disabled={disabled ?? false}
        value={value ?? own}
        onValueChange={(next, details) => {
          onValueChange?.(next, details);
          if (!details.isCanceled) setOwn(next);
        }}
        aria-disabled={disabled || undefined}
        aria-label={ariaLabel}
        {...(labelledBy && { 'aria-labelledby': labelledBy })}
        {...(describedBy && { 'aria-describedby': describedBy })}
        className={cn(
          // Anywhere, or a word too long for the line widens the page.
          // Full width, like a field, so that a longer message does not widen it.
          'flex w-full min-w-0 flex-col wrap-anywhere',
          // The boxes of an invalid group.
          '[&_[role=checkbox][data-invalid][data-unchecked]:not([data-disabled])]:border-danger',
          className,
        )}
      >
        {/* An announced message starts with this name, not with an option's. */}
        {hasLabel ? null : (
          <span data-field-label="" hidden>
            {ariaLabel}
          </span>
        )}
        <AutoHeight>
          <Presence present={hasLabel || hasDescription}>
            <div className="flex flex-col pb-2.5 motion-fade">
              <Presence present={hasLabel}>
                <span className="motion-fade">
                  <span
                    id={`${id}label`}
                    data-field-label=""
                    className={cn('text-label-sm text-text', headText)}
                  >
                    <Crossfade swapKey={typeof label === 'string' ? `text:${label}` : 'node'}>
                      {label}
                    </Crossfade>
                  </span>
                </span>
              </Presence>
              <Presence present={hasDescription}>
                <span className="pt-0.5 motion-fade">
                  <span
                    id={`${id}description`}
                    className={cn('text-body-xs text-text-muted', headText)}
                  >
                    <Crossfade
                      swapKey={typeof description === 'string' ? `text:${description}` : 'node'}
                    >
                      {description}
                    </Crossfade>
                  </span>
                </span>
              </Presence>
            </div>
          </Presence>
        </AutoHeight>
        {/* As wide as the group, for a row that fills it; an option hugs. */}
        <div className={cn('flex self-stretch *:max-w-full *:min-w-0', layouts[layout])}>
          {children}
        </div>
        <GroupMessage error={error} />
      </BaseCheckboxGroup>
    </Field.Root>
  );
}
