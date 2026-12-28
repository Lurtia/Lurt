'use client';

// The "unavailable because…" state of a control: it keeps its place in the Tab
// order, does nothing, and says why. The reason is its accessible description,
// and a bubble under hover, keyboard focus or a press, so that touch gets it too.
//
// The bubble places itself instead of using Base UI: every button can be
// unavailable, and a positioning engine would treble the size of `Button`.

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type HTMLAttributes,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { createPortal } from 'react-dom';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { ArrowShape, arrowStyles } from '../popup-arrow';
import type { OverlayPlacement } from '../types';
import { tooltipBubble } from './tooltip-styles';

/** As a tooltip waits under a resting pointer. */
const openDelay = 600;
/** Time to move the pointer from the control onto the bubble. */
const closeDelay = 100;
/** Between the control and the bubble, and between the bubble and the edge of the window. */
const gap = 12;
const edge = 8;
/** How close to a corner of the bubble its arrow may point. */
const arrowPadding = 19;

const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;

/** A side, or the one where a line of text ends. */
type Placement = OverlayPlacement | 'inline-end';

/** Where the bubble goes: on the side asked for, unless only another has room. */
function place(anchor: Element, bubble: HTMLElement, placement: Placement) {
  const at = anchor.getBoundingClientRect();
  const { clientWidth, clientHeight } = anchor.ownerDocument.documentElement;
  // Unlike the bounding box, not changed by the bubble scaling in.
  const { offsetWidth: width, offsetHeight: height } = bubble;
  const room = {
    top: at.top,
    bottom: clientHeight - at.bottom,
    left: at.left,
    right: clientWidth - at.right,
  };
  const fits = (side: OverlayPlacement) =>
    room[side] >= (side === 'top' || side === 'bottom' ? height : width) + gap + edge;

  const rtl = placement === 'inline-end' && getComputedStyle(anchor).direction === 'rtl';
  let side: OverlayPlacement = placement === 'inline-end' ? (rtl ? 'left' : 'right') : placement;
  if (!fits(side)) {
    if (fits(opposite[side])) side = opposite[side];
    else if (side === 'left' || side === 'right') side = fits('top') ? 'top' : 'bottom';
  }

  const within = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
  const vertical = side === 'top' || side === 'bottom';
  const centre = vertical ? at.left + at.width / 2 : at.top + at.height / 2;
  const size = vertical ? width : height;
  const cross = within(
    centre - size / 2,
    edge,
    (vertical ? clientWidth : clientHeight) - edge - size,
  );
  const main = {
    top: at.top - gap - height,
    bottom: at.bottom + gap,
    left: at.left - gap - width,
    right: at.right + gap,
  }[side];
  return {
    side,
    left: vertical ? cross : main,
    top: vertical ? main : cross,
    /** From the start of the edge the arrow is on. */
    arrow: within(centre - cross, arrowPadding, size - arrowPadding),
  };
}

function Bubble({
  anchor,
  placement,
  text,
  ref,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  anchor: Element;
  placement: Placement;
  text: string;
  ref?: Ref<HTMLDivElement>;
}) {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [position, setPosition] = useState<ReturnType<typeof place>>();
  const setRefs = useCallback(
    (element: HTMLDivElement | null) => {
      setNode(element);
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref],
  );

  useLayoutEffect(() => {
    if (!node) return;
    // The top layer: over dialogs, and clipped by nothing.
    try {
      node.showPopover?.();
    } catch {
      // Shown already.
    }
    const update = () => setPosition(place(anchor, node, placement));
    update();
    const view = anchor.ownerDocument.defaultView;
    view?.addEventListener('scroll', update, true);
    view?.addEventListener('resize', update);
    // A control that grows under the pointer, such as a row of a rail.
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    resize?.observe(anchor);
    return () => {
      resize?.disconnect();
      view?.removeEventListener('scroll', update, true);
      view?.removeEventListener('resize', update);
    };
  }, [node, anchor, placement, text]);

  const side = position?.side ?? (placement === 'inline-end' ? 'right' : placement);
  const vertical = side === 'top' || side === 'bottom';
  const arrow = position ? position.arrow : 0;

  return (
    <div
      {...props}
      ref={setRefs}
      popover="manual"
      data-side={side}
      className={cn(
        tooltipBubble,
        'fixed inset-auto m-0 w-max max-w-[min(16rem,calc(100vw-1rem))] overflow-visible border-0',
        'bg-text text-surface',
      )}
      style={{
        left: position?.left ?? 0,
        top: position?.top ?? 0,
        transformOrigin: {
          top: `${arrow}px calc(100% + ${gap}px)`,
          bottom: `${arrow}px -${gap}px`,
          left: `calc(100% + ${gap}px) ${arrow}px`,
          right: `-${gap}px ${arrow}px`,
        }[side],
      }}
    >
      <span
        data-side={side}
        className={cn('absolute text-text', arrowStyles.sm)}
        style={vertical ? { left: arrow - 7 } : { top: arrow - 7 }}
      >
        <ArrowShape size="sm" />
      </span>
      <span className="min-w-0 wrap-anywhere">{text}</span>
    </div>
  );
}

