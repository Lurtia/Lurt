// The arrow of a tooltip and a popover (21-tooltip, 37-popover). Base UI places
// the element and sets data-side; the shape points down and is turned from there.

/** Goes on `Tooltip.Arrow` / `Popover.Arrow`, next to a `text-*` colour. */
export const arrowStyles = {
  /** 14 × 7, one pixel under the bubble. */
  sm: [
    'flex items-center justify-center *:shrink-0',
    'data-[side=top]:-bottom-1.5 data-[side=top]:h-[7px] data-[side=top]:w-3.5',
    'data-[side=bottom]:-top-1.5 data-[side=bottom]:h-[7px] data-[side=bottom]:w-3.5',
    'data-[side=left]:-right-1.5 data-[side=left]:h-3.5 data-[side=left]:w-[7px]',
    'data-[side=right]:-left-1.5 data-[side=right]:h-3.5 data-[side=right]:w-[7px]',
    'data-[side=bottom]:*:rotate-180 data-[side=left]:*:-rotate-90 data-[side=right]:*:rotate-90',
  ],
  /** 20 × 8, one pixel under the panel. */
  md: [
    'flex items-center justify-center *:shrink-0',
    'data-[side=top]:-bottom-[calc(--spacing(2)-1px)] data-[side=top]:h-2 data-[side=top]:w-5',
    'data-[side=bottom]:-top-[calc(--spacing(2)-1px)] data-[side=bottom]:h-2 data-[side=bottom]:w-5',
    'data-[side=left]:-right-[calc(--spacing(2)-1px)] data-[side=left]:h-5 data-[side=left]:w-2',
    'data-[side=right]:-left-[calc(--spacing(2)-1px)] data-[side=right]:h-5 data-[side=right]:w-2',
    'data-[side=bottom]:*:rotate-180 data-[side=left]:*:-rotate-90 data-[side=right]:*:rotate-90',
  ],
};

const shapes = {
  sm: { width: 14, height: 7, path: 'M0 0h14L8 5.9a1.4 1.4 0 0 1-2 0Z' },
  md: { width: 20, height: 8, path: 'M0 0h20l-8.6 7.4a2.1 2.1 0 0 1-2.8 0Z' },
};

export function ArrowShape({ size }: { size: keyof typeof shapes }) {
  const { width, height, path } = shapes[size];
  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="currentColor"
    >
      <path d={path} />
    </svg>
  );
}
