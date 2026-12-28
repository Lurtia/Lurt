'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/** The layout size, in fractions of a pixel: a width rounded down cuts the text. */
function sizeOf(element: HTMLElement) {
  const { width, height } = getComputedStyle(element);
  return { width: parseFloat(width) || 0, height: parseFloat(height) || 0 };
}

export interface CrossFadeProps {
  /** Content with a new id replaces the old one with a cross-fade. */
  id: string;
  children: ReactNode;
  /** Sits in a line of text or in a flex row, as wide as its content. */
  inline?: boolean;
  /**
   * Clips at its own edge while it changes size. Turn it off where a parent with
   * padding clips instead, so the content runs up to the parent's edge.
   * @default true
   */
  clip?: boolean;
  /**
   * Eases the box from one size to the other. Turn it off where something around
   * it eases its own size.
   * @default true
   */
  resize?: boolean;
  className?: string;
}

const current = ':scope > :not([inert])';

/** One of the stacked contents. Says when it has left the page. */
function Layer({
  as: Box,
  onGone,
  ...props
}: ComponentProps<'div'> & { as: 'span' | 'div'; onGone: () => void }) {
  useEffect(() => onGone, []);
  return <Box {...(props as ComponentProps<'div'>)} />;
}

/** Fades new content in over the old and eases the box from one size to the other. */
export function CrossFade({
  id,
  children,
  inline = false,
  clip = true,
  resize: eases = true,
  className,
}: CrossFadeProps) {
  // Every content that has not finished fading out, the newest last. None
  // changes place: moving a node in the DOM cancels its transition.
  const [ids, setIds] = useState([id]);
  let shown = ids;
  if (!ids.includes(id)) {
    shown = [...ids, id];
    setIds(shown);
  }

  const box = useRef<HTMLElement>(null);
  const size = useRef({ width: 0, height: 0, rendered: false });
  // The width of the content on show, which it keeps while it fades out.
  const contentWidth = useRef(0);
  const measure = () => {
    const element = box.current!;
    const layer = element.querySelector<HTMLElement>(current);
    // No box at all under `display: none`; an empty box has one, of no size.
    size.current = { ...sizeOf(element), rendered: element.getClientRects().length > 0 };
    if (layer) contentWidth.current = sizeOf(layer).width;
  };
  const measuredId = useRef(id);
  const running = useRef<Animation[]>([]);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const { width, height, rendered } = size.current;
    if (measuredId.current !== id) {
      measuredId.current = id;
      const layer = element.querySelector<HTMLElement>(current);
      // Set if this content is coming back before it was gone.
      const held = layer?.style.width;
      if (inline) {
        // Out of the flow a cut text would spread to its full width.
        for (const leaving of element.querySelectorAll<HTMLElement>(':scope > [inert]')) {
          leaving.style.width ||= `${contentWidth.current}px`;
        }
        if (layer) layer.style.width = '';
      }
      // Nothing to ease from where it was not rendered, as in a hidden panel.
      if (eases && rendered && typeof element.animate === 'function' && !prefersReducedMotion()) {
        // Measure the new size, not one still on its way from the last change.
        for (const animation of running.current) animation.cancel();
        const next = sizeOf(element);
        // Read before the box starts to move. One pixel of slack: the two widths
        // are rounded differently.
        const text = layer?.firstElementChild;
        const cut = text ? text.scrollWidth > text.clientWidth + 1 : false;
        const overflow = clip ? { overflow: 'clip' } : {};
        const timing = motionTiming(element, 'base', 'standard');
        const sizes = (end: { width: number; height: number }) => [
          { width: `${width}px`, height: `${height}px`, ...overflow },
          { width: `${end.width}px`, height: `${end.height}px`, ...overflow },
        ];
        const resize = element.animate(sizes(next), timing);
        running.current = [resize];
        // The content can change height while the box is on its way to it, as
        // rows collapse: aim where it is going now, or it snaps there at the end.
        if (!inline && layer) {
          const follow = new ResizeObserver(() => {
            const effect = resize.effect as KeyframeEffect | null;
            effect?.setKeyframes?.(sizes({ ...next, height: sizeOf(layer).height }));
          });
          follow.observe(layer);
          const stop = () => follow.disconnect();
          resize.finished?.then(stop, stop);
        }
        // New content that fits is laid out at its final width from the start,
        // so it does not truncate or move while the box is still growing to it.
        // Text that will be cut anyway follows the edge: its final width can
        // still change, for instance while a dot slides in beside it. Content
        // coming back starts from the width it left with.
        if (inline && layer && (held || !cut)) {
          const final = { minWidth: `${next.width}px` };
          const first = held ? { minWidth: held } : final;
          running.current.push(layer.animate([first, final], timing));
        }
      }
    }
    measure();
  });

  // The content can change size without this component rendering.
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const forget = (gone: string) => {
    if (gone !== measuredId.current) setIds((all) => all.filter((other) => other !== gone));
  };

  const Box = inline ? 'span' : 'div';
  return (
    <Box
      ref={box as React.Ref<HTMLDivElement>}
      className={cn('relative', inline && 'inline-flex min-w-0', className)}
    >
      {shown.map((layer) => (
        <Presence key={layer} present={layer === id} appear={shown.length > 1}>
          <Layer
            as={Box}
            onGone={() => forget(layer)}
            className={cn(
              'motion-fade data-ending-style:absolute data-ending-style:top-0',
              inline ? 'inline-flex min-w-0 whitespace-nowrap' : 'data-ending-style:inset-x-0',
            )}
          >
            {children}
          </Layer>
        </Presence>
      ))}
    </Box>
  );
}
