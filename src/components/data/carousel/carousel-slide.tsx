'use client';

import {
  createContext,
  useCallback,
  useContext,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  type Ref,
  type RefCallback,
} from 'react';

import { cn } from '../../../lib/cn';
import type { TransitionStatus } from '../../../lib/presence';

/** One slide at a time, one with its neighbours in view, or one with thumbnails. */
export type CarouselVariant = 'single' | 'peek' | 'gallery';

export interface CarouselSlideState {
  type: CarouselVariant;
  /** How many slides it is from the one shown. */
  offset: number;
  current: boolean;
  label: string;
  roleDescription: string;
  status: TransitionStatus;
  ref: Ref<HTMLElement>;
}

export const CarouselSlideContext = createContext<CarouselSlideState | null>(null);

/** Besides these, takes every prop of a `<div>`. */
export interface CarouselSlideProps extends ComponentProps<'div'> {
  /** A short line on a pill over the bottom of the slide. */
  caption?: ReactNode;
  /** What stands for the slide among the thumbnails of a gallery, such as an image. */
  thumbnail?: ReactNode;
}

/**
 * One slide of a Carousel: put it straight inside one. It is 220px tall (200px
 * in `peek`) unless `className` says otherwise, and named "2 of 5" unless it is
 * given an `aria-label`.
 */
export function CarouselSlide({
  caption,
  thumbnail: _thumbnail,
  className,
  children,
  ref,
  style,
  ...props
}: CarouselSlideProps) {
  const slide = useContext(CarouselSlideContext);
  if (!slide) throw new Error('CarouselSlide must be inside <Carousel>.');
  const presence = slide.ref;
  const setRefs = useCallback<RefCallback<HTMLDivElement>>(
    (element) => {
      if (typeof presence === 'function') presence(element);
      else if (presence) presence.current = element;
      if (typeof ref === 'function') return ref(element);
      if (ref) ref.current = element;
    },
    [presence, ref],
  );

  return (
    <div
      role="group"
      aria-roledescription={slide.roleDescription}
      aria-label={slide.label}
      {...props}
      ref={setRefs}
      data-carousel-slide=""
      data-current={slide.current ? '' : undefined}
      data-starting-style={slide.status === 'starting' ? '' : undefined}
      data-ending-style={slide.status === 'ending' ? '' : undefined}
      style={{ '--slide-offset': slide.offset, ...style } as CSSProperties}
      className={cn(
        'relative min-w-0 overflow-clip rounded-xl bg-row text-text motion-carousel-slide',
        // Forced colours drop the fill that bounds it.
        'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-[CanvasText] forced-colors:outline-solid',
        slide.type === 'peek' ? 'min-h-50 w-4/5 justify-self-center' : 'min-h-55 w-full',
        className,
      )}
    >
      {children}
      {caption ? (
        <span
          className={cn(
            'absolute start-4 bottom-4 flex min-h-8 max-w-[calc(100%-2rem)] items-center rounded-control',
            'bg-surface-raised px-3.5 text-label-md font-semibold text-text',
            'forced-colors:outline-1 forced-colors:outline-[CanvasText] forced-colors:outline-solid',
          )}
        >
          {caption}
        </span>
      ) : null}
    </div>
  );
}
