'use client';

import { useDirection } from '@base-ui/react/direction-provider';
import { Toast } from '@base-ui/react/toast';
import { X } from 'lucide-react';
import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { buttonVariants } from '../../forms/button/button-variants';
import { focusElsewhere } from '../alert/focus-elsewhere';
import { Crossfade } from '../shared/crossfade';
import { dismissStyles } from '../shared/dismiss-styles';
import { markScrolling, outOfRoom } from './fit-window';
import { KeepMoving } from './keep-moving';
import { ToastBody, toastMessage, toastRow, toastTitle, type ToastTone } from './toast-card';

/**
 * The corner or edge the stack sits in. `left` and `right` are the start and the
 * end of the line, so they trade places in right-to-left.
 */
export type ToastPosition =
  'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

/** What `add({ data })` understands. */
export interface ToastData {
  /** Shows the X. An update keeps the last value it was given. @default true */
  closeButton?: boolean;
}

type BaseManager<Data extends object> = ReturnType<typeof Toast.createToastManager<Data>>;
type AddOptions<Data extends object> = Parameters<BaseManager<Data>['add']>[0];
type UpdateOptions<Data extends object> = Exclude<
  Parameters<BaseManager<Data>['update']>[1],
  (...args: never[]) => unknown
>;
type Previous<Data extends object> = ReturnType<
  typeof Toast.useToastManager<Data>
>['toasts'][number];
type Settled<Data extends object, Result> =
  string | UpdateOptions<Data> | ((result: Result) => string | UpdateOptions<Data>);

/** What a toast manager does. */
export interface ToastActions<Data extends object = any> {
  add: <T extends Data = Data>(options: AddOptions<T>) => string;
  update: <T extends Data = Data>(
    id: string,
    options: UpdateOptions<T> | ((previous: Previous<T>) => UpdateOptions<T>),
  ) => void;
  close: (id?: string) => void;
  promise: <Value, T extends Data = Data>(
    promise: Promise<Value>,
    options: {
      loading: string | AddOptions<T>;
      success: Settled<T, Value>;
      error: Settled<T, any>;
    },
  ) => Promise<Value>;
}

/** What `createToastManager` makes, for `toastManager` of a `ToastProvider`. */
export type ToastManager<Data extends object = any> = ToastActions<Data> &
  Pick<BaseManager<Data>, ' subscribe'>;
/** What `useToastManager` returns. */
export type ToastManagerValue<Data extends object = any> = ToastActions<Data> & {
  toasts: Previous<Data>[];
};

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

// The text on its way out leaves the layout at once, so the card has one new
// height to ease to, and stays where it was drawn (--lurt-toast-shift).
const swapping = cn(
  'relative [&>[inert]]:absolute [&>[inert]]:inset-x-0 [&>[inert]]:top-0',
  '[&>[inert]]:translate-y-(--lurt-toast-shift,0px)',
);

// A message stops short of the height of the window: 1rem at each end, the
// padding of the card and a title of two lines (see markScrolling).
const scrolling = cn(
  '[&>*]:max-h-[calc(100dvh-6rem)] [&>[data-scrolls]]:overflow-y-auto',
  '[&>[data-scrolls]]:overscroll-contain',
  // An outline, which forced colours keep.
  '[&>:focus-visible]:outline-2 [&>:focus-visible]:outline-solid',
  '[&>:focus-visible]:outline-(--lurt-shadow-focus-accent)',
);

/** A whole line that comes or goes with an update, in its own row of the text. */
const line = [
  'col-start-1 motion-fade [&[inert]]:absolute [&[inert]]:inset-x-0',
  '[&[inert]]:translate-y-(--lurt-toast-shift,0px)',
];

// The card is drawn behind the content, so that it can ease to a new height (see
// motion-toast) while the toast takes that height at once, as Base UI measures it.
const card = [
  'isolate rounded-xl outline-none',
  'before:absolute before:inset-x-0 before:-z-10 before:rounded-xl',
  'before:bg-surface-raised before:shadow-soft-4',
  'focus-visible:before:shadow-focus-accent',
  // Forced colours drop the fill and the shadows: the edge and the focus ring
  // need outlines of their own.
  'forced-colors:before:outline-1 forced-colors:before:-outline-offset-1',
  'forced-colors:before:outline-solid',
  'forced-colors:focus-visible:before:outline-4 forced-colors:focus-visible:before:-outline-offset-4',
  'forced-colors:focus-visible:before:outline-[Highlight]',
];

// F6 focuses the viewport, which has no box: the toast at its edge shows it.
const frontOfFocusedViewport = [
  'in-focus-visible:before:shadow-focus-accent',
  'forced-colors:in-focus-visible:before:outline-4',
  'forced-colors:in-focus-visible:before:-outline-offset-4',
  'forced-colors:in-focus-visible:before:outline-[Highlight]',
];

/**
 * The button of a toast that offers an action. It is as high as `Button`'s `xs`,
 * and takes no height of its own in the row.
 */
const action = cn(buttonVariants({ variant: 'ghost', size: 'xs' }), '-my-1 font-semibold');

