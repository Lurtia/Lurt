'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { Search } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { rowFocusRing } from '../../../lib/focus-ring';
import { Presence } from '../../../lib/presence';

export type SearchButtonCollapse = 'sm' | 'md' | 'lg';

/** Besides these, takes every prop of a `<button>`, and `render`. */
export interface SearchButtonProps extends Omit<useRender.ComponentProps<'button'>, 'className'> {
  /** Merged with the pill's classes. */
  className?: string;
  /** An 18px icon. @default a magnifier */
  icon?: ReactNode;
  /** The placeholder text, which names the button. @default 'Search' */
  children?: ReactNode;
  /**
   * A key hint in a chip at the end, such as `⌘K`. It only shows the shortcut,
   * and screen readers skip it: listen for the keys yourself (`CommandPalette`
   * does), and say them with `aria-keyshortcuts`.
   */
  shortcut?: string;
  /**
   * Below this width of the window, Tailwind's `sm`, `md` or `lg`, it is a round
   * button with the icon alone, still named by its text. `false` keeps the pill.
   * @default 'sm'
   */
  collapseBelow?: SearchButtonCollapse | false;
}

// Written out, so that Tailwind finds every class.
const collapsed: Record<SearchButtonCollapse, { button: string; part: string }> = {
  sm: { button: 'max-sm:w-11 max-sm:gap-0 max-sm:ps-3.25 max-sm:pe-0', part: 'max-sm:opacity-0' },
  md: { button: 'max-md:w-11 max-md:gap-0 max-md:ps-3.25 max-md:pe-0', part: 'max-md:opacity-0' },
  lg: { button: 'max-lg:w-11 max-lg:gap-0 max-lg:ps-3.25 max-lg:pe-0', part: 'max-lg:opacity-0' },
};

/**
 * A button that looks like a search field, for a header. It only opens
 * something, such as a `CommandPalette`:
 * `<CommandPalette trigger={<SearchButton shortcut="⌘K">Search projects</SearchButton>} />`.
 */
export function SearchButton({
  className,
  render,
  ref,
  icon = <Search />,
  children = 'Search',
  shortcut,
  collapseBelow = 'sm',
  ...props
}: SearchButtonProps) {
  const collapse = collapseBelow ? collapsed[collapseBelow] : undefined;
  // What the chip shows, kept for it to fade out with.
  const [key, setKey] = useState(shortcut);
  if (shortcut && shortcut !== key) setKey(shortcut);

  return useRender({
    render,
    ref,
    defaultTagName: 'button',
    props: mergeProps<'button'>(
      {
        ...(!render && { type: 'button' as const }),
        className: cn(
          'relative flex h-11 w-90 max-w-full min-w-11 cursor-pointer items-center gap-2.5 overflow-hidden rounded-control ps-4 pe-2',
          'bg-row text-start text-body-md whitespace-nowrap text-text-muted select-none',
          'motion-resize-tinted not-disabled:hover:bg-row-hover not-disabled:hover:text-text data-popup-open:bg-row-hover',
          rowFocusRing,
          'disabled:cursor-not-allowed disabled:text-disabled-text forced-colors:disabled:text-[GrayText]',
          'forced-colors:border forced-colors:border-[ButtonText] forced-colors:disabled:border-[GrayText]',
          collapse?.button,
          className,
        ),
        children: (
          <>
            <span
              aria-hidden
              className="grid size-4.5 shrink-0 place-items-center [&_svg]:size-4.5"
            >
              {icon}
            </span>
            {/* Clipped, not truncated: an ellipsis would show while it narrows. */}
            <span className={cn('min-w-0 flex-1 overflow-hidden motion-inherited', collapse?.part)}>
              {children}
            </span>
            <Presence present={Boolean(shortcut)}>
              <span aria-hidden className="shrink-0 motion-fade">
                {/* Its own direction: `⌘K` must not read `K⌘`. */}
                <kbd
                  dir="ltr"
                  data-shortcut=""
                  className={cn(
                    'flex h-7 items-center rounded-control bg-key px-2.5 font-sans text-body-xs-medium text-text-muted motion-state',
                    'forced-colors:border forced-colors:border-[CanvasText]',
                    collapse?.part,
                  )}
                >
                  {key}
                </kbd>
              </span>
            </Presence>
          </>
        ),
      },
      props,
    ),
  });
}
