'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type ReactElement,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { rowFocusRing } from '../../../lib/focus-ring';
import { TransitionList } from '../transition-list';
import { paginationRange } from './pagination-range';

/** What a pager item is: a page number or one of the arrows. */
export type PaginationItemVariant = 'number' | 'previous' | 'next';

/**
 * An element to draw a link with, such as a router's link, or a function that
 * takes the props of the link and returns one.
 */
export type PaginationRender<State = { disabled: boolean }> =
  ReactElement | ((props: ComponentProps<'a'>, state: State) => ReactElement);

export interface PaginationItemProps extends Omit<
  BaseButton.Props,
  'className' | 'type' | 'render' | 'ref'
> {
  /** The `<button>`, or the link. */
  ref?: Ref<HTMLElement>;
  /** Extra classes on the button or link. */
  className?: string;
  /**
   * The Figma `Type` property. The arrows have an icon and are named
   * "Previous page" and "Next page"; pass `aria-label` to translate them.
   * @default 'number'
   */
  variant?: PaginationItemVariant;
  /** Marks the page being shown, with `aria-current="page"`. @default false */
  current?: boolean;
  /**
   * Makes the item a link to this address. A disabled link leads nowhere, and is
   * marked with `aria-disabled`.
   */
  href?: string;
  /**
   * Another element or component in place of the `<button>`, or with `href` in
   * place of the `<a>`, such as a router's link. A disabled link drawn with it
   * keeps its `href`, which a router's link cannot do without, and cancels its
   * own clicks.
   */
  render?: PaginationRender;
}

const arrows = {
  previous: { label: 'Previous page', icon: <ChevronLeft className="size-4 rtl:rotate-180" /> },
  next: { label: 'Next page', icon: <ChevronRight className="size-4 rtl:rotate-180" /> },
};

const itemClasses = (current: boolean) =>
  cn(
    'relative isolate grid size-9 shrink-0 cursor-pointer touch-manipulation place-items-center rounded-control select-none touch-target',
    'text-label-md text-text no-underline motion-indicated',
    rowFocusRing,
    'before:absolute before:inset-0 before:-z-10 before:rounded-control before:motion-state',
    'data-disabled:cursor-not-allowed data-disabled:text-disabled-text',
    'forced-colors:data-disabled:text-[GrayText]',
    current
      ? [
          'bg-accent text-on-accent data-disabled:bg-disabled-bg',
          // Forced colours paint over backgrounds; without these the current
          // page would look like any other.
          'forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]',
          'forced-colors:forced-color-adjust-none forced-colors:data-disabled:bg-[GrayText]',
          'forced-colors:data-disabled:text-[HighlightText]',
        ]
      : 'not-data-disabled:hover:before:bg-surface-hover not-data-disabled:active:before:bg-surface-pressed',
  );

/** One round item of a pager: a page number or an arrow. */
export function PaginationItem({
  className,
  variant = 'number',
  current = false,
  href,
  render,
  children,
  ...props
}: PaginationItemProps) {
  const arrow = variant === 'number' ? undefined : arrows[variant];
  const look = {
    className: cn(itemClasses(current), className),
    children: children ?? arrow?.icon,
  };
  const named = {
    'aria-label': arrow?.label,
    'aria-current': current ? ('page' as const) : undefined,
  };

  if (href !== undefined) {
    return <ItemLink {...named} {...props} {...look} href={href} render={render} />;
  }
  return (
    <BaseButton
      {...named}
      focusableWhenDisabled
      {...props}
      {...look}
      render={render as BaseButton.Props['render']}
    />
  );
}

/**
 * The item as a link. It stays an `a`, or what `render` gives, while it is
 * disabled: another element would start the labels of the pager over.
 */
function ItemLink({
  href,
  render,
  ref,
  disabled = false,
  focusableWhenDisabled = true,
  nativeButton: _,
  style,
  onClick,
  ...props
}: Omit<PaginationItemProps, 'type' | 'current'> & { href: string }) {
  return useRender({
    defaultTagName: 'a',
    render: render as useRender.RenderProp<{ disabled: boolean }> | undefined,
    ref,
    state: { disabled },
    props: mergeProps<'a'>(
      disabled
        ? {
            // Without an address it is no link to a browser or a crawler.
            ...(render ? { href } : { role: 'link' }),
            'aria-disabled': true,
            tabIndex: focusableWhenDisabled ? 0 : -1,
          }
        : { href },
      {
        ...(props as ComponentProps<'a'>),
        style: typeof style === 'function' ? style({ disabled }) : style,
        onClick: disabled
          ? (event: MouseEvent) => event.preventDefault()
          : (onClick as ComponentProps<'a'>['onClick']),
      },
    ),
  });
}