function ToastList({
  top,
  swipeSides,
  closeLabel,
  emptyLabel,
  viewport,
  cameFrom,
  closeFront,
}: {
  top: boolean;
  swipeSides: ('left' | 'right')[];
  closeLabel: string;
  emptyLabel: string;
  viewport: RefObject<HTMLDivElement | null>;
  cameFrom: RefObject<HTMLElement | null>;
  closeFront: RefObject<(() => void) | null>;
}) {
  const { toasts, close } = Toast.useToastManager<ToastData>();

  // Toasts that would reach past the window wait, like those over the limit.
  const [waiting, setWaiting] = useState<ReadonlySet<string>>(() => new Set());
  useLayoutEffect(() => {
    const box = viewport.current;
    const view = box?.ownerDocument.defaultView;
    if (!box || !view) return;
    const fit = () => {
      markScrolling(box);
      setWaiting((before) => outOfRoom(toasts, box, top, before));
    };
    fit();
    view.addEventListener('resize', fit);
    return () => view.removeEventListener('resize', fit);
  }, [toasts, top, viewport]);

  // Base UI hands focus on when a focused toast closes, but knows where it came
  // from only after F6. Nothing on its way out may keep focus.
  useLayoutEffect(() => {
    const box = viewport.current;
    const active = box?.ownerDocument.activeElement;
    if (!box || !active) return;
    const owner = toasts.find((toast) => toast.ref?.current?.contains(active));
    if (!owner) return;
    if (owner.transitionStatus !== 'ending' && !owner.limited && !waiting.has(owner.id)) {
      // The X of a toast that no longer has one.
      if (active.closest('[inert]')) owner.ref?.current?.focus({ preventScroll: true });
      return;
    }
    // By place in the DOM: a toast added just now has no `ref` in this list yet.
    const next = toasts.findIndex((toast) => toast.transitionStatus !== 'ending' && !toast.limited);
    if (next >= 0) (box.children[next] as HTMLElement).focus({ preventScroll: true });
    else focusElsewhere(box, cameFrom.current);
  }, [toasts, waiting, viewport, cameFrom]);

  // Text is centred on the card, so when an update makes the card taller or
  // shorter, the new text starts half the difference away from the old one.
  const drawn = useRef(new Map<string, { height: number; updateKey?: number }>());
  useLayoutEffect(() => {
    for (const { id, ref, height, updateKey } of toasts) {
      const element = ref?.current;
      if (!element || !height) continue;
      const last = drawn.current.get(id);
      if (last && (last.height !== height || last.updateKey !== updateKey)) {
        element.style.setProperty('--lurt-toast-shift', `${(height - last.height) / 2}px`);
      }
      drawn.current.set(id, { height, updateKey });
    }
  }, [toasts]);

  const front = toasts.find((toast) => toast.transitionStatus !== 'ending')?.id;
  useLayoutEffect(() => {
    closeFront.current = front === undefined ? null : () => close(front);
  });

  const stack = toasts.map((toast) => {
    const tone = toneOf(toast.type);
    const hasTitle = has(toast.title);
    const hasDescription = has(toast.description);
    const descriptionId = `${toast.id}-description`;
    return (
      <Toast.Root
        key={toast.id}
        toast={toast}
        data-tone={tone}
        {...(waiting.has(toast.id) ? { inert: true, 'data-limited': '' } : null)}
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
          'absolute inset-x-0 cursor-default select-none motion-toast',
          card,
          toast.id === front && frontOfFocusedViewport,
          // Covers the gap to the next toast, so hovering the stack stays one hover.
          'after:absolute after:inset-x-0 after:h-3',
          top
            ? 'top-0 before:top-0 after:top-full'
            : 'bottom-0 before:bottom-0 after:bottom-full',
        )}
      >
        <Toast.Content className={cn(toastRow, 'motion-toast-content')}>
          <ToastBody
            tone={tone}
            action={
              <Presence present={has(toast.actionProps?.children)}>
                <span
                  // One on its way out leaves the row at once, and stays where it was.
                  style={
                    {
                      '--toast-action-end':
                        toast.data?.closeButton === false ? '0.875rem' : '2.625rem',
                    } as CSSProperties
                  }
                  className={cn(
                    'flex max-w-[45%] shrink-0 motion-fade',
                    '[&[inert]]:absolute [&[inert]]:end-(--toast-action-end)',
                  )}
                >
                  <Toast.Action
                    className={action}
                    // After the toast's own `onClick`, which keeps it open with
                    // `event.preventDefault()`.
                    onClick={(event) => {
                      if (!event.defaultPrevented) close(toast.id);
                    }}
                  >
                    <Crossfade swapKey={textKey(toast.actionProps?.children, toast.updateKey)}>
                      {toast.actionProps?.children}
                    </Crossfade>
                  </Toast.Action>
                </span>
              </Presence>
            }
            close={
              <Presence present={toast.data?.closeButton !== false}>
                {/* 32px to aim at, 16px in the layout, as drawn. The text takes or
                    gives up the room at once; only the X fades. */}
                <span className="-m-2 w-8 shrink-0 motion-fade [&[inert]]:absolute [&[inert]]:end-1.5">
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
            <Presence present={hasTitle}>
              <Toast.Title className={cn(toastTitle, line, 'row-start-1')}>
                <Crossfade className={swapping} swapKey={textKey(toast.title, toast.updateKey)}>
                  {toast.title}
                </Crossfade>
              </Toast.Title>
            </Presence>
            <Presence present={hasDescription}>
              <Toast.Description
                id={descriptionId}
                data-message
                className={cn(toastMessage, line, 'row-start-2', hasTitle && 'mt-0.5')}
              >
                <Crossfade
                  className={cn(swapping, scrolling)}
                  swapKey={textKey(toast.description, toast.updateKey)}
                >
                  {toast.description}
                </Crossfade>
              </Toast.Description>
            </Presence>
          </ToastBody>
        </Toast.Content>
      </Toast.Root>
    );
  });
  return (
    <KeepMoving box={viewport} ids={toasts.map((toast) => toast.id)}>
      {stack}
    </KeepMoving>
  );
}

