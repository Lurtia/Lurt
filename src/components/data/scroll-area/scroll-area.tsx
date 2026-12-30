'use client';

import { ScrollArea as BaseScrollArea } from '@base-ui/react/scroll-area';
import { useRef, useState, type CSSProperties } from 'react';

import { cn } from '../../../lib/cn';
import { useThumbGlide } from './use-thumb-glide';

/** The axes a scroll area scrolls, the Figma "Orientation". */
export type ScrollAreaOrientation = 'vertical' | 'horizontal' | 'both';

type Axis = 'vertical' | 'horizontal';

/**
 * Besides these, takes every prop of Base UI's `ScrollArea.Root`, a `<div>`.
 * `aria-label`, `aria-labelledby`, `aria-describedby`, `role` and `onScroll` go
 * to the viewport, the element that scrolls and takes focus.
 */
export interface ScrollAreaProps extends Omit<BaseScrollArea.Root.Props, 'className'> {
  /** @default 'vertical' */
  orientation?: ScrollAreaOrientation;
  /**
   * The card of the Figma "Scroll area": a raised surface with 8px of padding
   * and the scrollbars inset from its round corners. Turn it off inside a card
   * or a dialog: the scrollbars then sit at the edges, with room for them beside
   * the content.
   * @default true
   */
  surface?: boolean;
  /** For the root. Give it the size: a height or `max-h-*`, a width if need be. */
  className?: string;
  /** For the element that scrolls: `ref`, `id`, `tabIndex` and the like. */
  viewportProps?: Omit<BaseScrollArea.Viewport.Props, 'className'> & { className?: string };
  /** For the box around the content, which holds the padding. */
  contentProps?: Omit<BaseScrollArea.Content.Props, 'className'> & { className?: string };
}

// The padding of the content, which keeps it clear of the scrollbars.
const gutters = {
  surface: { vertical: 'p-surface pe-4', horizontal: 'p-surface pb-4', both: 'p-surface pe-4 pb-4' },
  bare: { vertical: 'pe-5', horizontal: 'pb-7.5', both: 'pe-5 pb-7.5' },
} satisfies Record<string, Record<ScrollAreaOrientation, string>>;

// Where the scrollbars sit, from the Figma frames. Inline styles, because Base UI
// places them with inline styles. With both, they keep clear of each other's end
// whether or not the other one is showing, so that neither ever jumps.
const insets = {
  surface: {
    vertical: {
      vertical: { top: 16, bottom: 16, insetInlineEnd: 4 },
      both: { top: 18, bottom: 26, insetInlineEnd: 4 },
    },
    horizontal: {
      horizontal: { insetInlineStart: 16, insetInlineEnd: 16, bottom: 2 },
      both: { insetInlineStart: 16, insetInlineEnd: 24, bottom: 2 },
    },
  },
  bare: {
    vertical: {
      vertical: { top: 0, bottom: 0, insetInlineEnd: 0 },
      both: { top: 0, bottom: 14, insetInlineEnd: 0 },
    },
    horizontal: {
      horizontal: { insetInlineStart: 0, insetInlineEnd: 0, bottom: 2 },
      both: { insetInlineStart: 0, insetInlineEnd: 12, bottom: 2 },
    },
  },
} satisfies Record<string, Record<Axis, Partial<Record<ScrollAreaOrientation, CSSProperties>>>>;

const overflow = {
  vertical: 'hidden scroll',
  horizontal: 'scroll hidden',
  both: 'scroll',
} satisfies Record<ScrollAreaOrientation, string>;

