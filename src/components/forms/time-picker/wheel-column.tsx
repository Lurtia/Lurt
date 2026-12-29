'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';

import { cn } from '../../../lib/cn';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

export interface WheelItem {
  /** What the row stands for: an hour, a minute, AM or PM. */
  key: number;
  label: string;
  disabled: boolean;
}

/** From the middle row to the next one, and from there on. */
const inner = 42;
const outer = 36;
/** The pause after which a scroll of the mouse wheel or trackpad is over. */
const scrollEnd = 140;

const mod = (value: number, count: number) => ((value % count) + count) % count;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** How far from the middle a row is drawn, `distance` rows away. */
export function rowOffset(distance: number) {
  const away = Math.abs(distance);
  return Math.sign(distance) * (away <= 1 ? inner * away : inner + outer * (away - 1));
}

/**
 * The look of a row `distance` rows from the middle: 22px Semi Bold, 16px and
 * 13px Medium. `outside` is for the layer the pill cuts out: its row wholly
 * behind the pill is not drawn at all, so that nothing, a contrast checker
 * included, takes it for muted text on the accent.
 */
export function rowStyle(distance: number, outside = false): Record<string, string> {
  const away = Math.abs(distance);
  const size = away <= 1 ? 22 - 6 * away : away <= 2 ? 16 - 3 * (away - 1) : 13;
  const round = (value: number) => String(Math.round(value * 1000) / 1000);
  return {
    transform: `translateY(${round(rowOffset(distance))}px) scale(${round(size / 22)})`,
    fontWeight: round(600 - 100 * Math.min(away, 1)),
    opacity: round(clamp(1 - (away - 2) * 2, 0, 1)),
    visibility: away < 2.5 && !(outside && away < 0.2) ? 'visible' : 'hidden',
    '--far': round(clamp(away - 1, 0, 1)),
  };
}

export const rowClass = [
  'absolute inset-x-0 top-1/2 -mt-[13.5px] h-[27px] text-center',
  'text-[22px] leading-[27px] whitespace-nowrap tabular-nums',
];

/** The muted colour of the neighbours turns into the subtle one of the outer rows. */
export const rowColor =
  'text-[color-mix(in_srgb,var(--lurt-text-subtle)_calc(var(--far)*100%),var(--lurt-text-muted))]';

interface WheelColumnProps {
  /** Which part of the time the drum holds. */
  part: string;
  items: WheelItem[];
  /** The row in the middle. */
  index: number;
  /** Changes with every pick, so that a refused one rolls back. */
  revision: number;
  /** The last row is followed by the first. */
  loop: boolean;
  disabled: boolean;
  readOnly: boolean;
  label: string;
  previousLabel: string;
  nextLabel: string;
  valueNow: number;
  valueMin: number;
  valueMax: number;
  valueText: string;
  /** Rows that Page Up and Page Down move by. */
  page: number;
  onPick: (index: number) => void;
  onCommit: (() => void) | undefined;
  /** A character typed on the column; true if it was taken. */
  onType: (character: string) => boolean;
  /** Left and right arrow: to the column on that side. */
  onMove: (step: -1 | 1) => void;
  /** A press on the middle row, which picks what is shown. */
  onPressMiddle: () => void;
}

interface Engine {
  /** The row in the middle now, between two rows while it rolls. Not wrapped. */
  position: number;
  /** The row picked, and where it rolls to unless a scroll is under way. */
  target: number;
  goal: number;
  velocity: number;
  stiffness: number;
  frame: number;
  time: number;
  gesture: 'drag' | 'scroll' | null;
  /** The row a scroll started on. */
  from: number;
  timer: ReturnType<typeof setTimeout> | undefined;
  drag: { id: number; y: number; from: number; moved: boolean; trail: [number, number][] } | null;
}

/**
 * One drum of the wheel: a spinbutton that can be dragged, flung, scrolled,
 * clicked, stepped with the keys and typed into. A critically damped spring
 * takes it to where it is asked to be, from wherever and however fast it is, so
 * every movement can be interrupted. Under reduced motion it only ever stands
 * on a row.
 */
