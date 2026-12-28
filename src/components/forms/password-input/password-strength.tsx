'use client';

import { Meter } from '@base-ui/react/meter';
import { useCallback, useRef, type ComponentPropsWithRef } from 'react';

import { cn } from '../../../lib/cn';
import { Crossfade } from '../../feedback/shared/crossfade';
import { withoutCounts } from '../field/without-counts';
import { useAnnounceChange } from './use-announce-change';

/** From nothing typed to a password that is hard to guess. */
export type PasswordStrengthLevel = 'empty' | 'weak' | 'fair' | 'good' | 'strong';

const levels: Record<
  PasswordStrengthLevel,
  { value: number; bar: string; text: string; caption: string }
> = {
  empty: {
    value: 0,
    bar: '',
    text: 'text-text-muted',
    caption: 'Use 8 characters or more.',
  },
  weak: { value: 1, bar: 'bg-danger', text: 'text-danger', caption: 'Weak: easy to guess.' },
  fair: {
    value: 2,
    bar: 'bg-warning',
    text: 'text-warning',
    caption: 'Fair: add a number or a symbol.',
  },
  good: { value: 3, bar: 'bg-accent', text: 'text-accent', caption: 'Good password.' },
  strong: { value: 4, bar: 'bg-success', text: 'text-success', caption: 'Strong password.' },
};

const segments = [1, 2, 3, 4];

/**
 * Besides these, takes every prop of a `<div>`. `aria-label` and
 * `aria-labelledby` name the meter inside; give the whole an `id` to describe the
 * password's field with it.
 */
export interface PasswordStrengthProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /**
   * How strong the password is. Judging that is up to you.
   * @default 'empty'
   */
  level?: PasswordStrengthLevel;
  /**
   * The words under the bars, for advice of your own or another language. An
   * empty string leaves the bars alone. Each level has its own by default.
   */
  children?: string;
}

/**
 * A `meter` of four bars, and a sentence under it that says the same. A new level
 * is announced once the typing pauses.
 */
export function PasswordStrength({
  level = 'empty',
  children,
  className,
  ref,
  'aria-label': label = 'Password strength',
  'aria-labelledby': labelledBy,
  ...props
}: PasswordStrengthProps) {
  const { value, bar, text, caption } = levels[level];
  const words = children ?? caption;

  const message = useRef<HTMLDivElement>(null);
  const key = `${level}:${withoutCounts(words)}`;
  useAnnounceChange(key, message);

  // A meter has to have a value in words: the bars' own, when there are none.
  const valueText = useCallback(() => words || caption, [words, caption]);

  return (
    <div
      {...props}
      ref={ref}
      data-level={level}
      className={cn('flex w-full flex-col wrap-anywhere', className)}
    >
      <Meter.Root
        value={value}
        min={0}
        max={segments.length}
        getAriaValueText={valueText}
        aria-label={label}
        aria-labelledby={labelledBy}
        className="flex gap-1"
      >
        {segments.map((segment) => (
          <span
            key={segment}
            data-filled={segment <= value ? '' : undefined}
            className={cn(
              'h-1 flex-1 rounded-full motion-state',
              // Forced colours drop the fills: an outline, and Highlight in it.
              'forced-colors:outline-1 forced-colors:outline-solid forced-colors:-outline-offset-1',
              segment <= value
                ? [bar, 'forced-colors:bg-[Highlight] forced-colors:outline-[Highlight]']
                : 'bg-neutral-soft forced-colors:outline-[CanvasText]',
            )}
          />
        ))}
      </Meter.Root>
      <div ref={message} className="text-body-xs">
        <Crossfade swapKey={key} as="div" resize>
          {words ? <span className={cn('block pt-1.5', text)}>{words}</span> : null}
        </Crossfade>
      </div>
    </div>
  );
}
