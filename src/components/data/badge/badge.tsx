'use client';

import {
  Children,
  isValidElement,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { CrossFade } from '../internal/cross-fade';
import { LabelDot } from '../internal/label-dot';
import { badgeVariants } from './badge-variants';

export type BadgeVariant = 'soft' | 'solid' | 'outline';
export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends ComponentProps<'span'> {
  /** @default 'soft' */
  variant?: BadgeVariant;
  /** @default 'neutral' */
  tone?: BadgeTone;
  /** A dot in the text colour before the label. @default false */
  dot?: boolean;
  /**
   * A dot in this CSS colour, for a label whose colour the user picks:
   * `'#7c3aed'`. It shows the dot without `dot`. Forced colours draw it in the
   * text colour, so the label has to say what the colour means.
   */
  dotColor?: string;
  /**
   * The label. It cross-fades when what it reads changes: its text, and the
   * elements and icons in it. Plain text that does not fit ends in an ellipsis;
   * in a flex row that should squeeze the badge, add `min-w-0 shrink`.
   */
  children?: ReactNode;
}

/**
 * Tells one label of elements from another by their names and text. What a
 * component renders by itself is not seen, and changes without a fade.
 */
function signature(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(signature).join('');
  if (!isValidElement<{ children?: ReactNode }>(node)) return '';
  // A tag name, or the name of a component, such as an icon.
  const type = node.type as string | { displayName?: string; name?: string };
  const name = typeof type === 'string' ? type : (type.displayName ?? type.name ?? '');
  return `<${name}>${signature(node.props.children)}</>`;
}

export function Badge({
  className,
  variant = 'soft',
  tone = 'neutral',
  dot = false,
  dotColor,
  children,
  ...props
}: BadgeProps) {
  // Text put together from several parts is one label.
  const parts = Children.toArray(children);
  const isText = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  const label = isText ? parts.join('') : '';
  return (
    <span {...props} className={cn(badgeVariants({ variant, tone }), className)}>
      <Presence present={dot || Boolean(dotColor)}>
        <span
          aria-hidden
          // Under reduced motion it keeps its width while it fades.
          className="w-1.5 shrink-0 motion-collapse-x motion-reduce:data-ending-style:me-0 motion-reduce:data-ending-style:w-1.5"
          style={{ '--collapse-gap': 'calc(var(--lurt-spacing, 0.25rem) * 1.5)' } as CSSProperties}
        >
          <LabelDot color={dotColor} />
        </span>
      </Presence>
      {/* As high as a line even without a label, or the text would sink while it fades. */}
      <CrossFade inline clip={false} id={isText ? label : signature(children)} className="min-h-4">
        {/* One box, so that spaces between parts stay; an icon sits in the line. */}
        <span className="truncate [&>svg]:inline">{label || children}</span>
      </CrossFade>
    </span>
  );
}
