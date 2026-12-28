'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { ChevronRight } from 'lucide-react';
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { TransitionList } from '../transition-list';
import { useTrailMotion } from './use-trail-motion';

/** Whether a crumb starts the trail, and so has no separator before it. */
const FirstCrumb = createContext(false);

/** The label where it is text or not there yet, else null. */
function textOf(children: ReactNode) {
  const parts = Children.toArray(children);
  const isText = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  return isText ? parts.join('') : null;
}

/**
 * The props of `nav`. Its name is "Breadcrumb"; replace it with `aria-label` to
 * translate it or to tell two trails apart.
 */
export type BreadcrumbsProps = ComponentProps<'nav'>;

/**
 * A trail of `Breadcrumb`s in a `nav` landmark. It wraps onto more lines where
 * it does not fit. Give each crumb a `key` that stays with its page, so that
 * only the crumbs that come and go are animated, and pass each one as a child
 * of its own, not grouped in a fragment or a component.
 */
export function Breadcrumbs({ className, children, ...props }: BreadcrumbsProps) {
  const trail = useRef<HTMLDivElement>(null);
  useTrailMotion(trail);

  return (
    <nav
      aria-label="Breadcrumb"
      {...props}
      // Focused only once the trail has emptied around the focus, and drawn as
      // nothing then.
      className={cn('w-fit max-w-full min-w-0 outline-hidden', className)}
    >
      <div
        ref={trail}
        className={cn(
          // 20px is a pill at one line, and stays concentric with the crumbs on more.
          'max-w-full rounded-control-md motion-state has-[li:not([inert])]:bg-surface-inset',
          'forced-colors:has-[li]:outline-1 forced-colors:has-[li]:-outline-offset-1',
          'forced-colors:has-[li]:outline-solid',
        )}
      >
        <ol className="relative flex flex-wrap items-center gap-1 has-[li:not([inert])]:p-1">
          <TransitionList itemClassName="flex max-w-full min-w-0 motion-fade">
            {/* A leaving crumb keeps the element, and so the place, it had. */}
            {Children.toArray(children)
              .filter(isValidElement)
              .map((crumb, index) => (
                <FirstCrumb key={crumb.key} value={index === 0}>
                  {crumb}
                </FirstCrumb>
              ))}
          </TransitionList>
        </ol>
      </div>
    </nav>
  );
}

export interface BreadcrumbProps extends Omit<useRender.ComponentProps<'a'>, 'className'> {
  /** Classes for the pill, merged after its own. */
  className?: string;
  /**
   * A 16px icon before the label. It is decorative: a crumb with no label needs
   * an `aria-label` on a link or button.
   */
  icon?: ReactNode;
  /**
   * The page being shown, normally the last crumb. It gets
   * `aria-current="page"` and the accent colours.
   * @default false
   */
  current?: boolean;
}

/**
 * A link with `href`, a button with only `onClick`, otherwise text. `render`
 * swaps in a router link. `ref` and all other props go to the pill. A label
 * given as text cross-fades when it changes.
 */
export function Breadcrumb({
  className,
  render,
  ref,
  href,
  icon,
  current = false,
  children,
  ...props
}: BreadcrumbProps) {
  // Text is an `a` without `href`, so that a link that becomes the current page
  // stays the same element: its colours ease over and it keeps the focus.
  const tag = href === undefined && props.onClick ? 'button' : 'a';
  const interactive = href !== undefined || tag === 'button' || Boolean(render);
  const first = useContext(FirstCrumb);
  const text = textOf(children);
  // An empty label is kept for text to fade into, or out of. A crumb that is
  // only ever an icon has none, which would add a gap after it.
  const [labelled, setLabelled] = useState(Boolean(text));
  if (!labelled && text) setLabelled(true);

  // Becoming the current page, or no longer being it, can swap the element (a
  // button for text, a router link for an `a`). The new one has no colours to
  // ease from, so it is told the ones the old one had.
  const [mountedAs] = useState(current);
  const [changed, setChanged] = useState(false);
  if (!changed && current !== mountedAs) setChanged(true);

  const pill = useRender({
    render,
    ref,
    defaultTagName: tag,
    props: mergeProps<'a'>(
      {
        href,
        ...(tag === 'button' && { type: 'button' }),
        'aria-current': current ? 'page' : undefined,
        className: cn(
          // 16px is a pill at one line; a long label wraps inside it.
          'relative flex min-h-8 min-w-0 items-center justify-center gap-2 rounded-control-sm px-3 py-1.5',
          // `anywhere`, so that a word with no break in it lets the pill shrink.
          'text-label-md wrap-anywhere',
          'outline-hidden motion-state focus-visible:shadow-focus-accent',
          current ? 'bg-accent-soft text-accent' : 'text-text-muted',
          // Forced colours drop the fill that marks the current page.
          current &&
            'forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none',
          // The focus outline is that colour too, so it stands off the fill.
          current &&
            'forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-offset-2 forced-colors:focus-visible:outline-solid',
          changed &&
            (current
              ? 'starting:bg-transparent starting:text-text-muted'
              : 'starting:bg-accent-soft starting:text-accent'),
          // The trail is a tinted fill, where surface-hover does not show.
          !current && interactive && 'cursor-pointer hover:bg-row-hover hover:text-text touch-target',
          className,
        ),
        children: (
          <>
            {/* Opens its own room, so that the label does not jump aside. */}
            <Presence present={Boolean(icon)}>
              <span aria-hidden className="shrink-0 motion-collapse-x [--collapse-gap:8px]">
                <span
                  className={cn(
                    'grid size-4 place-items-center motion-state [&_svg]:size-4',
                    current ? 'text-accent forced-colors:text-[HighlightText]' : 'text-text-muted',
                    changed && (current ? 'starting:text-text-muted' : 'starting:text-accent'),
                  )}
                >
                  {icon}
                </span>
              </span>
            </Presence>
            {text === null ? (
              children
            ) : text || labelled || !icon ? (
              // At the start, where the pill holds it while it changes width.
              <span data-crumb-label className={cn('min-w-0 text-start', !text && icon && '-ms-2')}>
                <Crossfade swapKey={text}>{text}</Crossfade>
              </span>
            ) : null}
          </>
        ),
      },
      props,
    ),
  });

  return (
    <div className="flex min-w-0 items-center gap-1">
      {/* Before the pill, so it arrives and leaves with its crumb. */}
      <Presence present={!first}>
        <span
          aria-hidden
          className="grid h-8 w-4 shrink-0 place-items-center text-text-subtle motion-fade data-ending-style:absolute"
        >
          <ChevronRight className="size-4 rtl:-scale-x-100" />
        </span>
      </Presence>
      {pill}
    </div>
  );
}
