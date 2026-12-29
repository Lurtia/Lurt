import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../lib/cn';

export type KeyboardKeySize = 'sm' | 'md';

export interface KeyboardKeyProps extends ComponentProps<'kbd'> {
  /** @default 'sm' */
  size?: KeyboardKeySize;
  /**
   * The Figma "Pressed" state, for showing that the key is held down. It is
   * only a look: screen readers are not told.
   * @default false
   */
  pressed?: boolean;
  /**
   * What screen readers say instead of the cap, for a key that shows a symbol
   * or an icon: `⌘` as "Command". Translate it like any other text.
   */
  accessibleLabel?: string;
}

function isText(node: ReactNode): boolean {
  // Among the parts of a label, what renders nothing does not make it less text.
  if (Array.isArray(node)) {
    return node.every((part) => part == null || typeof part === 'boolean' || isText(part));
  }
  return typeof node === 'string' || typeof node === 'number';
}

/**
 * One key cap. Set several side by side with `gap-1` for a shortcut, in a
 * wrapper with `dir="ltr"` so that `⌘K` does not read `K⌘` right to left.
 */
export function KeyboardKey({
  className,
  size = 'sm',
  pressed = false,
  accessibleLabel,
  children,
  ...props
}: KeyboardKeyProps) {
  // Its own direction: right to left, a `[` key would be drawn as `]`.
  const cap = isText(children) ? <bdi className="min-w-0">{children}</bdi> : children;

  return (
    <kbd
      {...props}
      data-pressed={pressed ? '' : undefined}
      className={cn(
        'relative inline-flex max-w-full shrink-0 items-center justify-center rounded-xs border border-divider py-0.5 text-center font-sans wrap-break-word motion-key',
        // Forced colours, with system colours of its own in both states: opting
        // out only while pressed would jump between these and the theme's.
        'forced-colors:forced-color-adjust-none',
        // A baseline of its own: in a sentence, a cap with only an icon, or
        // nothing, would otherwise sit higher or lower than the text ones.
        String.raw`before:invisible before:content-['\200B']`,
        size === 'sm' ? 'min-h-5 px-1.5 text-label-2xs' : 'min-h-7 px-[calc(--spacing(2)+1px)] text-label-sm',
        pressed
          ? // The fill and the shadow that tell it apart mean nothing there.
            'bg-key-pressed text-text forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]'
          : 'bg-key text-text-muted shadow-elevation-1 forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] forced-colors:shadow-none',
        className,
      )}
    >
      {accessibleLabel ? (
        // `aria-label` is not allowed on a kbd, so the name is text.
        <>
          <span aria-hidden="true" className="flex min-w-0 items-center">
            {cap}
          </span>
          <span className="sr-only select-none">{accessibleLabel}</span>
        </>
      ) : (
        cap
      )}
    </kbd>
  );
}
