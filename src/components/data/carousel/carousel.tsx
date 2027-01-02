'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Children,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
} from 'react';

import { cn } from '../../../lib/cn';
import { rowFocusRing } from '../../../lib/focus-ring';
import { activeElementOf } from '../../../lib/has-focus';
import { usePresence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { IconButton } from '../../forms/button';
import { mergeEntries, type Entry } from '../../navigation/transition-list';
import { CarouselMarks, CarouselThumbnails } from './carousel-picker';
import {
  CarouselSlideContext,
  type CarouselSlideProps,
  type CarouselSlideState,
  type CarouselVariant,
} from './carousel-slide';

/** How the Carousel says which slide is shown. */
export type CarouselIndicator = 'dots' | 'bars' | 'counter' | 'none';

const indicators: Record<CarouselVariant, CarouselIndicator> = {
  single: 'dots',
  peek: 'bars',
  gallery: 'counter',
};

/** Besides these, takes every prop of a `<div>`. Name it with `aria-label`. */
export interface CarouselProps extends Omit<ComponentProps<'div'>, 'defaultValue'> {
  /** @default 'single' */
  variant?: CarouselVariant;
  /** The index of the slide shown, when controlled. */
  value?: number;
  /** The index of the slide shown first, when uncontrolled. @default 0 */
  defaultValue?: number;
  /** Called with the index of the slide the reader asks for. */
  onValueChange?: (value: number) => void;
  /**
   * Dots, bars or a "2 / 5" counter. Bars pick a slide when pressed; dots do
   * when there are no arrows.
   * @default 'dots' in `single`, 'bars' in `peek`, 'counter' in `gallery`
   */
  indicator?: CarouselIndicator;
  /** Buttons to the previous and the next slide. @default true in `single` */
  arrows?: boolean;
  /** The names of the two buttons. */
  previousLabel?: string;
  nextLabel?: string;
  /** The name of the group of dots, bars or thumbnails. @default 'Choose slide' */
  pickerLabel?: string;
  /** The name of one of them. @default `Go to slide ${slide}` */
  goToLabel?: (slide: number) => string;
  /** The name of a slide, also announced on a change. @default `${slide} of ${count}` */
  slideLabel?: (slide: number, count: number) => string;
  /** The name of the area the slides are in. @default 'Slides' */
  slidesLabel?: string;
  /** What a screen reader calls the whole. @default 'carousel' */
  roleDescription?: string;
  /** What it calls one slide. @default 'slide' */
  slideRoleDescription?: string;
}

// Arrow keys are theirs.
const ownArrows =
  'input, textarea, select, [contenteditable]:not([contenteditable=false]), [role=slider], [role=separator], [role=radiogroup], [role=tablist], [role=menu], [role=listbox], [role=grid]';

/** Whether the press or key is for such a thing inside `box`, not for one around it. */
function takenWithin(box: Element, target: EventTarget) {
  const own = (target as Element).closest(ownArrows);
  return own !== null && box.contains(own);
}

/** A drag shorter than this is still a press. */
const slack = 8;

interface Gesture {
  pointer: number;
  x: number;
  y: number;
  dragging: boolean;
  lastX: number;
  lastTime: number;
  /** Pixels a millisecond, rightwards. */
  velocity: number;
}

function SlidePresence({
  present,
  appear,
  onExited,
  state,
  children,
}: {
  present: boolean;
  appear: boolean;
  onExited: () => void;
  state: Omit<CarouselSlideState, 'status' | 'ref'>;
  children: ReactElement;
}) {
  const { mounted, status, ref } = usePresence(present, { appear });

  useEffect(() => {
    if (!present && !mounted) onExited();
  }, [present, mounted, onExited]);

  if (!mounted) return null;

  return <CarouselSlideContext value={{ ...state, status, ref }}>{children}</CarouselSlideContext>;
}

/**
 * Slides to swipe through, made of CarouselSlides: drag with a finger or the
 * mouse, swipe a trackpad, press the arrows, the indicator or a neighbour in
 * view, or use the arrow keys, Home and End. It never moves by itself. Slides
 * added or removed later animate in and out.
 */
export function Carousel({
  variant = 'single',
  value,
  defaultValue = 0,
  onValueChange,
  indicator = indicators[variant],
  arrows = variant === 'single',
  previousLabel = 'Previous slide',
  nextLabel = 'Next slide',
  pickerLabel = 'Choose slide',
  goToLabel = (slide) => `Go to slide ${slide}`,
  slideLabel = (slide, count) => `${slide} of ${count}`,
  slidesLabel = 'Slides',
  roleDescription = 'carousel',
  slideRoleDescription = 'slide',
  className,
  children,
  onKeyDown,
  ...props
}: CarouselProps) {
  const slides = Children.toArray(children).filter(
    isValidElement,
  ) as ReactElement<CarouselSlideProps>[];
  const keys = slides.map((slide) => String(slide.key));
  const count = keys.length;
  const clamp = (at: number) => Math.min(Math.max(at, 0), Math.max(count - 1, 0));

  // Kept by key: slides that come and go before it do not change the one shown.
  const [own, setOwn] = useState(() => ({ key: keys[defaultValue], index: defaultValue }));
  const found = own.key === undefined ? -1 : keys.indexOf(own.key);
  const index = clamp(value ?? (found === -1 ? own.index : found));
  if (value === undefined && count > 0 && (own.index !== index || own.key !== keys[index])) {
    setOwn({ key: keys[index], index });
  }

  // Nothing is announced before the reader moves.
  const [moved, setMoved] = useState(false);
  const goTo = (next: number) => {
    const at = clamp(next);
    if (at === index) return;
    setMoved(true);
    if (value === undefined) setOwn({ key: keys[at], index: at });
    onValueChange?.(at);
  };

  const viewport = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture>(null);
  const dragged = useRef(false);

  const previous = useRef<Entry[]>([]);
  const offsets = useRef(new Map<string, number>());
  const started = useRef(false);
  const [, rerender] = useReducer((times: number) => times + 1, 0);
  const entries = mergeEntries(previous.current, slides);

  useLayoutEffect(() => {
    previous.current = entries;
    started.current = true;

    const element = viewport.current;
    if (!element) return;
    const shown = [...element.querySelectorAll<HTMLElement>(':scope > [data-carousel-slide]')];
    const focused = activeElementOf(element);
    // Focus leaves a slide before the slide leaves the reach of focus.
    if (shown.some((slide) => !slide.hasAttribute('data-current') && slide.contains(focused))) {
      element.focus();
    }
    for (const slide of shown) slide.inert = !slide.hasAttribute('data-current');
  });

  const direction = () =>
    viewport.current && getComputedStyle(viewport.current).direction === 'rtl' ? -1 : 1;

  // A swipe of a trackpad. Not passive, or it would also go back a page.
  const wheel = useRef<(event: WheelEvent) => void>(() => {});
  const swipe = useRef({ total: 0, done: false, timer: 0 });
  useEffect(() => {
    wheel.current = (event) => {
      if (count < 2 || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const state = swipe.current;
      window.clearTimeout(state.timer);
      // One slide a swipe, however long it keeps coasting.
      state.timer = window.setTimeout(() => {
        state.total = 0;
        state.done = false;
      }, 150);
      if (state.done) return;
      state.total += event.deltaX;
      if (Math.abs(state.total) < 40) return;
      state.done = true;
      goTo(index + Math.sign(state.total) * direction());
    };
  });
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const listener = (event: WheelEvent) => wheel.current(event);
    element.addEventListener('wheel', listener, { passive: false });
    const state = swipe.current;
    return () => {
      element.removeEventListener('wheel', listener);
      window.clearTimeout(state.timer);
    };
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragged.current = false;
    if (event.button !== 0 || count < 2 || takenWithin(event.currentTarget, event.target)) return;
    gesture.current = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dragging: false,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = gesture.current;
    if (!state || event.pointerId !== state.pointer) return;
    // Let go outside, before it was a drag and the pointer was captured.
    if (!state.dragging && event.buttons === 0) {
      gesture.current = null;
      return;
    }
    const element = event.currentTarget;
    const dx = event.clientX - state.x;
    if (!state.dragging) {
      const dy = event.clientY - state.y;
      if (Math.abs(dx) <= slack && Math.abs(dy) <= slack) return;
      // Upright it is the page that scrolls.
      if (Math.abs(dy) > Math.abs(dx)) {
        gesture.current = null;
        return;
      }
      state.dragging = true;
      element.setPointerCapture?.(state.pointer);
      element.setAttribute('data-dragging', '');
    }
    const elapsed = event.timeStamp - state.lastTime;
    if (elapsed > 0) state.velocity = (event.clientX - state.lastX) / elapsed;
    state.lastX = event.clientX;
    state.lastTime = event.timeStamp;
    // Past the ends it follows a third of the way.
    const onwards = -dx * direction();
    const beyond = (onwards > 0 && index === count - 1) || (onwards < 0 && index === 0);
    element.style.setProperty('--carousel-drag', `${beyond ? dx / 3 : dx}px`);
  };

  const release = (event: PointerEvent<HTMLDivElement>, take: boolean) => {
    const state = gesture.current;
    if (!state || event.pointerId !== state.pointer) return;
    gesture.current = null;
    if (!state.dragging) return;
    dragged.current = true;
    const element = event.currentTarget;
    element.removeAttribute('data-dragging');
    element.style.removeProperty('--carousel-drag');
    if (!take) return;
    const toNext = -direction();
    const distance = (event.clientX - state.x) * toNext;
    // Held still before letting go, it was not flicked.
    const speed = event.timeStamp - state.lastTime > 100 ? 0 : state.velocity * toNext;
    const enough = element.clientWidth * 0.2;
    if (distance > slack && (distance > enough || speed > 0.4)) goTo(index + 1);
    else if (distance < -slack && (distance < -enough || speed < -0.4)) goTo(index - 1);
  };

  // A neighbour in view takes no pointer of its own, so the press lands here. Not
  // one on what is in the slide shown: made with a key it has no place.
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    if (variant !== 'peek' || event.target !== event.currentTarget) return;
    const shown = event.currentTarget.querySelector(':scope > [data-current]');
    const box = shown?.getBoundingClientRect();
    if (!box) return;
    if (event.clientX < box.left) goTo(index - direction());
    else if (event.clientX > box.right) goTo(index + direction());
  };

  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (takenWithin(event.currentTarget, event.target)) return;
    const target = event.target as HTMLElement;
    let next: number;
    if (event.key === 'ArrowRight') next = index + direction();
    else if (event.key === 'ArrowLeft') next = index - direction();
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    else return;
    event.preventDefault();
    goTo(next);
    // Focus on the picker goes with what it picks.
    if (target.hasAttribute('data-carousel-pick')) {
      event.currentTarget
        .querySelector<HTMLElement>(`[data-carousel-pick="${clamp(next)}"]`)
        ?.focus();
    }
  };

  const picker = indicator === 'dots' || indicator === 'bars';
  const counter = indicator === 'counter';
  const thumbnails = variant === 'gallery';
  const overlaid = thumbnails && counter;
  const row = picker || (counter && !overlaid) || arrows;

  const position = `${index + 1} / ${count}`;
  const counterPill = (
    <span
      aria-hidden
      data-carousel-indicator="counter"
      className={cn(
        'inline-flex min-h-7 items-center rounded-control bg-row px-3 text-label-sm font-semibold text-text tabular-nums',
        'forced-colors:outline-1 forced-colors:outline-[CanvasText] forced-colors:outline-solid',
      )}
    >
      <span className="grid justify-items-center">
        {/* The widest it gets, so that its width stays. */}
        <span className="invisible [grid-area:1/1]">{`${count} / ${count}`}</span>
        <Crossfade className="justify-items-center [grid-area:1/1]" swapKey={position}>
          {position}
        </Crossfade>
      </span>
    </span>
  );

  return (
    <div
      role="region"
      aria-roledescription={roleDescription}
      {...props}
      data-carousel={variant}
      onKeyDown={keyDown}
      className={cn('flex w-full min-w-0 flex-col items-center gap-3', className)}
    >
      <div className="relative w-full min-w-0">
        <div
          ref={viewport}
          role="group"
          aria-label={slidesLabel}
          tabIndex={0}
          data-carousel-viewport=""
          data-carousel-stacked={variant === 'peek' ? undefined : ''}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(event) => release(event, true)}
          onPointerCancel={(event) => release(event, false)}
          onClickCapture={(event) => {
            // The end of a drag is no press. A key is one (no detail), also after
            // the drag of a finger, which ends with no click.
            if (!dragged.current || event.detail === 0) return;
            dragged.current = false;
            event.preventDefault();
            event.stopPropagation();
          }}
          onClick={onClick}
          onDragStart={(event) => event.preventDefault()}
          className={cn(
            'grid w-full touch-pan-y grid-cols-[minmax(0,1fr)] overflow-clip select-none',
            // The neighbours in view run to the edge and are cut straight.
            variant !== 'peek' && 'rounded-xl',
            'motion-state [--carousel-direction:1] rtl:[--carousel-direction:-1]',
            rowFocusRing,
          )}
        >
          {entries.map((entry) => {
            const at = keys.indexOf(entry.key);
            // One on its way out stays where it was.
            const offset = at === -1 ? (offsets.current.get(entry.key) ?? 0) : at - index;
            offsets.current.set(entry.key, offset);
            return (
              <SlidePresence
                key={entry.key}
                present={entry.present}
                appear={started.current}
                state={{
                  type: variant,
                  offset,
                  current: at === index,
                  label: slideLabel(at + 1, count),
                  roleDescription: slideRoleDescription,
                }}
                onExited={() => {
                  const left = previous.current.filter(
                    (other) => other.key !== entry.key || other.present,
                  );
                  if (left.length === previous.current.length) return;
                  previous.current = left;
                  offsets.current.delete(entry.key);
                  rerender();
                }}
              >
                {entry.node}
              </SlidePresence>
            );
          })}
        </div>
        {overlaid && count > 0 ? (
          <span className="pointer-events-none absolute end-3 top-3 flex">{counterPill}</span>
        ) : null}
      </div>

      {row ? (
        // Nothing to move between, nothing to move with.
        <div
          className="w-full motion-fold motion-fold-bleed"
          data-collapsed={count < 2 ? '' : undefined}
        >
          <div>
            <div
              className={cn(
                'flex min-h-6 items-center gap-3',
                variant === 'single' && arrows ? 'justify-between' : 'justify-center',
              )}
            >
              {picker ? (
                <CarouselMarks
                  kind={indicator}
                  keys={keys}
                  index={index}
                  label={pickerLabel}
                  goToLabel={goToLabel}
                  onPick={indicator === 'bars' || !arrows ? goTo : undefined}
                />
              ) : counter && !overlaid ? (
                counterPill
              ) : null}
              {arrows ? (
                <span className={cn('flex shrink-0 gap-2', variant === 'single' && 'ms-auto')}>
                  <IconButton
                    variant="secondary"
                    aria-label={previousLabel}
                    disabled={index === 0}
                    focusableWhenDisabled
                    onClick={() => goTo(index - 1)}
                  >
                    <ChevronLeft className="rtl:-scale-x-100" />
                  </IconButton>
                  <IconButton
                    variant="secondary"
                    aria-label={nextLabel}
                    disabled={index >= count - 1}
                    focusableWhenDisabled
                    onClick={() => goTo(index + 1)}
                  >
                    <ChevronRight className="rtl:-scale-x-100" />
                  </IconButton>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {thumbnails ? (
        <CarouselThumbnails
          slides={slides.map((slide, at) => ({
            key: keys[at]!,
            thumbnail: slide.props.thumbnail,
          }))}
          index={index}
          label={pickerLabel}
          goToLabel={goToLabel}
          onPick={goTo}
        />
      ) : null}

      <span aria-live="polite" aria-atomic="true" className="sr-only">
        {moved ? slideLabel(index + 1, count) : ''}
      </span>
    </div>
  );
}