/**
 * Holds the toasts and draws their stack, newest next to the screen edge. Those
 * over `limit`, and those there is no room for in the window, wait out of sight
 * and come back as the ones in front close; their timers run meanwhile. Add
 * toasts with `useToastManager` from inside it, or pass a `toastManager` made
 * with `createToastManager` to add them from anywhere.
 *
 *     toast.add({ type: 'success', title: 'Project created', description: 'Lurt is ready.' })
 *
 * `type` is the Figma tone: `success`, `warning`, `danger` (or `error`), `info`,
 * `loading`, and neutral when left out. `data: { closeButton: false }` drops the X.
 *
 * `actionProps` adds a button, such as "Undo" or "Open": its `children` is the
 * label. Pressing it runs its `onClick` and closes the toast, unless that calls
 * `event.preventDefault()`. Give such a toast a longer `timeout`, or `0`, so
 * that there is time to reach it, and offer the action somewhere else as well.
 *
 *     toast.add({
 *       title: 'Issue deleted',
 *       timeout: 10000,
 *       actionProps: { children: 'Undo', onClick: restore },
 *     })
 *
 * An update keeps the action until it is given `actionProps: undefined`.
 *
 * A toast is announced politely; with `priority: 'high'` it interrupts. It never
 * takes focus: F6 moves focus to the stack, Escape closes the focused toast (the
 * front one while the stack itself has focus), and a swipe towards the nearest edge closes one too.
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
  onKeyDown,
  ...props
}: ToastProviderProps) {
  const rtl = useDirection() === 'rtl';
  const [edge, side] = position.split('-') as ['top' | 'bottom', 'left' | 'center' | 'right'];
  const start = rtl ? 'right' : 'left';
  const end = rtl ? 'left' : 'right';

  const viewport = useRef<HTMLDivElement | null>(null);
  const cameFrom = useRef<HTMLElement | null>(null);
  const closeFront = useRef<(() => void) | null>(null);
  const rememberOrigin = (event: FocusEvent<HTMLDivElement>) => {
    onFocus?.(event);
    const from = event.relatedTarget as HTMLElement | null;
    if (from && !event.currentTarget.contains(from)) cameFrom.current = from;
  };
  // F6 puts the ring on the front toast: Escape there closes that one, not a
  // dialog behind the stack.
  const escapeStack = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.key !== 'Escape' || event.target !== event.currentTarget) return;
    if (!closeFront.current) return;
    event.stopPropagation();
    closeFront.current();
  };

  return (
    <Toast.Provider limit={limit} timeout={timeout} toastManager={toastManager}>
      {children}
      <Toast.Portal>
        <Toast.Viewport
          {...props}
          onFocus={rememberOrigin}
          onKeyDown={escapeStack}
          className={cn(
            // Not outline-hidden: forced colours would draw it around the empty box.
            'fixed z-toast w-85 max-w-[calc(100vw-2rem)] outline-none',
            positions[position],
            className,
          )}
        >
          {/* A box of its own for the focus logic: the ref of the viewport is the caller's. */}
          {/* No box, but its computed gap is the space fit-window counts. */}
          <div ref={viewport} className="contents gap-y-3">
            <ToastList
              top={edge === 'top'}
              swipeSides={[side === 'left' ? start : end]}
              closeLabel={closeLabel}
              emptyLabel={props['aria-label'] ?? 'Notifications'}
              viewport={viewport}
              cameFrom={cameFrom}
              closeFront={closeFront}
            />
          </div>
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

/** Inside a `ToastProvider`: the toasts, and `add`, `update`, `close` and `promise`. */
export const useToastManager: <Data extends object = any>() => ToastManagerValue<Data> =
  Toast.useToastManager;
/** A manager to pass as `toastManager`, to add toasts from outside React. */
export const createToastManager: <Data extends object = any>() => ToastManager<Data> =
  Toast.createToastManager;
