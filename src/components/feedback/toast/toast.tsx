'use client';

import { useDirection } from '@base-ui/react/direction-provider';
import { Toast } from '@base-ui/react/toast';
import { X } from 'lucide-react';
import {
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type CSSProperties,
  type FocusEvent,
  type ReactNode,
  type RefObject,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { focusElsewhere } from '../alert/focus-elsewhere';
import { Crossfade } from '../shared/crossfade';
import { dismissStyles } from '../shared/dismiss-styles';
import {
  ToastBody,
  toastMessage,
  toastRow,
  toastSurface,
  toastTitle,
  type ToastTone,
} from './toast-card';

/**
 * The corner or edge the stack sits in. `left` and `right` are the start and the
 * end of the line, so they trade places in right-to-left.
 */
export type ToastPosition =
  'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

/** What `add({ data })` understands. */
export interface ToastData {
  /** Shows the X. An update keeps the last value it was given. @default true */
  close?: boolean;
}

/**
 * Besides these, `ref`, `style`, `id`, `data-*`, `aria-*` and event handlers go
 * to the viewport that holds the stack. Its accessible name is `Notifications`;
 * translate it with `aria-label`.
 */
export interface ToastProviderProps
  extends Toast.Provider.Props, Omit<ComponentProps<'div'>, 'children'> {
  /** @default 'bottom-right' */
  position?: ToastPosition;
  /** For the viewport that holds the stack. */
  className?: string;
  /** The accessible name of the X. @default 'Close' */
  closeLabel?: string;
}

const positions: Record<ToastPosition, string> = {
  'top-left': 'top-4 start-4 [--lurt-toast-direction:1]',
  'top-center': 'top-4 inset-x-0 mx-auto [--lurt-toast-direction:1]',
  'top-right': 'top-4 end-4 [--lurt-toast-direction:1]',
  'bottom-left': 'bottom-4 start-4',
  'bottom-center': 'bottom-4 inset-x-0 mx-auto',
  'bottom-right': 'end-4 bottom-4',
};

/** Base UI's `add` takes any `type`; `promise` sets 'loading', 'success' and 'error'. */
function toneOf(type: string | undefined): ToastTone {
  if (type === 'error') return 'danger';
  if (
    type === 'success' ||
    type === 'warning' ||
    type === 'danger' ||
    type === 'info' ||
    type === 'loading'
  ) {
    return type;
  }
  return 'neutral';
}

/** Changes when the text does, so the old line can fade out under the new one. */
const textKey = (node: ReactNode, updateKey = 0) =>
  typeof node === 'string' || typeof node === 'number' ? `text:${node}` : `node:${updateKey}`;

/** Whether there is anything to draw: `0` is content, `''` and `false` are not. */
const has = (node: ReactNode) => node != null && typeof node !== 'boolean' && node !== '';

// Forced colours drop the fill and the shadows: the edge and the focus ring need
// outlines of their own.
const forcedEdge = [
  'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
  'forced-colors:focus-visible:outline-4 forced-colors:focus-visible:-outline-offset-4',
  'forced-colors:focus-visible:outline-[Highlight]',
];

// F6 focuses the viewport, which has no box: the toast at its edge shows it.
const frontOfFocusedViewport = [
  'in-focus-visible:shadow-focus-accent',
  'forced-colors:in-focus-visible:outline-4 forced-colors:in-focus-visible:-outline-offset-4',
  'forced-colors:in-focus-visible:outline-[Highlight]',
];

function ToastList({
  top,
  swipeSides,
  closeLabel,
  emptyLabel,
  viewport,
  cameFrom,
}: {
  top: boolean;
  swipeSides: ('left' | 'right')[];
  closeLabel: string;
  emptyLabel: string;
  viewport: RefObject<HTMLDivElement | null>;
  cameFrom: RefObject<HTMLElement | null>;
}) {
  const { toasts } = Toast.useToastManager<ToastData>();

  // Base UI hands focus on when a focused toast closes, but knows where it came
  // from only after F6. Nothing on its way out may keep focus.
  useLayoutEffect(() => {
    const box = viewport.current;
    const active = box?.ownerDocument.activeElement;
    if (!box || !active) return;
    const owner = toasts.find((toast) => toast.ref?.current?.contains(active));
    if (!owner) return;
    if (owner.transitionStatus !== 'ending' && !owner.limited) {
      // The X of a toast that no longer has one.
      if (active.closest('[inert]')) owner.ref?.current?.focus({ preventScroll: true });
      return;
    }
    // By place in the DOM: a toast added just now has no `ref` in this list yet.
    const next = toasts.findIndex((toast) => toast.transitionStatus !== 'ending' && !toast.limited);
    if (next >= 0) (box.children[next] as HTMLElement).focus({ preventScroll: true });
    else focusElsewhere(box, cameFrom.current);
  }, [toasts, viewport, cameFrom]);

  const front = toasts.find((toast) => toast.transitionStatus !== 'ending')?.id;

  return toasts.map((toast) => {
    const tone = toneOf(toast.type);
    const hasTitle = has(toast.title);
    const hasDescription = has(toast.description);
    const descriptionId = `${toast.id}-description`;
    return (
      <Toast.Root
        key={toast.id}
        toast={toast}
        data-tone={tone}
        swipeDirection={[top ? 'up' : 'down', ...swipeSides]}
        // Without a title the message names the toast instead of describing it.
        // Without either there is only what the whole stack is called.
        {...(hasTitle
          ? null
          : hasDescription
            ? { 'aria-labelledby': descriptionId, 'aria-describedby': undefined }
            : { 'aria-label': emptyLabel })}
        onKeyDown={(event) => {
          // Escape closes this toast only, not a dialog or menu behind it.
          if (event.key === 'Escape') event.stopPropagation();
        }}
        className={cn(
          'absolute inset-x-0 cursor-default outline-none select-none motion-toast',
          toastSurface,
          'focus-visible:shadow-focus-accent',
          forcedEdge,
          toast.id === front && frontOfFocusedViewport,
          // Covers the gap to the next toast, so hovering the stack stays one hover.
          'after:absolute after:inset-x-0 after:h-3',
          top ? 'top-0 after:top-full' : 'bottom-0 after:bottom-full',
        )}
      >
        <Toast.Content className={toastRow}>
          <ToastBody
            tone={tone}
            close={
              <Presence present={toast.data?.close !== false}>
                <span
                  // 32px to aim at, 16px in the layout, as drawn.
                  className="-m-2 w-8 shrink-0 motion-collapse-x not-data-ending-style:not-data-starting-style:overflow-visible"
                  style={{ '--collapse-gap': '4px' } as CSSProperties}
                >
                  <Toast.Close
                    aria-label={closeLabel}
                    // Base UI hides it until the stack is hovered; this stack is always open.
                    aria-hidden={false}
                    className={cn(dismissStyles)}
                  >
                    <X aria-hidden />
                  </Toast.Close>
                </span>
              </Presence>
            }
          >
            {hasTitle ? (
              <Toast.Title className={toastTitle}>
                <Crossfade swapKey={textKey(toast.title, toast.updateKey)}>{toast.title}</Crossfade>
              </Toast.Title>
            ) : null}
            {hasDescription ? (
              <Toast.Description id={descriptionId} className={toastMessage}>
                <Crossfade swapKey={textKey(toast.description, toast.updateKey)}>
                  {toast.description}
                </Crossfade>
              </Toast.Description>
            ) : null}
          </ToastBody>
        </Toast.Content>
      </Toast.Root>
    );
  });
}

/**
 * Holds the toasts and draws their stack, newest next to the screen edge. Add
 * toasts with `useToastManager` from inside it, or pass a `toastManager` made
 * with `createToastManager` to add them from anywhere.
 *
 *     toast.add({ type: 'success', title: 'Project created', description: 'Lurt is ready.' })
 *
 * `type` is the Figma tone: `success`, `warning`, `danger` (or `error`), `info`,
 * `loading`, and neutral when left out. `data: { close: false }` drops the X.
 *
 * A toast is announced politely; with `priority: 'high'` it interrupts. It never
 * takes focus: F6 moves focus to the stack, Escape closes the focused toast, and
 * a swipe towards the nearest edge closes one too.
 */
export function ToastProvider({
  position = 'bottom-right',
  closeLabel = 'Close',
  limit,
  timeout,
  toastManager,
  children,
  className,
  onFocus,
  ...props
}: ToastProviderProps) {
  const rtl = useDirection() === 'rtl';
  const [edge, side] = position.split('-') as ['top' | 'bottom', 'left' | 'center' | 'right'];
  const start = rtl ? 'right' : 'left';
  const end = rtl ? 'left' : 'right';

  const viewport = useRef<HTMLDivElement | null>(null);
  const cameFrom = useRef<HTMLElement | null>(null);
  const rememberOrigin = (event: FocusEvent<HTMLDivElement>) => {
    onFocus?.(event);
    const from = event.relatedTarget as HTMLElement | null;
    if (from && !event.currentTarget.contains(from)) cameFrom.current = from;
  };

  return (
    <Toast.Provider limit={limit} timeout={timeout} toastManager={toastManager}>
      {children}
      <Toast.Portal>
        <Toast.Viewport
          {...props}
          onFocus={rememberOrigin}
          className={cn(
            // Not outline-hidden: forced colours would draw it around the empty box.
            'fixed z-toast w-85 max-w-[calc(100vw-2rem)] outline-none',
            positions[position],
            className,
          )}
        >
          {/* A box of its own for the focus logic: the ref of the viewport is the caller's. */}
          <div ref={viewport} className="contents">
            <ToastList
              top={edge === 'top'}
              swipeSides={[side === 'left' ? start : end]}
              closeLabel={closeLabel}
              emptyLabel={props['aria-label'] ?? 'Notifications'}
              viewport={viewport}
              cameFrom={cameFrom}
            />
          </div>
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

/** Inside a `ToastProvider`: the toasts, and `add`, `update`, `close` and `promise`. */
export const useToastManager = Toast.useToastManager;
/** A manager to pass as `toastManager`, to add toasts from outside React. */
export const createToastManager = Toast.createToastManager;