/**
 * One number in a slot. Once it is leaving, `onGone` runs when it has finished
 * fading. Not `transitionend`: a number replaced before its fade began never
 * sends one.
 */
function Label({
  leaving,
  onGone,
  ...props
}: ComponentProps<'span'> & { leaving: boolean; onGone: () => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const gone = useRef(onGone);

  useLayoutEffect(() => {
    gone.current = onGone;
  });

  useEffect(() => {
    if (!leaving) return;
    let cancelled = false;
    const wait = () => {
      const running = ref.current?.getAnimations?.() ?? [];
      if (running.length === 0) return gone.current();
      // Retargeted animations reject; whatever replaced them is waited for too.
      void Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
        if (!cancelled) wait();
      });
    };
    wait();
    return () => {
      cancelled = true;
    };
  }, [leaving]);

  return (
    <span
      ref={ref}
      aria-hidden={leaving || undefined}
      data-leaving={leaving ? '' : undefined}
      {...props}
    />
  );
}

/**
 * The label of a slot. When the slot's content changes, a number that stays in
 * the pager glides to its new slot (drawn once in each, so the two cross-fade
 * on the same spot), and one that leaves or arrives takes a step the way the
 * numbers are moving, out of sight before it reaches a neighbour.
 */
function SlotLabel({
  slot,
  items,
  before,
  direction,
}: {
  slot: number;
  items: (number | string)[];
  before: (number | string)[];
  direction: 1 | -1;
}) {
  const item = items[slot]!;

  // What the slot shows, last, and what it showed before and may still be
  // fading out: paging again quickly must not cut a fade short.
  const [seen, setSeen] = useState([item]);
  if (seen.at(-1) !== item) setSeen([...seen.filter((value) => value !== item), item]);
  const forget = (gone: number | string) =>
    setSeen((values) => values.filter((value) => value !== gone || value === values.at(-1)));

  const text = (value: number | string) => (typeof value === 'number' ? value : '…');
  // A distance in slots, towards the end of the pager.
  const offset = (slots: number) =>
    ({
      '--step': `calc(var(--pagination-direction, 1) * ${slots} * (100% + 0.25rem))`,
    }) as CSSProperties;
  const box =
    // A number too long for a shrunk item is written smaller rather than run over.
    'pointer-events-none col-start-1 row-start-1 grid size-full place-items-center motion-step ' +
    '[font-size:min(1em,calc(100cqi/var(--pagination-digits,1)*1.6))]';

  const labels = seen.map((value) => {
    if (value !== item) {
      const to = items.indexOf(value);
      return (
        <Label
          key={value}
          leaving
          onGone={() => forget(value)}
          data-label={value}
          style={offset(to === -1 ? -direction : to - slot)}
          className={cn(
            box,
            'opacity-0 motion-safe:[translate:var(--step)]',
            to === -1 && '[--step-fade:var(--lurt-duration-instant)]',
          )}
        >
          {text(value)}
        </Label>
      );
    }
    // Where the label comes from. Only a span that is new to the slot starts
    // there; one that was already fading carries on from where it is.
    const changed = (before[slot] ?? item) !== item;
    const from = before.indexOf(item);
    return (
      <Label
        key={value}
        leaving={false}
        onGone={() => forget(value)}
        data-label={value}
        style={changed ? offset(from === -1 ? direction : from - slot) : undefined}
        className={cn(
          box,
          // Not translate-x-*: WebKit drops its registered variable from
          // @starting-style, and the arriving number would not move.
          changed && 'starting:opacity-0 motion-safe:starting:[translate:var(--step)]',
          changed && from === -1 && '[--step-wait:var(--lurt-duration-instant)]',
        )}
      >
        {text(value)}
      </Label>
    );
  });

  // Keyed by what they show, so the span that was current carries on from where
  // it is, also when the page changes again half way. The order is fixed: a
  // span that React moves in the DOM starts its transition over.
  return labels.sort((a, b) => String(a.key).localeCompare(String(b.key)));
}

/** A finite whole number, whatever a calculation handed in. */
const whole = (value: number, fallback: number) =>
  Number.isFinite(value) ? Math.floor(value) : fallback;

