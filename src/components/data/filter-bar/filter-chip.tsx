'use client';

import { Plus, X } from 'lucide-react';
import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type RefObject,
} from 'react';

import { BeforeUpdate } from '../../../lib/before-update';
import { cn } from '../../../lib/cn';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { Presence } from '../../../lib/presence';
import { CrossFade } from '../internal/cross-fade';

export interface FilterChipProps extends Omit<ComponentProps<'button'>, 'value' | 'children'> {
  /** What is filtered by, such as "Status". */
  label: string;
  /** What is set, such as "Done". With it the chip is active. */
  value?: string;
  /** Adds the X to an active chip. */
  onRemove?: () => void;
  /**
   * The name of the X, for translation.
   * @default `Remove ${label} filter`
   */
  removeLabel?: string;
  /** Added to the chip, which is around both of its buttons. */
  className?: string;
}

/** How it cuts its content on the way: an ellipsis would come and go in the value. */
const cut = { overflow: 'clip', '--chip-text-overflow': 'clip' };

/** Eases an element from the width it had to the one its new content gives it. */
function useEaseWidth(ref: RefObject<HTMLElement | null>, content: string) {
  const before = useRef(0);
  const shown = useRef(content);
  const running = useRef<Animation | null>(null);
  const widthOf = () => (ref.current ? parseFloat(getComputedStyle(ref.current).width) || 0 : 0);

  useLayoutEffect(() => {
    const element = ref.current;
    if (shown.current === content || !element) return;
    shown.current = content;
    running.current?.cancel();
    const from = before.current;
    const to = widthOf();
    if (!from || Math.abs(from - to) < 0.5 || prefersReducedMotion()) return;
    running.current =
      element.animate?.(
        [
          { width: `${from}px`, ...cut },
          { width: `${to}px`, ...cut },
        ],
        motionTiming(element, 'base', 'standard'),
      ) ?? null;
  });

  // Where it is now, which is on the way if it was still moving.
  return () => (before.current = widthOf());
}

/**
 * One filter: a button that adds or edits it, and once it has a `value`, an X
 * that removes it. The other props and `ref` go to the button, which is what a
 * menu or a popover takes as its trigger.
 */
export function FilterChip({
  label,
  value,
  onRemove,
  removeLabel = `Remove ${label} filter`,
  className,
  disabled,
  ref,
  type = 'button',
  ...props
}: FilterChipProps) {
  const active = value !== undefined && value !== '';
  const removable = active && !!onRemove;
  const chip = useRef<HTMLSpanElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => main.current!, []);
  const measure = useEaseWidth(chip, `${label}\n${value ?? ''}\n${removable}`);

  return (
    <span
      ref={chip}
      data-slot="filter-chip"
      data-active={active ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn(
        'relative inline-flex h-9 max-w-full shrink-0 items-center rounded-control border border-transparent text-label-sm whitespace-nowrap motion-state pointer-coarse:h-11',
        active
          ? 'bg-accent-soft text-accent not-data-disabled:hover:bg-accent-soft-hover not-data-disabled:hover:text-accent-hover'
          : 'bg-surface-raised text-text shadow-soft-2 not-data-disabled:hover:bg-surface-hover',
        // The menu of the chip is open.
        'has-[>[data-popup-open]]:inset-ring-2 has-[>[data-popup-open]]:inset-ring-accent',
        !active && 'has-[>[data-popup-open]]:bg-surface-hover',
        // The ring of the main button goes round the whole chip.
        'has-[>[data-chip-body]:focus-visible]:shadow-focus-accent',
        'forced-colors:has-[>[data-chip-body]:focus-visible]:outline-2 forced-colors:has-[>[data-chip-body]:focus-visible]:outline-offset-2 forced-colors:has-[>[data-chip-body]:focus-visible]:outline-[Highlight] forced-colors:has-[>[data-chip-body]:focus-visible]:outline-solid',
        'forced-colors:has-[>[data-popup-open]]:border-[Highlight]',
        'data-disabled:bg-disabled-bg data-disabled:text-disabled-text data-disabled:shadow-none forced-colors:data-disabled:text-[GrayText]',
        className,
      )}
    >
      <BeforeUpdate take={measure} />
      <button
        {...props}
        ref={main}
        type={type}
        disabled={disabled}
        data-chip-body=""
        className={cn(
          'flex h-full min-w-0 cursor-pointer items-center rounded-control ps-[calc(--spacing(3)-1px)] outline-none disabled:cursor-default',
          removable ? 'pe-0' : 'pe-[calc(--spacing(3)+1px)]',
          // The chip around it draws the focus ring, forced colours too.
          'forced-colors:focus-visible:outline-none',
        )}
      >
        <Presence present={!active}>
          <span
            aria-hidden
            className={cn(
              'me-1.5 flex text-text-muted motion-fade data-ending-style:absolute data-ending-style:start-[11px]',
              disabled && 'text-disabled-text',
            )}
          >
            <Plus className="size-3.5" />
          </span>
        </Presence>
        <span className="shrink-0">{label}</span>
        {/* Between the two words of the name; a flex row draws none of it. */}
        {active ? ' ' : null}
        {/* As high as its line also with nothing in it, so a value fades where it was. */}
        <CrossFade inline resize={false} id={value ?? ''} className="h-4">
          {active ? (
            <span className="max-w-60 min-w-0 overflow-clip ps-1.5 font-semibold [text-overflow:var(--chip-text-overflow,ellipsis)]">
              {value}
            </span>
          ) : null}
        </CrossFade>
      </button>
      <Presence present={removable}>
        <button
          type="button"
          aria-label={removeLabel}
          disabled={disabled}
          onClick={() => {
            // The X goes: focus stays on the chip.
            main.current?.focus();
            onRemove?.();
          }}
          className={cn(
            'relative me-0.5 grid size-6 shrink-0 cursor-pointer place-items-center rounded-control outline-hidden motion-fade touch-target disabled:cursor-default',
            'hover:not-disabled:bg-accent-soft-pressed focus-visible:shadow-focus-accent',
            'data-ending-style:absolute data-ending-style:end-0.5',
          )}
        >
          <X aria-hidden className="size-3.5" />
        </button>
      </Presence>
    </span>
  );
}
