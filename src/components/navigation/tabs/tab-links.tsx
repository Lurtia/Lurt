'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import {
  cloneElement,
  createContext,
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactElement,
} from 'react';

import { cn } from '../../../lib/cn';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { useIndicator } from '../../../lib/use-indicator';
import { useListEntries } from '../../data/internal/list-motion';
import { focus, type TabsVariant } from './tabs';
import { reveal } from './use-tab-list';

const VariantContext = createContext<TabsVariant>('underline');

/** The link of the page that is open. The indicator leaves one that is going at once. */
const current = '[aria-current]:not([aria-current="false"], [data-exiting])';

export interface TabLinksProps extends ComponentProps<'nav'> {
  /** The look of `Tabs`. @default 'underline' */
  variant?: TabsVariant;
  /** Names the navigation: "Project sections". */
  'aria-label'?: string;
}

const box: Record<TabsVariant, string> = {
  pill: cn(
    'w-max scroll-px-8 rounded-control bg-surface-hover p-1',
    'forced-colors:outline-1 forced-colors:outline-solid forced-colors:outline-[CanvasText]',
  ),
  // The padding is room for a focus ring inside the scrolling box.
  underline: '-m-1 w-max max-w-[calc(100%+0.5rem)] scroll-px-8 p-1',
};

const row: Record<TabsVariant, string> = { pill: 'gap-1', underline: 'items-end gap-2' };

const indicator: Record<TabsVariant, string> = {
  pill: 'rounded-control bg-accent forced-colors:bg-[Highlight]',
  // 2px along the bottom, under the label: the link has 8px padding each side.
  underline: cn(
    'after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-accent',
    'forced-colors:after:bg-[Highlight]',
  ),
};

/**
 * Tabs that are links, for the pages of one section: a `<nav>` of `TabLink`s, in
 * the looks of `Tabs`. It is navigation, not the ARIA tabs pattern: every link
 * is a Tab stop, Enter follows it, and the one that is open has
 * `aria-current="page"`. It scrolls sideways when they do not fit. For panels
 * on one page, use `Tabs`.
 */
export function TabLinks({
  variant = 'underline',
  className,
  children,
  ref,
  ...props
}: TabLinksProps) {
  const nav = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => nav.current as HTMLElement, []);
  const marker = useIndicator<HTMLDivElement>(current);
  const links = useLinkMotion(children, marker.ref);

  // The open link stays in view, here and after it changes.
  useLayoutEffect(() => {
    const element = nav.current;
    if (!element) return;
    let shown: HTMLElement | null = null;
    let stop: (() => void) | undefined;
    const follow = (smooth: boolean) => {
      shown = element.querySelector<HTMLElement>(current);
      stop?.();
      stop = shown ? reveal(element, smooth, shown) : undefined;
    };
    follow(false);
    const mutation = new MutationObserver(() => {
      if (element.querySelector(current) !== shown) follow(!prefersReducedMotion());
    });
    mutation.observe(element, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['aria-current', 'data-exiting'],
    });
    let width = element.clientWidth;
    const resize = new ResizeObserver(() => {
      if (width === element.clientWidth) return;
      width = element.clientWidth;
      follow(false);
    });
    resize.observe(element);
    return () => {
      stop?.();
      mutation.disconnect();
      resize.disconnect();
    };
  }, []);

  return (
    <nav
      {...props}
      ref={nav}
      data-variant={variant}
      className={cn(
        'max-w-full min-w-0 overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none]',
        box[variant],
        className,
      )}
    >
      <div
        ref={marker.ref}
        // Until the current link is measured, as in server HTML, it paints itself.
        data-measured={marker.style ? '' : undefined}
        className={cn('relative isolate flex w-max', row[variant])}
      >
        {marker.style ? (
          <span
            aria-hidden
            data-indicator=""
            data-hidden={marker.hidden || undefined}
            style={marker.style}
            className={cn('motion-indicator pointer-events-none -z-10', indicator[variant])}
          />
        ) : null}
        <VariantContext.Provider value={variant}>{links}</VariantContext.Provider>
      </div>
    </nav>
  );
}