// A slot that joins or leaves as `count` changes is narrower than its number
// for a while, so the number fades after the slot has opened and before it has
// closed. The lists follow the transition properties of motion-item. The clip
// path is off because it would cut the gliding numbers and lift the hover fill
// above the pill.
const slotItem = cn(
  'motion-item min-w-0 [--collapse-gap:0.25rem] *:[clip-path:none]',
  'motion-safe:[transition-delay:0s,0s,var(--lurt-duration-instant),0s]',
  'motion-safe:data-ending-style:[transition-delay:0s]',
  'motion-safe:data-ending-style:[transition-duration:var(--lurt-duration-quick),var(--lurt-duration-quick),var(--lurt-duration-instant),var(--lurt-duration-quick)]',
);

/** What a function given as `renderLink` knows about the link it draws. */
export interface PaginationLinkState {
  /** The page the link leads to. */
  page: number;
  variant: PaginationItemVariant;
  current: boolean;
  disabled: boolean;
}

export interface PaginationProps extends Omit<ComponentProps<'nav'>, 'children'> {
  /** How many pages there are. Below 1 the pager shows a single page. */
  count: number;
  /** The current page, from 1, when controlled. Kept within 1 and `count`. */
  page?: number;
  /** The page first shown, when uncontrolled. @default 1 */
  defaultPage?: number;
  /**
   * Called with the page the user picks, and the click that picked it. With
   * links, `event.preventDefault()` keeps the browser or the router from
   * following the link. A link opened in another tab or window picks nothing.
   */
  onPageChange?: (page: number, event: MouseEvent<HTMLElement>) => void;
  /**
   * The address of a page. With it the items are links, so that pages can be
   * crawled, bookmarked and opened in a new tab. In a controlled pager `page`
   * comes from that address.
   */
  getPageHref?: (page: number) => string;
  /**
   * Draws the links of `getPageHref` in place of an `<a>`, for a router's link:
   * an element, or a function, which also gets the page of the link, such as
   * `(props) => <Link {...props} to={props.href!} />`.
   */
  renderLink?: PaginationRender<PaginationLinkState>;
  /**
   * Pages shown on each side of the current one. Fewer show where long numbers
   * would not fit. @default 1
   */
  siblingCount?: number;
  /** Disables every item. They stay focusable. @default false */
  disabled?: boolean;
  /** The name of the previous arrow. @default 'Previous page' */
  previousLabel?: string;
  /** The name of the next arrow. @default 'Next page' */
  nextLabel?: string;
  /**
   * The name of a page's button. Keep the number in it, so that it can be asked
   * for by what it shows. @default (page) => `Page ${page}`
   */
  getPageLabel?: (page: number) => string;
}

// In rem: between two items, what a digit of label-md takes in one, the least it
// takes where the row is full (10px type), and the least an item may be pressed
// at (24px).
const gap = 0.25;
const digit = 0.5625;
const smallDigit = 0.390625;
const least = 1.5;

/** The width, in rem, of a row of `items` of `item` each. */
const rowWidth = (items: number, item: number) => items * item + (items - 1) * gap;

/**
 * How many siblings there is room for, up to what was asked. `probe` goes on an
 * empty box in the column of the pager, inside its `nav`. For the length of a measurement, and never on screen,
 * it is made `full` rem wide, as the whole pager would be: how wide it then gets
 * says how much the container allows, whatever the slots show now. The rest of
 * the time it takes no width, so that the pager is as wide as its items, which
 * ease. `redrawn` tells what was first drawn with too many apart from what takes
 * its place.
 */
