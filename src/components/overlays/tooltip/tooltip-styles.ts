// The bubble of a tooltip (21-tooltip), shared with the reason of an unavailable
// control, which is not opened the way a tooltip is.

/** The classes of the bubble, apart from those of its colours. */
export const tooltipBubble = [
  'flex min-h-8.5 max-w-64 items-center rounded-[min(var(--lurt-radius-control,9999px),1.0625rem)] px-3.5 py-2 text-label-sm',
  'shadow-float-label motion-pop in-data-anchor-hidden:opacity-0',
  // Another `variant` on an open bubble cross-fades like the rest.
  '[transition-property:opacity,transform,background-color,color]',
  'motion-reduce:[transition-property:opacity,background-color,color]',
  // Forced colours drop the fill and the shadow.
  'forced-colors:border',
];