export interface Unavailable {
  /** For the control, merged with its own handlers. Undefined while it is available. */
  props:
    (HTMLAttributes<HTMLElement> & { 'data-disabled': ''; 'data-unavailable': '' }) | undefined;
  /** Goes inside the control: what its description points at. */
  description: ReactNode;
  /** Goes beside the control, always in the same place: the bubble with the reason. */
  hint: ReactNode;
}

export function useUnavailable(
  reason: string | undefined,
  {
    placement = 'top',
    describedBy,
  }: {
    /** The side of the control the bubble opens on. */
    placement?: Placement;
    /** What describes the control already. */
    describedBy?: string | undefined;
  } = {},
): Unavailable {
  const id = useId();
  const active = Boolean(reason);
  const [anchor, setAnchor] = useState<Element | null>(null);
  const [open, setOpen] = useState(false);
  // What the bubble says while it leaves.
  const [kept, setKept] = useState(reason);
  if (active && kept !== reason) setKept(reason);
  // Back again later, it waits to be asked.
  if (!active && open) setOpen(false);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stop = useCallback(() => clearTimeout(timer.current), []);
  useEffect(() => stop, [stop]);
  useEffect(() => {
    if (!active) stop();
  }, [active, stop]);

  const show = (element: Element) => {
    stop();
    setAnchor(element);
    setOpen(true);
  };
  const hide = useCallback(() => {
    stop();
    setOpen(false);
  }, [stop]);
  const hideSoon = () => {
    stop();
    timer.current = setTimeout(() => setOpen(false), closeDelay);
  };

  useEffect(() => {
    if (!open || !anchor) return;
    const document = anchor.ownerDocument;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      // The bubble closes first, not the dialog around it.
      event.preventDefault();
      event.stopPropagation();
      hide();
    };
    // Touch has no pointer that leaves, and Safari gives a tapped button no focus.
    const onPointerDown = (event: Event) => {
      const target = event.target as Element;
      if (!anchor.contains(target) && !target.closest(`[data-unavailable-hint="${id}"]`)) hide();
    };
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [open, anchor, hide, id]);

  const props: Unavailable['props'] = active
    ? {
        'aria-disabled': true,
        'aria-describedby': describedBy ? `${describedBy} ${id}` : id,
        'data-disabled': '',
        'data-unavailable': '',
        onPointerEnter: (event: PointerEvent<HTMLElement>) => {
          if (event.pointerType === 'touch') return;
          const element = event.currentTarget;
          stop();
          timer.current = setTimeout(() => show(element), openDelay);
        },
        onPointerLeave: (event: PointerEvent<HTMLElement>) => {
          if (event.pointerType !== 'touch') hideSoon();
        },
        onFocus: (event: FocusEvent<HTMLElement>) => {
          if (event.target === event.currentTarget && event.target.matches(':focus-visible')) {
            show(event.currentTarget);
          }
        },
        onBlur: hide,
        onClickCapture: (event: MouseEvent<HTMLElement>) => {
          // No link to follow and no form to send.
          event.preventDefault();
          show(event.currentTarget);
        },
        // Nor a new tab by the middle button.
        onAuxClickCapture: (event: MouseEvent<HTMLElement>) => event.preventDefault(),
      }
    : undefined;

  return {
    props,
    description: active ? (
      // Hidden, so that it is no part of the name of the control.
      <span id={id} hidden>
        {reason}
      </span>
    ) : null,
    hint:
      anchor && kept
        ? createPortal(
            <Presence present={open && active} appear>
              <Bubble
                anchor={anchor}
                placement={placement}
                text={kept}
                // Screen readers have it as the description of the control.
                aria-hidden
                data-unavailable-hint={id}
                onPointerEnter={stop}
                onPointerLeave={hideSoon}
              />
            </Presence>,
            // Inside a dialog, a press on the bubble is not one outside it.
            anchor.closest('dialog, [role=dialog], [role=alertdialog]') ??
              anchor.ownerDocument.body,
          )
        : null,
  };
}
