'use client';

import {
  cloneElement,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type Ref,
  type RefCallback,
} from 'react';

export type TransitionStatus = 'starting' | 'ending' | undefined;

/**
 * Keeps an element mounted while it transitions out, for anything Base UI does
 * not render itself. Attach `ref`, and set `data-starting-style` /
 * `data-ending-style` from `status`.
 */
export function usePresence(present: boolean, { appear = false } = {}) {
  // Whether the exit has run to its end, which counts only while not `present`.
  // React can finish a transition that brings the element back before it takes
  // that update, which must then remove nothing.
  const [gone, setGone] = useState(!present);
  const [status, setStatus] = useState<TransitionStatus>(present && appear ? 'starting' : undefined);
  const [previous, setPrevious] = useState(present);
  const ref = useRef<HTMLElement | null>(null);

  if (present !== previous) {
    setPrevious(present);
    // Coming back mid-exit reverses from where it is.
    if (present) setStatus(gone ? 'starting' : undefined);
    else setStatus('ending');
    setGone(false);
  }
  const mounted = present || !gone;

  useLayoutEffect(() => {
    const element = ref.current;
    if (status === 'starting') {
      // Make the browser compute the starting style, or there is nothing to
      // transition from.
      element?.getBoundingClientRect();
      const frame = requestAnimationFrame(() => setStatus(undefined));
      return () => cancelAnimationFrame(frame);
    }
    if (status !== 'ending') return;

    let cancelled = false;
    const unmount = () => {
      if (cancelled) return;
      setGone(true);
      setStatus(undefined);
    };
    const running = (element?.getAnimations?.() ?? []).filter(
      (animation) => animation.effect?.getComputedTiming().endTime !== Infinity,
    );
    if (running.length === 0) unmount();
    else void Promise.allSettled(running.map((animation) => animation.finished)).then(unmount);

    return () => {
      cancelled = true;
    };
  }, [status]);

  return { mounted, status, ref };
}

type ChildProps = {
  ref?: Ref<HTMLElement>;
  inert?: boolean;
  'data-starting-style'?: string;
  'data-ending-style'?: string;
};

export interface PresenceProps {
  present: boolean;
  /** Also animate when already present on first render. */
  appear?: boolean;
  /** One element that forwards `ref` and props to the DOM. */
  children: ReactElement;
}

/**
 * Animates its child in and out. Give the child a motion-* utility:
 *
 *     <Presence present={open}><div className="motion-from-bottom">…</div></Presence>
 */
export function Presence({ present, appear, children }: PresenceProps) {
  const { mounted, status, ref } = usePresence(present, { appear });

  // While leaving, show what was there last: the parent has often already
  // cleared the value the child renders.
  const lastChild = useRef(children);
  useLayoutEffect(() => {
    if (present) lastChild.current = children;
  });
  const child = (present ? children : lastChild.current) as ReactElement<ChildProps>;

  const childRef = child.props.ref;
  const setRefs = useCallback<RefCallback<HTMLElement>>(
    (element) => {
      ref.current = element;
      if (typeof childRef === 'function') {
        // A ref that returns a cleanup expects it to run, not to get `null`.
        const cleanup = childRef(element);
        if (typeof cleanup === 'function') {
          return () => {
            ref.current = null;
            cleanup();
          };
        }
      } else if (childRef) childRef.current = element;
    },
    [ref, childRef],
  );

  if (!mounted) return null;

  return cloneElement(child, {
    ref: setRefs,
    inert: status === 'ending' || child.props.inert,
    'data-starting-style': status === 'starting' ? '' : undefined,
    'data-ending-style': status === 'ending' ? '' : undefined,
  });
}
