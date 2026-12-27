'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
} from 'react';

import { cn } from '../../../lib/cn';
import { paginationRange } from './pagination-range';

/** What a pager item is: a page number or one of the arrows. */
export type PaginationItemType = 'number' | 'previous' | 'next';

export interface PaginationItemProps extends Omit<BaseButton.Props, 'className' | 'type'> {
  /** Extra classes on the button. */
  className?: string;
  /**
   * The Figma `Type` property. The arrows have an icon and are named
   * "Previous page" and "Next page"; pass `aria-label` to translate them.
   * @default 'number'
   */
  type?: PaginationItemType;
  /** Marks the page being shown, with `aria-current="page"`. @default false */
  current?: boolean;
}

const arrows = {
  previous: { label: 'Previous page', icon: <ChevronLeft className="size-4" /> },
  next: { label: 'Next page', icon: <ChevronRight className="size-4" /> },
};

/** One round item of a pager: a page number or an arrow. */
export function PaginationItem({
  className,
  type = 'number',
  current = false,
  children,
  ...props
}: PaginationItemProps) {
  const arrow = type === 'number' ? undefined : arrows[type];
  return (
    <BaseButton
      aria-label={arrow?.label}
      aria-current={current ? 'page' : undefined}
      focusableWhenDisabled
      {...props}
      className={cn(
        'relative isolate grid size-9 shrink-0 cursor-pointer place-items-center rounded-full select-none',
        'text-label-md text-text outline-hidden',
        'motion-indicated focus-visible:shadow-focus-accent',
        'before:absolute before:inset-0 before:-z-10 before:rounded-full before:motion-state',
        'data-disabled:cursor-not-allowed data-disabled:text-disabled-text',
        current
          ? 'bg-accent text-on-accent'
          : 'not-data-disabled:hover:before:bg-surface-hover not-data-disabled:active:before:bg-surface-pressed',
        className,
      )}
    >
      {children ?? arrow?.icon}
    </BaseButton>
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
  const previous = before[slot] ?? item;
  const changed = item !== previous;
  const text = (value: number | string) => (typeof value === 'number' ? value : '…');
  // How many slots away the label comes from, or goes to.
  const from = before.indexOf(item);
  const to = items.indexOf(previous);
  const offset = (slots: number) =>
    ({ '--step': `calc(${slots} * (100% + 0.25rem))` }) as CSSProperties;
  const box =
    'pointer-events-none col-start-1 row-start-1 grid size-full place-items-center motion-step';

  const labels = [
    <span
      key={item}
      style={changed ? offset(from === -1 ? direction : from - slot) : undefined}
      className={cn(
        box,
        changed && 'starting:opacity-0 motion-safe:starting:translate-x-(--step)',
        changed && from === -1 && '[--step-wait:var(--lurt-duration-instant)]',
      )}
    >
      {text(item)}
    </span>,
  ];
  if (changed) {
    labels.push(
      <span
        key={previous}
        aria-hidden
        data-leaving=""
        style={offset(to === -1 ? -direction : to - slot)}
        className={cn(
          box,
          'opacity-0 motion-safe:translate-x-(--step)',
          to === -1 && '[--step-fade:var(--lurt-duration-instant)]',
        )}
      >
        {text(previous)}
      </span>,
    );
  }

  // Keyed by what they show, so the span that was current carries on from where
  // it is, also when the page changes again half way. The order is fixed: a
  // span that React moves in the DOM starts its transition over.
  return labels.sort((a, b) => String(a.key).localeCompare(String(b.key)));
}

/** A finite whole number, whatever a calculation handed in. */
const whole = (value: number, fallback: number) =>
  Number.isFinite(value) ? Math.floor(value) : fallback;

export interface PaginationProps extends Omit<ComponentProps<'nav'>, 'children'> {
  /** How many pages there are. Below 1 the pager shows a single page. */
  count: number;
  /** The current page, from 1, when controlled. Kept within 1 and `count`. */
  page?: number;
  /** The page first shown, when uncontrolled. @default 1 */
  defaultPage?: number;
  /** Called with the page the user picks. */
  onPageChange?: (page: number) => void;
  /** Pages shown on each side of the current one. @default 1 */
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

/**
 * Page numbers between a previous and a next arrow, in a `nav` landmark named
 * "Pagination" (rename it with `aria-label`).
 */
export function Pagination({
  count,
  page,
  defaultPage = 1,
  onPageChange,
  siblingCount = 1,
  disabled = false,
  previousLabel = arrows.previous.label,
  nextLabel = arrows.next.label,
  getPageLabel = (number) => `Page ${number}`,
  className,
  ...props
}: PaginationProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultPage);
  const total = Math.max(1, whole(count, 1));
  const current = Math.min(total, Math.max(1, whole(page ?? uncontrolled, 1)));
  const items = paginationRange(current, total, Math.max(0, whole(siblingCount, 1)));

  const go = (next: number) => {
    if (next === current) return;
    if (page === undefined) setUncontrolled(next);
    onPageChange?.(next);
  };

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

  // A slot keeps its button, so after a step the focus would be on another
  // page. It follows the current one instead.
  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const focused = document.activeElement;
    if (!list.current?.contains(focused) || !focused?.hasAttribute('data-slot')) return;
    list.current
      .querySelector<HTMLElement>('[data-slot][aria-current]')
      ?.focus({ preventScroll: true });
  }, [shown]);

  // The items are a fixed size, so where the pill goes is arithmetic.
  const pill = {
    '--indicator-left': `calc(${items.indexOf(current) + 1} * 2.5rem)`,
    '--indicator-width': '2.25rem',
    '--indicator-height': '2.25rem',
  } as CSSProperties;

  // The pill sits between the hover fills and the numbers.
  const layered = 'isolation-auto before:-z-20';

  return (
    <nav aria-label="Pagination" {...props} className={cn('w-max', className)}>
      <ul ref={list} className="relative isolate flex items-center gap-1">
        <li
          aria-hidden
          className={cn(
            'motion-indicator -z-10 rounded-full',
            disabled ? 'bg-disabled-bg' : 'bg-accent',
          )}
          style={pill}
        />
        <li>
          <PaginationItem
            type="previous"
            aria-label={previousLabel}
            className={layered}
            disabled={disabled || current === 1}
            onClick={() => go(current - 1)}
          />
        </li>
        {items.map((item, slot) => {
          const gap = typeof item !== 'number';
          return (
            // The slots never move or change in number; their content does.
            <li key={slot}>
              <PaginationItem
                data-slot=""
                aria-label={gap ? undefined : getPageLabel(item)}
                aria-hidden={gap || undefined}
                current={item === current}
                disabled={disabled || gap}
                focusableWhenDisabled={!gap}
                className={cn(
                  layered,
                  'aria-[current=page]:bg-transparent',
                  gap && 'data-disabled:cursor-default data-disabled:text-text',
                )}
                onClick={gap ? undefined : () => go(item)}
              >
                <SlotLabel
                  slot={slot}
                  items={items}
                  before={trail.before}
                  direction={trail.direction}
                />
              </PaginationItem>
            </li>
          );
        })}
        <li>
          <PaginationItem
            type="next"
            aria-label={nextLabel}
            className={layered}
            disabled={disabled || current === total}
            onClick={() => go(current + 1)}
          />
        </li>
      </ul>
    </nav>
  );
}