/** Links that are added fold open, and removed ones fold shut. */
function useLinkMotion(
  children: ComponentProps<'nav'>['children'],
  row: { current: HTMLElement | null },
) {
  const list = useListEntries(children);
  const known = useRef<Set<string>>(null);
  const running = useRef(new Map<string, Animation>());

  useLayoutEffect(() => {
    const container = row.current;
    if (!container) return;
    const links = new Map(
      Array.from(container.querySelectorAll<HTMLElement>(':scope > [data-list-key]'), (link) => [
        link.dataset.listKey!,
        link,
      ]),
    );
    const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
    const still = prefersReducedMotion();
    const folded = (link: HTMLElement): [Keyframe, Keyframe] => {
      const style = getComputedStyle(link);
      const opacity = style.opacity || '1';
      if (still) return [{ opacity: 0 }, { opacity }];
      const clipped = { minWidth: '0px', overflow: 'clip', justifyContent: 'flex-start' };
      return [
        {
          ...clipped,
          width: '0px',
          paddingInline: '0px',
          marginInlineStart: `${-gap}px`,
          opacity: 0,
        },
        {
          ...clipped,
          width: `${link.getBoundingClientRect().width}px`,
          paddingInline: style.paddingInline,
          marginInlineStart: '0px',
          opacity,
        },
      ];
    };

    for (const { key, exiting } of list.entries) {
      const link = links.get(key);
      const animation = running.current.get(key);
      if (exiting) {
        if (!link || typeof link.animate !== 'function') {
          list.remove(key);
          continue;
        }
        if (link.hasAttribute('data-exiting')) continue;
        link.inert = true;
        link.setAttribute('aria-hidden', 'true');
        link.setAttribute('data-exiting', '');
        const [shut, open] = folded(link);
        animation?.cancel();
        const exit = link.animate([open, shut], {
          ...motionTiming(link, 'base', 'standard'),
          fill: 'forwards',
        });
        running.current.set(key, exit);
        exit.finished.then(
          () => list.remove(key),
          () => {},
        );
      } else if (link && typeof link.animate === 'function') {
        const back = link.hasAttribute('data-exiting');
        if (!back && (!known.current || known.current.has(key))) continue;
        animation?.cancel();
        link.inert = false;
        link.removeAttribute('aria-hidden');
        link.removeAttribute('data-exiting');
        running.current.set(key, link.animate(folded(link), motionTiming(link, 'base', 'standard')));
      }
    }
    known.current = new Set(list.entries.map((entry) => entry.key));
  });

  return list.entries.map((entry) =>
    cloneElement(entry.element as ReactElement<{ 'data-list-key': string }>, {
      key: entry.key,
      'data-list-key': entry.key,
    }),
  );
}

const link = cn(
  'group/tab relative flex cursor-pointer justify-center gap-2 whitespace-nowrap select-none touch-target',
  'text-label-md text-text-muted no-underline motion-indicated',
  'not-aria-[current]:hover:text-text',
  focus,
);

const look: Record<TabsVariant, string> = {
  pill: cn(
    'h-9 items-center rounded-control px-4 not-data-exiting:aria-[current]:text-on-accent',
    'before:absolute before:inset-0 before:-z-20 before:rounded-control before:motion-state',
    'hover:before:bg-surface-pressed',
    // The label sits on the indicator, without the backplate that would hide it.
    'forced-colors:not-data-exiting:aria-[current]:text-[HighlightText]',
    'forced-colors:not-data-exiting:aria-[current]:forced-color-adjust-none',
    '[:not([data-measured])>&]:aria-[current]:bg-accent',
    'forced-colors:[:not([data-measured])>&]:aria-[current]:bg-[Highlight]',
  ),
  underline: 'h-[37px] items-start rounded-sm px-2 pt-2.5 not-data-exiting:aria-[current]:text-accent',
};

export interface TabLinkProps extends useRender.ComponentProps<'a'> {
  /**
   * This is the page that is open: sets `aria-current="page"`. A router's link
   * given to `render` may set that itself.
   * @default false
   */
  current?: boolean;
}

/** One link of `TabLinks`. Give your router's link as `render`. */
export function TabLink({
  current = false,
  render,
  className,
  ref,
  children,
  ...props
}: TabLinkProps) {
  const variant = useContext(VariantContext);
  return useRender({
    defaultTagName: 'a',
    render,
    ref,
    props: mergeProps<'a'>(
      {
        ...(current && { 'aria-current': 'page' as const }),
        className: cn(link, look[variant], className),
        children: (
          <>
            {children}
            {/* The hover hint, and the line of the open link before the
                indicator is measured. */}
            {variant === 'underline' ? (
              <span
                aria-hidden
                className={cn(
                  'absolute inset-x-2 bottom-0 -z-20 h-0.5 rounded-full bg-line-input opacity-0',
                  'motion-state group-hover/tab:opacity-100',
                  '[:not([data-measured])>[aria-current]>&]:bg-accent',
                  '[:not([data-measured])>[aria-current]>&]:opacity-100',
                )}
              />
            ) : null}
          </>
        ),
      },
      props,
    ),
  });
}