function Scrollbar({ axis, style }: { axis: Axis; style: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  // From the press on the thumb or the track to the release, wherever the pointer goes.
  const [dragging, setDragging] = useState(false);
  const release = () => setDragging(false);
  useThumbGlide(ref, axis);
  return (
    <BaseScrollArea.Scrollbar
      ref={ref}
      orientation={axis}
      // Always there, so that it can fade in and out.
      keepMounted
      data-slot="scroll-area-scrollbar"
      data-dragging={dragging ? '' : undefined}
      onPointerDown={(event) => {
        if (event.button === 0) setDragging(true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onPointerMove={(event) => {
        // A release that never arrived.
        if (event.buttons % 2 === 0) release();
      }}
      className={cn(
        'group/scrollbar motion-scrollbar flex items-center rounded-full',
        'hover:bg-row data-dragging:bg-row',
        // Forced colours drop the fill of the track.
        'forced-colors:hover:outline-1 forced-colors:hover:-outline-offset-1',
        'forced-colors:data-dragging:outline-1 forced-colors:data-dragging:-outline-offset-1',
        axis === 'vertical'
          ? 'w-3 flex-col py-0.5 not-data-has-overflow-y:invisible not-data-has-overflow-y:opacity-0'
          : 'h-3 flex-row px-0.5 not-data-has-overflow-x:invisible not-data-has-overflow-x:opacity-0',
      )}
      style={style}
    >
      <BaseScrollArea.Thumb
        data-slot="scroll-area-thumb"
        className={cn(
          'motion-scroll-thumb shrink-0 rounded-full bg-neutral-soft',
          'group-hover/scrollbar:bg-text-subtle group-data-dragging/scrollbar:bg-text-muted',
          // Over the colours for hover and dragging, which forced colours would
          // turn into the canvas.
          'forced-colors:bg-[CanvasText]!',
          axis === 'vertical'
            ? 'w-1.5 group-hover/scrollbar:w-2 group-data-dragging/scrollbar:w-2'
            : 'h-1.5 group-hover/scrollbar:h-2 group-data-dragging/scrollbar:h-2',
        )}
      />
    </BaseScrollArea.Scrollbar>
  );
}

/**
 * A clipped region with its own thin scrollbar. The thumb grows and a track
 * appears under the pointer. While it has something to scroll, the region is a
 * Tab stop and scrolls with the arrow keys, so name it with `aria-label` or
 * `aria-labelledby`.
 */
export function ScrollArea({
  orientation = 'vertical',
  surface = true,
  className,
  viewportProps,
  contentProps,
  role,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  onScroll,
  children,
  ...props
}: ScrollAreaProps) {
  const look = surface ? 'surface' : 'bare';
  const axes: Axis[] = orientation === 'both' ? ['vertical', 'horizontal'] : [orientation];

  return (
    <BaseScrollArea.Root
      data-slot="scroll-area"
      {...props}
      className={cn(
        'relative flex min-h-0 min-w-0 flex-col',
        // outline-hidden is the edge of the card where forced colours drop its shadow.
        surface && 'rounded-xl bg-surface-raised shadow-elevation-1 outline-hidden',
        className,
      )}
    >
      <BaseScrollArea.Viewport
        data-slot="scroll-area-viewport"
        role={role ?? (label || labelledBy ? 'region' : undefined)}
        aria-label={label}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        onScroll={onScroll}
        {...viewportProps}
        className={cn(
          // Positioned, so that what is placed absolutely in the content, such as
          // `sr-only` text, is clipped and scrolls with it. Left to the root, it
          // would escape the box and stretch the page.
          'motion-state relative isolate min-h-0 flex-auto rounded-[inherit]',
          'outline-hidden focus-visible:shadow-focus-accent',
          viewportProps?.className,
        )}
        style={{ overflow: overflow[orientation], ...viewportProps?.style }}
      >
        <BaseScrollArea.Content
          data-slot="scroll-area-content"
          {...contentProps}
          className={cn(
            gutters[look][orientation],
            // Without a horizontal scrollbar, long words wrap.
            orientation === 'vertical' && 'wrap-break-word',
            contentProps?.className,
          )}
          // Base UI lets the content grow as wide as its longest line.
          style={{
            ...(orientation === 'vertical' ? { minWidth: 0 } : undefined),
            ...contentProps?.style,
          }}
        >
          {children}
        </BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      {axes.map((axis) => {
        const places: Partial<Record<ScrollAreaOrientation, CSSProperties>> = insets[look][axis];
        return <Scrollbar key={axis} axis={axis} style={places[orientation]!} />;
      })}
    </BaseScrollArea.Root>
  );
}
