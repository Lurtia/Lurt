'use client';

/**
 * The 6px dot before a label, in the colour of its text or in one of its own.
 * Forced colours draw both in the text colour.
 */
export function LabelDot({ color }: { color: string | undefined }) {
  return (
    <span
      data-slot="label-dot"
      className="block size-1.5 shrink-0 rounded-full bg-current motion-state forced-colors:bg-[CanvasText]!"
      style={{ backgroundColor: color }}
    />
  );
}
