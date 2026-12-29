'use client';

import {
  cloneElement,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { rowFocusRing } from '../../../lib/focus-ring';
import { usePresence } from '../../../lib/presence';
import { mergeEntries, type Entry } from '../../navigation/transition-list';

function Grow({
  present,
  appear,
  onExited,
  className,
  children,
}: {
  present: boolean;
  appear: boolean;
  onExited: () => void;
  className?: string;
  children: ReactNode;
}) {
  const { mounted, status, ref } = usePresence(present, { appear });

  useEffect(() => {
    if (!present && !mounted) onExited();
  }, [present, mounted, onExited]);

  if (!mounted) return null;

  return (
    <span
      ref={ref as Ref<HTMLSpanElement>}
      className={cn('shrink-0 motion-item', className)}
      inert={status === 'ending'}
      data-starting-style={status === 'starting' ? '' : undefined}
      data-ending-style={status === 'ending' ? '' : undefined}
    >
      <span className="flex">{children}</span>
    </span>
  );
}

/** Keyed elements in a row, each growing in and folding away by itself. */
function Growing({ className, items }: { className?: string; items: ReactElement[] }) {
  const previous = useRef<Entry[]>([]);
  const started = useRef(false);
  const [, rerender] = useReducer((count: number) => count + 1, 0);
  const entries = mergeEntries(previous.current, items);

  useLayoutEffect(() => {
    previous.current = entries;
    started.current = true;
  });

  return entries.map((entry) => (
    <Grow
      key={entry.key}
      className={className}
      present={entry.present}
      appear={started.current}
      onExited={() => {
        const left = previous.current.filter((other) => other.key !== entry.key || other.present);
        if (left.length === previous.current.length) return;
        previous.current = left;
        rerender();
      }}
    >
      {cloneElement(entry.node)}
    </Grow>
  ));
}

/** Dots and bars. With no `onPick` they only show where one is. */
export function CarouselMarks({
  kind,
  keys,
  index,
  label,
  goToLabel,
  onPick,
}: {
  kind: 'dots' | 'bars';
  keys: string[];
  index: number;
  label: string;
  goToLabel: (slide: number) => string;
  onPick?: (index: number) => void;
}) {
  const items = keys.map((key, at) => {
    const current = at === index;
    const mark = (
      <span
        aria-hidden
        data-carousel-mark=""
        className={cn(
          'block rounded-full motion-carousel-mark forced-colors:forced-color-adjust-none',
          kind === 'dots' ? cn('h-2', current ? 'w-6' : 'w-2') : 'h-1 w-8',
          current
            ? 'bg-accent forced-colors:bg-[Highlight]'
            : 'bg-neutral-soft forced-colors:bg-[GrayText]',
        )}
      />
    );
    if (!onPick) {
      return (
        <span key={key} data-current={current ? '' : undefined} className="flex px-[calc(--spacing(1)-1px)]">
          {mark}
        </span>
      );
    }
    return (
      <button
        key={key}
        type="button"
        data-carousel-pick={at}
        data-current={current ? '' : undefined}
        aria-label={goToLabel(at + 1)}
        aria-current={current ? 'true' : undefined}
        tabIndex={current ? 0 : -1}
        onClick={() => onPick(at)}
        className={cn(
          'flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-control px-[calc(--spacing(1)-1px)]',
          // Marks stand too close for a wider target: it only grows up and down.
          'pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-2.5',
          'motion-state hover:*:not-data-current:brightness-90',
          rowFocusRing,
        )}
      >
        {mark}
      </button>
    );
  });

  return (
    <span
      {...(onPick ? { role: 'group', 'aria-label': label } : { 'aria-hidden': true })}
      data-carousel-indicator={kind}
      // The room beside the outer marks is not part of the row.
      className="-mx-[calc(--spacing(1)-1px)] flex min-w-0 flex-wrap items-center"
    >
      <Growing items={items} />
    </span>
  );
}

/** The pictures under a gallery. */
export function CarouselThumbnails({
  slides,
  index,
  label,
  goToLabel,
  onPick,
}: {
  slides: { key: string; thumbnail: ReactNode }[];
  index: number;
  label: string;
  goToLabel: (slide: number) => string;
  onPick: (index: number) => void;
}) {
  const row = useRef<HTMLDivElement>(null);

  // Keeps the picture of the slide shown in view, moving its own row only.
  useLayoutEffect(() => {
    const element = row.current;
    const picked = element?.querySelector<HTMLElement>(`[data-carousel-pick="${index}"]`);
    if (!element || !picked || element.scrollWidth <= element.clientWidth) return;
    const outer = element.getBoundingClientRect();
    const inner = picked.getBoundingClientRect();
    const by =
      Math.min(0, inner.left - outer.left - 4) || Math.max(0, inner.right - outer.right + 4);
    if (by) element.scrollBy?.({ left: by, behavior: 'smooth' });
  }, [index]);

  const items = slides.map(({ key, thumbnail }, at) => {
    const current = at === index;
    return (
      <button
        key={key}
        type="button"
        data-carousel-pick={at}
        data-current={current ? '' : undefined}
        aria-label={goToLabel(at + 1)}
        aria-current={current ? 'true' : undefined}
        tabIndex={current ? 0 : -1}
        onClick={() => onPick(at)}
        className={cn(
          'flex h-14 w-[65px] shrink-0 cursor-pointer items-center justify-center overflow-clip rounded-lg bg-row',
          'outline-2 outline-transparent outline-solid motion-state focus-visible:shadow-focus-accent',
          'hover:brightness-95 [&_img]:size-full [&_img]:object-cover',
          // Forced colours drop the ring: a thicker edge says it.
          'forced-colors:focus-visible:outline-4 forced-colors:focus-visible:outline-[Highlight]',
          current
            ? 'outline-accent forced-colors:outline-[Highlight]'
            : 'forced-colors:outline-1 forced-colors:outline-[CanvasText]',
        )}
      >
        {thumbnail}
      </button>
    );
  });

  return (
    <div
      ref={row}
      role="group"
      aria-label={label}
      className={cn(
        // Room for the outline and the focus ring, which the scroller would clip.
        '-m-1 flex max-w-[calc(100%+0.5rem)] gap-2 overflow-x-auto p-1',
        '[scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden',
      )}
    >
      <Growing className="[--collapse-gap:--spacing(2)]" items={items} />
    </div>
  );
}
