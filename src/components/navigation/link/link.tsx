'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { useState, type MouseEvent } from 'react';

import { cn } from '../../../lib/cn';
import { linkVariants } from './link-variants';

export type LinkVariant = 'inline' | 'quiet' | 'external' | 'arrow';

/** Besides these, takes every prop of an `<a>`, and `render`. */
export interface LinkProps extends useRender.ComponentProps<'a'> {
  /**
   * The Figma "Type" property. `inline` is in the accent colour; `quiet` is in
   * the text colour until it is pointed at; `external` adds an icon and opens in
   * a new tab; `arrow` adds an arrow, for a link that leads on.
   * @default 'inline'
   */
  variant?: LinkVariant;
  /**
   * Leads nowhere: it has no `href`, is `aria-disabled` and out of the Tab
   * order, and `render` is left aside.
   * @default false
   */
  disabled?: boolean;
  /**
   * What screen readers hear after the text of a link that opens in a new tab.
   * Translate it; an empty string says nothing.
   * @default 'opens in a new tab'
   */
  newTabLabel?: string;
}

const icons = { external: ExternalLink, arrow: ArrowRight };

/**
 * Text that takes you somewhere. `render` swaps in a router's link:
 * `<Link render={<RouterLink to="/docs" />}>`.
 */
export function Link({
  variant = 'inline',
  disabled = false,
  newTabLabel = 'opens in a new tab',
  className,
  render,
  ref,
  href,
  target: targetProp,
  rel: relProp,
  onClick,
  children,
  ...props
}: LinkProps) {
  const target = targetProp ?? (variant === 'external' ? '_blank' : undefined);
  const rel = relProp ?? (target === '_blank' ? 'noopener noreferrer' : undefined);
  const Icon = variant === 'external' || variant === 'arrow' ? icons[variant] : undefined;

  // With `render`, becoming disabled or usable again swaps the element. The new
  // one has no colour to ease from, so it is told the one the old one had.
  const [mountedAs] = useState(disabled);
  const [changed, setChanged] = useState(false);
  if (!changed && disabled !== mountedAs) setChanged(true);

  return useRender({
    defaultTagName: 'a',
    render: disabled ? undefined : render,
    ref,
    props: mergeProps<'a'>(
      disabled
        ? {
            role: 'link',
            'aria-disabled': true,
            onClick: (event: MouseEvent) => event.preventDefault(),
          }
        : { href, target, rel, onClick },
      {
        ...props,
        className: cn(
          linkVariants({ variant }),
          changed &&
            (disabled
              ? variant === 'quiet'
                ? 'starting:text-text'
                : 'starting:text-accent'
              : 'starting:text-disabled-text'),
          className,
        ),
        children: (
          <>
            {/* One flex item, so that the spaces between its parts stay. */}
            <span className="min-w-0">{children}</span>
            {Icon ? <Icon aria-hidden className="size-3.5 shrink-0 rtl:-scale-x-100" /> : null}
            {target === '_blank' && !disabled && newTabLabel ? (
              <>
                {/* Not in the span, whose ends are trimmed from a name. */}{' '}
                <span className="sr-only">({newTabLabel})</span>
              </>
            ) : null}
          </>
        ),
      },
    ),
  });
}