function useSiblings(page: number, count: number, asked: number, full: number) {
  const probe = useRef<HTMLSpanElement>(null);
  // `room` in rem, endless where nothing holds the pager back.
  const [fit, setFit] = useState<{ room: number; redrawn: boolean }>();

  // Whether `siblings` fit in `room` with every number readable and every item
  // large enough to press.
  const fits = (siblings: number, room: number) => {
    const items = paginationRange(page, count, siblings).length + 2;
    return rowWidth(items, Math.max(least, String(count).length * digit)) <= room;
  };
  const first = useRef(fits);

  useLayoutEffect(() => {
    const element = probe.current;
    const column = element?.parentElement;
    const nav = column?.parentElement;
    if (!element || !column || !nav || typeof ResizeObserver !== 'function') return;
    const view = element.ownerDocument.defaultView;
    const measure = () => {
      const rem = parseFloat(getComputedStyle(element.ownerDocument.documentElement).fontSize);
      element.style.width = `${full}rem`;
      const width = element.offsetWidth / rem;
      element.style.width = '';
      // Not laid out yet, or hidden.
      if (!width) return;
      const room = width < full - 1 / rem ? width : Infinity;
      setFit((before) =>
        before?.room === room
          ? before
          : { room, redrawn: before ? before.redrawn : !first.current(asked, room) },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(column);
    if (nav.parentElement) observer.observe(nav.parentElement);
    // A container as wide as the pager does not grow when the window does.
    view?.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      view?.removeEventListener('resize', measure);
    };
  }, [asked, full]);

  let siblings = asked;
  while (fit && siblings > 0 && !fits(siblings, fit.room)) siblings--;
  return { probe, siblings, redrawn: fit?.redrawn ?? false };
}

/**
 * Page numbers between a previous and a next arrow, in a `nav` landmark named
 * "Pagination" (rename it with `aria-label`). On a narrow screen the items
 * shrink to fit, and fewer siblings show where numbers would run into each other
 * or an item would get under 24px. However full the row it is in, the pager keeps
 * room for its items without siblings at that size, wider where long numbers
 * would be written under 10px, if its container has it.
 */
export function Pagination({
  count,
  page,
  defaultPage = 1,
  onPageChange,
  getPageHref,
  renderLink,
  siblingCount = 1,
  disabled = false,
  previousLabel = arrows.previous.label,
  nextLabel = arrows.next.label,
  getPageLabel = (number) => `Page ${number}`,
  className,
  style,
  ...props
}: PaginationProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultPage);
  const total = Math.max(1, whole(count, 1));
  const current = Math.min(total, Math.max(1, whole(page ?? uncontrolled, 1)));
  const asked = Math.max(0, whole(siblingCount, 1));
  // Every item is as wide as the next, 36px unless the numbers need more.
  const width = Math.max(2.25, String(total).length * 0.5625 + 0.5);
  // Every slot that was asked for, and the two arrows.
  const all = paginationRange(current, total, asked).length + 2;
  const { probe, siblings, redrawn } = useSiblings(current, total, asked, rowWidth(all, width));
  const items = paginationRange(current, total, siblings);
  // What a full row may not take from the pager: long numbers are written smaller
  // there, but not too small to read.
  const floor = rowWidth(
    paginationRange(current, total, 0).length + 2,
    Math.max(least, String(total).length * smallDigit),
  );

  const go = (next: number, event: MouseEvent<HTMLElement>) => {
    // Opened in another tab or window, this one stays on its page.
    const elsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (next === current || (getPageHref && elsewhere)) return;
    if (page === undefined) setUncontrolled(next);
    onPageChange?.(next, event);
  };

  // What makes an item a link to `to`.
  const link = (to: number, type: PaginationItemVariant, off: boolean) =>
    getPageHref && {
      href: getPageHref(to),
      render:
        typeof renderLink === 'function'
          ? (props: ComponentProps<'a'>) =>
              renderLink(props, {
                page: to,
                variant: type,
                current: type === 'number' && to === current,
                disabled: off,
              })
          : renderLink,
    };
  const atStart = disabled || current === 1;
  const atEnd = disabled || current === total;

  // What the slots showed before the last change, to step from.
  const [trail, setTrail] = useState({
    page: current,
    items,
    before: items,
    direction: 1 as 1 | -1,
  });
  const shown = items.join();
  if (trail.page !== current || trail.items.join() !== shown) {
    const moved = trail.items.join() !== shown;
    setTrail({
      page: current,
      items,
      before: moved ? trail.items : trail.before,
      direction: moved ? (current < trail.page ? -1 : 1) : trail.direction,
    });
  }

  // A slot keeps its button, so after a step the focus may be on another page.
  // It then follows the current one. That also rescues it from a slot that a
  // smaller `count` removes.
  const list = useRef<HTMLUListElement>(null);
  const drawn = useRef(items);
  useLayoutEffect(() => {
    const before = drawn.current;
    drawn.current = items;
    const focused = document.activeElement;
    if (!list.current?.contains(focused)) return;
    const slot = Array.from(list.current.querySelectorAll('[data-slot]')).indexOf(focused!);
    if (slot === -1 || before[slot] === items[slot]) return;
    list.current
      .querySelector<HTMLElement>('[data-slot][aria-current]')
      ?.focus({ preventScroll: true });
  });

  // Items shrink together when there is no room. A `count` with more or fewer
  // digits changes their width, which motion-page-size eases.
  const sizes = {
    '--pagination-item': `${width}rem`,
    '--pagination-ratio': width / 2.25,
    '--pagination-digits': String(total).length,
  } as CSSProperties;
  const item =
    'h-auto w-(--pagination-item) max-w-full aspect-(--pagination-ratio) [container-type:inline-size]';
  // The pill sits between the hover fills and the numbers.
  const layered = cn(item, 'isolation-auto before:-z-20');

  return (
    <nav
      aria-label="Pagination"
      {...props}
      style={style}
      // As wide as its items, and never more than what holds it.
      className={cn('w-fit max-w-full', className)}
    >
      {/* Holds open what is sized by what it holds (a row, a box in it, a column
          of a grid) by the least width, and no more than the nav is given. */}
      <span
        aria-hidden
        className="block h-0 w-(--pagination-floor) max-w-full motion-page-size"
        style={{ '--pagination-floor': `${floor}rem` } as CSSProperties}
      />
      {/* The column gives way down to nothing, so that the row of items does not
          hold such a box open: the items shrink instead. */}
      <div className="grid grid-cols-[minmax(0,max-content)]">
        {/* Takes no room: it only measures how wide the pager may be. */}
        <span ref={probe} aria-hidden className="block h-0 w-0 max-w-full" />
        <ul
          ref={list}
          style={sizes}
          // Translations run left to right; in RTL the pager runs the other way.
          className="relative isolate flex items-center gap-1 motion-page-size rtl:[--pagination-direction:-1]"
        >
          <li aria-hidden className="pointer-events-none absolute inset-0 -z-10 @container-size">
            {/* Items of one width, so it only needs to know how many are before it. */}
            <span
              // Drawn anew, so that it does not slide there as the page loads.
              key={redrawn ? 'fitted' : 'drawn'}
              className="motion-page-pill rounded-control"
              style={{ '--pagination-at': items.indexOf(current) + 1 } as CSSProperties}
            >
              <span
                className={cn(
                  'block size-full rounded-control motion-state',
                  disabled
                    ? 'bg-disabled-bg forced-colors:bg-[GrayText]'
                    : 'bg-accent forced-colors:bg-[Highlight]',
                )}
              />
            </span>
          </li>
          <li className="min-w-0">
            <PaginationItem
              variant="previous"
              aria-label={previousLabel}
              className={layered}
              disabled={atStart}
              {...link(Math.max(1, current - 1), 'previous', atStart)}
              {...(getPageHref && { rel: 'prev' })}
              onClick={(event) => go(current - 1, event)}
            />
          </li>
          {/* The slots are keyed by their place: their content changes, and they
              only join or leave when `count` or `siblingCount` does. */}
          <TransitionList key={redrawn ? 'fitted' : 'drawn'} itemClassName={slotItem}>
            {items.map((value, slot) => {
              const gap = typeof value !== 'number';
              return (
                <PaginationItem
                  key={slot}
                  data-slot=""
                  aria-label={gap ? undefined : getPageLabel(value)}
                  aria-hidden={gap || undefined}
                  current={value === current}
                  disabled={disabled || gap}
                  focusableWhenDisabled={!gap}
                  // A gap has no page of its own; a router's link wants one.
                  {...link(gap ? current : value, 'number', disabled || gap)}
                  className={cn(
                    layered,
                    'aria-[current=page]:bg-transparent aria-[current=page]:data-disabled:bg-transparent',
                    'forced-colors:aria-[current=page]:bg-transparent',
                    'forced-colors:aria-[current=page]:data-disabled:bg-transparent',
                    // A slot on its way out keeps its last look, but the pill has
                    // left it. Only the slot's own item: an app may make the whole
                    // region around the pager inert.
                    '[li[inert]>&]:overflow-clip [li[inert]>&]:text-text',
                    gap && 'data-disabled:cursor-default',
                    // Nothing to open in a new tab.
                    gap && getPageHref && 'pointer-events-none',
                    gap &&
                      !disabled &&
                      'data-disabled:text-text forced-colors:data-disabled:text-[CanvasText]',
                  )}
                  onClick={gap ? undefined : (event) => go(value, event)}
                >
                  <SlotLabel
                    slot={slot}
                    items={items}
                    before={trail.before}
                    direction={trail.direction}
                  />
                </PaginationItem>
              );
            })}
          </TransitionList>
          <li className="min-w-0">
            <PaginationItem
              variant="next"
              aria-label={nextLabel}
              className={layered}
              disabled={atEnd}
              {...link(Math.min(total, current + 1), 'next', atEnd)}
              {...(getPageHref && { rel: 'next' })}
              onClick={(event) => go(current + 1, event)}
            />
          </li>
        </ul>
      </div>
    </nav>
  );
}
