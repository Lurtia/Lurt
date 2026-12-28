'use client';

import { Check, Minus } from 'lucide-react';
import { useImperativeHandle, useRef, type ComponentPropsWithRef, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Crossfade } from '../../feedback/shared/crossfade';
import { IconSwap } from '../button/icon-swap';
import { withoutCounts } from '../field/without-counts';
import { useAnnounceChange } from './use-announce-change';

/** Takes every prop of a `<ul>`. */
export type PasswordRequirementsProps = ComponentPropsWithRef<'ul'>;

/** The list of rules a password has to follow, one `PasswordRequirement` each. */
export function PasswordRequirements({ className, ...props }: PasswordRequirementsProps) {
  return (
    <ul
      // Safari drops the list from a list without bullets unless it says so.
      role="list"
      {...props}
      className={cn('flex w-full flex-col gap-1 wrap-anywhere', className)}
    />
  );
}

/** Besides these, takes every prop of an `<li>`. */
export interface PasswordRequirementProps extends ComponentPropsWithRef<'li'> {
  /**
   * Whether the password follows the rule.
   * @default false
   */
  met?: boolean;
  /**
   * What a screen reader says before a rule that is followed.
   * @default 'Met'
   */
  metLabel?: string;
  /**
   * What it says before one that is not.
   * @default 'Missing'
   */
  missingLabel?: string;
  /** The rule. */
  children?: ReactNode;
}

/**
 * One rule, with a tick once it is met. Meeting it, or no longer, is announced
 * when the typing pauses. A rule that comes or goes later folds open and shut if
 * you wrap it in `<Presence>`.
 */
export function PasswordRequirement({
  met = false,
  metLabel = 'Met',
  missingLabel = 'Missing',
  className,
  children,
  ref,
  ...props
}: PasswordRequirementProps) {
  const item = useRef<HTMLLIElement>(null);
  useImperativeHandle(ref, () => item.current!, []);
  useAnnounceChange(String(met), item);

  return (
    <li
      {...props}
      ref={item}
      data-met={met ? '' : undefined}
      // The list's gap closes with the rule, and it does not slide.
      className={cn('motion-reflow [--collapse-gap:4px] [--reflow-slide:0px]', className)}
    >
      <div className="flex items-start gap-1.5 overflow-clip text-body-xs">
        {/* 14px in the 16px line of the first row of the text. */}
        <span aria-hidden className="mt-px grid size-3.5 shrink-0 [&_svg]:size-3.5">
          <IconSwap>
            {met ? <Check className="text-success" /> : <Minus className="text-text-muted" />}
          </IconSwap>
        </span>
        <div className={cn('min-w-0 motion-state', met ? 'text-text' : 'text-text-muted')}>
          <span className="sr-only">{`${met ? metLabel : missingLabel}: `}</span>
          {typeof children === 'string' ? (
            // A block of its own, so that one that wraps eases to its height.
            <Crossfade swapKey={withoutCounts(children)} as="div" resize>
              {children}
            </Crossfade>
          ) : (
            children
          )}
        </div>
      </div>
    </li>
  );
}
