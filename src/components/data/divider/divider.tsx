'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { Separator } from '@base-ui/react/separator';
import { useRender } from '@base-ui/react/use-render';
import { Children, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';

/** The Figma "Type" property. */
export type DividerVariant = 'full' | 'inset' | 'label' | 'vertical';

export interface DividerProps extends Omit<Separator.Props, 'className' | 'orientation'> {
  /** Merged last: a class here wins over the divider's own. */
  className?: string;
  /**
   * The Figma "Type" property. `label` without a label draws a full line.
   * @default 'label' with children, else 'full'
   */
  variant?: DividerVariant;
  /** The words between the two lines. Only the label variant shows them. */
  children?: ReactNode;
}

// Lines are background colours, which forced colours drop unless they are
// system colours. The horizontal one is a pseudo-element, so that the divider
// has no children and can be rendered as an <hr>.
const horizontal =
  'h-auto w-full shrink-0 border-0 before:block before:h-px before:bg-divider forced-colors:before:bg-[CanvasText]';
const vertical =
  'h-10 w-px shrink-0 self-center border-0 bg-divider forced-colors:bg-[CanvasText]';
const labelLine = 'h-px min-w-4 flex-1 bg-divider forced-colors:bg-[CanvasText]';

/**
 * Separates content without boxes. A `separator`, except with a label, where it
 * is plain text between two hidden lines.
 */
export function Divider({ variant, children, ...props }: DividerProps) {
  const hasLabel = Children.toArray(children).some((child) => child !== '');
  const wanted = variant ?? (hasLabel ? 'label' : 'full');
  const type = wanted === 'label' && !hasLabel ? 'full' : wanted;

  if (type === 'label') return <LabelDivider {...props}>{children}</LabelDivider>;

  const { className, ...rest } = props;
  return (
    <Separator
      {...rest}
      orientation={type === 'vertical' ? 'vertical' : 'horizontal'}
      className={cn(
        type === 'vertical' ? vertical : horizontal,
        type === 'inset' && 'px-4',
        className,
      )}
    />
  );
}

// A type alias: useRender does not take Separator.State, an interface.
type LabelState = { orientation: Separator.State['orientation'] };

// Not a separator: that role would hide the words from a screen reader.
function LabelDivider({
  className,
  children,
  style,
  render,
  ref,
  ...props
}: Omit<DividerProps, 'variant'>) {
  const state: LabelState = { orientation: 'horizontal' };
  return useRender({
    render,
    ref,
    state,
    props: mergeProps<'div'>(props, {
      className: cn('flex min-h-5 w-full items-center gap-3', className),
      style: typeof style === 'function' ? style(state) : style,
      children: (
        <>
          <span aria-hidden className={labelLine} />
          <span className="min-w-0 text-center text-label-xs wrap-anywhere text-text-muted">
            {children}
          </span>
          <span aria-hidden className={labelLine} />
        </>
      ),
    }),
  });
}