export function WheelColumn(props: WheelColumnProps) {
  const { items, index, loop, disabled, readOnly, label } = props;
  const count = items.length;
  const column = useRef<HTMLDivElement>(null);
  const plain = useRef<HTMLDivElement>(null);
  const lit = useRef<HTMLDivElement>(null);
  const [mounted] = useState(index);
  const engine = useRef<Engine>({
    position: index,
    target: index,
    goal: index,
    velocity: 0,
    stiffness: 0,
    frame: 0,
    time: 0,
    gesture: null,
    from: index,
    timer: undefined,
    drag: null,
  });
  // The handlers below outlive the render they were made in.
  const latest = useRef(props);
  const keys = useRef<number[]>(null);

  const wrap = (distance: number, rows: number) =>
    loop ? mod(distance + rows / 2, rows) - rows / 2 : distance;

  const draw = () => {
    const { position } = engine.current;
    for (const layer of [plain.current, lit.current]) {
      if (!layer) continue;
      const rows = layer.children.length;
      for (let row = 0; row < rows; row++) {
        const element = layer.children[row] as HTMLElement;
        const style = rowStyle(wrap(row - position, rows), layer === plain.current);
        for (const [name, value] of Object.entries(style)) {
          if (name.startsWith('--')) element.style.setProperty(name, value);
          else element.style[name as 'transform'] = value;
        }
      }
    }
  };

  const halt = () => {
    cancelAnimationFrame(engine.current.frame);
    engine.current.frame = 0;
  };

  /** The stiffness of a spring that is all but there after `times` of the base duration. */
  const stiffnessFor = (times: number) => {
    const element = column.current;
    const base = element ? motionTiming(element, 'base', 'standard').duration : 0;
    return base > 0 && !prefersReducedMotion() ? 6600 / (base * times) : 0;
  };

  const tick = (now: number) => {
    const state = engine.current;
    const seconds = clamp((now - state.time) / 1000, 0, 0.064);
    state.time = now;
    const { stiffness, goal } = state;
    const away = state.position - goal;
    const pull = state.velocity + stiffness * away;
    const decay = Math.exp(-stiffness * seconds);
    state.position = goal + (away + pull * seconds) * decay;
    state.velocity = (state.velocity - stiffness * pull * seconds) * decay;
    if (Math.abs(state.position - goal) < 0.002 && Math.abs(state.velocity) < 0.05) {
      state.position = goal;
      state.velocity = 0;
      state.frame = 0;
    } else {
      state.frame = requestAnimationFrame(tick);
    }
    draw();
  };

  const run = (times = 1) => {
    const state = engine.current;
    const stiffness = stiffnessFor(times);
    if (!stiffness) {
      halt();
      state.position = Math.round(state.goal);
      state.velocity = 0;
      draw();
      return;
    }
    state.stiffness = stiffness;
    // Faster than this towards the goal, it would swing past.
    const away = state.position - state.goal;
    if (away * state.velocity < 0) {
      const most = stiffness * Math.abs(away);
      state.velocity = clamp(state.velocity, -most, most);
    }
    if (state.frame) return;
    state.time = performance.now();
    state.frame = requestAnimationFrame(tick);
  };

  const cancelScroll = () => {
    const state = engine.current;
    clearTimeout(state.timer);
    state.timer = undefined;
    state.gesture = null;
  };

  /** Rolls to a row, without telling anyone. */
  const roll = (target: number, times = 1) => {
    const state = engine.current;
    state.target = state.goal = target;
    run(times);
  };

  /** Rolls to a row and picks it. */
  const pick = (target: number, times = 1) => {
    roll(target, times);
    latest.current.onPick(mod(target, latest.current.items.length));
  };

  /** The row `by` rows from `from`, or the next one that can be picked. */
  const reach = (from: number, by: number) => {
    const rows = latest.current.items;
    const step = Math.sign(by);
    let row = from + by;
    if (!loop) row = clamp(row, 0, rows.length - 1);
    for (let tried = 0; tried < rows.length; tried++) {
      if (!rows[mod(row, rows.length)]!.disabled) return row;
      row += step;
      if (!loop && (row < 0 || row >= rows.length)) break;
    }
    return from;
  };

  /** The row of the items that is nearest the one `from` stands for. */
  const nearest = (from: number, item: number) => {
    const rows = latest.current.items.length;
    if (!loop) return item;
    const half = Math.floor(rows / 2);
    return from + mod(item - from + half, rows) - half;
  };

  const settleScroll = () => {
    const state = engine.current;
    if (state.gesture !== 'scroll') return;
    cancelScroll();
    let target = Math.round(state.goal);
    // A single notch of a mouse wheel may be a few pixels: it still moves a row.
    const moved = state.goal - state.from;
    if (target === state.from && Math.abs(moved) > 0.08) target += Math.sign(moved);
    if (!loop) target = clamp(target, 0, latest.current.items.length - 1);
    pick(target);
  };

  const onScroll = (event: WheelEvent) => {
    const state = engine.current;
    const { disabled, readOnly, items } = latest.current;
    // Zooming, and scrolling sideways, belong to the page.
    if (disabled || readOnly || event.ctrlKey) return;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    if (state.gesture === 'drag') return;
    if (state.gesture !== 'scroll') {
      state.gesture = 'scroll';
      state.from = state.target;
      state.goal = state.target;
    }
    const unit = event.deltaMode === 1 ? inner : event.deltaMode === 2 ? 188 : 1;
    // Never more than a row for one event: a mouse wheel sends 100px a notch.
    state.goal += clamp((event.deltaY * unit) / inner, -1, 1);
    if (!loop) state.goal = clamp(state.goal, 0, items.length - 1);
    run();
    clearTimeout(state.timer);
    state.timer = setTimeout(() => handlers.current.settleScroll(), scrollEnd);
  };

  const handlers = useRef({ onScroll, settleScroll });
  useLayoutEffect(() => {
    latest.current = props;
    handlers.current = { onScroll, settleScroll };
  });

  // Follows the value: after every render, unless a finger or a scroll is in charge.
  useLayoutEffect(() => {
    const state = engine.current;
    const next = items.map((item) => item.key);
    const last = keys.current;
    keys.current = next;
    // Other rows: the one in the middle keeps its place, without a roll.
    if (last && last.join() !== next.join()) {
      const middle = next.indexOf(last[mod(Math.round(state.goal), last.length)]!);
      halt();
      cancelScroll();
      state.position = state.target = state.goal = Math.max(middle, 0);
    }
    if (state.gesture) return draw();
    const target = nearest(state.target, index);
    if (target !== state.target || state.goal !== target) roll(target);
    else draw();
  });

  useEffect(() => {
    const element = column.current!;
    const listen = (event: WheelEvent) => handlers.current.onScroll(event);
    // Not React's onWheel, which may not stop the page from scrolling.
    element.addEventListener('wheel', listen, { passive: false });
    const state = engine.current;
    return () => {
      element.removeEventListener('wheel', listen);
      // Closed in the middle of a scroll: what it was heading for is picked.
      if (state.gesture === 'scroll') handlers.current.settleScroll();
      cancelAnimationFrame(state.frame);
      state.frame = 0;
    };
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0) return;
    // Or a drag selects text.
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    if (readOnly) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const state = engine.current;
    cancelScroll();
    halt();
    state.velocity = 0;
    state.gesture = 'drag';
    state.drag = {
      id: event.pointerId,
      y: event.clientY,
      from: state.position,
      moved: false,
      trail: [[event.timeStamp, event.clientY]],
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = engine.current;
    const drag = state.drag;
    if (!drag || drag.id !== event.pointerId) return;
    const by = event.clientY - drag.y;
    if (!drag.moved && Math.abs(by) < 4) return;
    drag.moved = true;
    let position = drag.from - by / inner;
    // A short drum gives a little past its ends.
    if (!loop) {
      const end = clamp(position, 0, count - 1);
      position = end + (position - end) / 3;
    }
    state.position = prefersReducedMotion() ? Math.round(position) : position;
    drag.trail.push([event.timeStamp, event.clientY]);
    while (drag.trail.length > 2 && event.timeStamp - drag.trail[0]![0] > 80) drag.trail.shift();
    draw();
  };

  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const state = engine.current;
    const drag = state.drag;
    if (!drag || drag.id !== event.pointerId) return;
    state.drag = null;
    state.gesture = null;
    const cancelled = event.type !== 'pointerup';

    if (!drag.moved) {
      // A press: the row under it, seen from the row in the middle.
      const element = event.currentTarget;
      const box = element.getBoundingClientRect();
      // A sheet or dialog that is still growing scales it.
      const scale = box.height / element.offsetHeight || 1;
      const from = (event.clientY - (box.top + box.height / 2)) / scale;
      const rows = cancelled ? 0 : Math.abs(from) <= 24 ? 0 : Math.abs(from) <= 61 ? 1 : 2;
      let target = Math.round(state.position) + rows * Math.sign(from);
      if (!loop) target = clamp(target, 0, count - 1);
      if (rows && !items[mod(target, count)]!.disabled) return pick(target);
      roll(Math.round(state.position));
      if (!cancelled && !rows) latest.current.onPressMiddle();
      if (mod(state.target, count) !== index) latest.current.onPick(mod(state.target, count));
      return;
    }

    const [time, y] = drag.trail[0]!;
    const seconds = (event.timeStamp - time) / 1000;
    // Rows a second. A finger that came to rest before it lifted flings nothing.
    const rested = event.timeStamp - drag.trail.at(-1)![0] > 80;
    let velocity =
      cancelled || rested || seconds <= 0 ? 0 : -(event.clientY - y) / inner / seconds;
    const stiffness = stiffnessFor(3);
    if (!stiffness) velocity = 0;
    let target = Math.round(state.position + (stiffness ? velocity / stiffness : 0));
    target = clamp(target, state.position - count, state.position + count);
    target = Math.round(target);
    if (!loop) target = clamp(target, 0, count - 1);
    state.velocity = velocity;
    pick(target, Math.abs(velocity) > 1 ? 3 : 1);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault();
      return latest.current.onMove(key === 'ArrowLeft' ? -1 : 1);
    }
    if (key === 'Enter') {
      if (!latest.current.onCommit) return;
      event.preventDefault();
      settleScroll();
      return latest.current.onCommit();
    }
    if (readOnly) {
      // Or the arrows scroll the page from under a reader.
      if (/^(Arrow|Page|Home|End)/.test(key)) event.preventDefault();
      return;
    }
    const by = { ArrowUp: 1, ArrowDown: -1, PageUp: latest.current.page }[key] ??
      (key === 'PageDown' ? -latest.current.page : 0);
    if (by) {
      event.preventDefault();
      cancelScroll();
      const target = reach(engine.current.target, by);
      if (target !== engine.current.target) pick(target);
      return;
    }
    if (key === 'Home' || key === 'End') {
      event.preventDefault();
      cancelScroll();
      const rows = latest.current.items;
      const open = rows.flatMap((item, row) => (item.disabled ? [] : [row]));
      const found = open.at(key === 'Home' ? 0 : -1) ?? -1;
      if (found >= 0) pick(nearest(engine.current.target, found));
      return;
    }
    if (key.length === 1 && latest.current.onType(key)) event.preventDefault();
  };

  const rows = (className: string, ref: typeof plain) => (
    <div ref={ref} className={cn('pointer-events-none absolute inset-0', className)}>
      {items.map((item, row) => (
        <span
          key={item.key}
          data-wheel-row={item.key}
          // The drums are hidden from a screen reader; this says why the row is faint.
          aria-disabled={item.disabled || undefined}
          className={cn(
            rowClass,
            ref === plain && [
              rowColor,
              (item.disabled || disabled) && 'text-disabled-text forced-colors:text-[GrayText]',
            ],
          )}
          style={rowStyle(wrap(row - mounted, count), ref === plain) as CSSProperties}
        >
          {item.label}
        </span>
      ))}
    </div>
  );

  const nudge = (by: -1 | 1, name: string) => (
    // For a screen reader on a touch screen, which has no arrow keys to send.
    <button
      type="button"
      tabIndex={-1}
      aria-label={name}
      disabled={disabled || readOnly}
      className="sr-only"
      onClick={() => {
        cancelScroll();
        const target = reach(engine.current.target, by);
        if (target !== engine.current.target) pick(target);
      }}
    />
  );

  return (
    <div className="relative h-full w-13">
      {nudge(-1, props.previousLabel)}
      <div
        ref={column}
        role="spinbutton"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuenow={props.valueNow}
        aria-valuemin={props.valueMin}
        aria-valuemax={props.valueMax}
        aria-valuetext={props.valueText}
        aria-disabled={disabled || undefined}
        aria-readonly={readOnly || undefined}
        data-wheel-column=""
        data-part={props.part}
        // A sheet around the wheel must not take a drag for a swipe.
        data-base-ui-swipe-ignore=""
        className={cn(
          // Not outline-hidden, which draws every drum in forced colours.
          'group/column absolute inset-0 touch-none overflow-hidden outline-none select-none',
          !disabled && !readOnly && 'cursor-grab active:cursor-grabbing',
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={onPointerEnd}
        onKeyDown={onKeyDown}
      >
        {/* The ring of the focused drum, inside the pill. */}
        <span
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-x-0.5 top-[76px] h-[36px] rounded-control motion-state',
            'group-focus-visible/column:shadow-[inset_0_0_0_2px_var(--lurt-on-accent)]',
            'forced-colors:group-focus-visible/column:outline-2',
            'forced-colors:group-focus-visible/column:outline-[Highlight]',
            'forced-colors:group-focus-visible/column:outline-solid',
          )}
        />
        {/* Every row twice: in its colour outside the pill, and lit inside it,
            so that the colour changes exactly where the pill begins. */}
        <div aria-hidden>
          {rows('time-wheel-outside', plain)}
          {rows(
            cn(
              'time-wheel-inside',
              disabled ? 'text-disabled-text forced-colors:text-[GrayText]' : 'text-on-accent',
            ),
            lit,
          )}
        </div>
      </div>
      {nudge(1, props.nextLabel)}
    </div>
  );
}
