'use client';

import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import {
  cloneElement,
  isValidElement,
  memo,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { ArrowShape, arrowStyles } from '../popup-arrow';
import type { OverlayPlacement } from '../types';
import { useLabelTransition } from './use-label-transition';

/** The Figma "Style" property. */
export type TooltipVariant = 'inverse' | 'accent';

const variants: Record<TooltipVariant, { popup: string; arrow: string }> = {
  inverse: { popup: 'bg-text text-surface', arrow: 'text-text' },
  accent: { popup: 'bg-accent text-on-accent', arrow: 'text-[var(--lurt-accent)]' },
};

/**
 * Groups tooltips: once one is open, its neighbours open without a delay.
 * `delay` and `closeDelay` apply to all of them; `timeout` (400 ms by default)
 * is how long after closing the next one still opens at once.
 */
export const TooltipProvider = BaseTooltip.Provider;

export interface TooltipProps extends Omit<BaseTooltip.Popup.Props, 'className' | 'children'> {
  /** Added to the bubble, as are `ref`, `style` and every other attribute. */
  className?: string;
  /**
   * The text of the bubble. A tooltip with no text (`null`, `false` or `''`)
   * does not open.
   */
  label: ReactNode;
  /**
   * The Figma "Style" property.
   * @default 'inverse'
   */
  variant?: TooltipVariant;
  /**
   * The side of the trigger. A side with no room gives way to another one.
   * @default 'top'
   */
  placement?: OverlayPlacement;
  /**
   * The element the tooltip describes. It must forward `ref` and props to the
   * DOM, and has its own accessible name: a tooltip does not name it. Nothing
   * opens on touch or on a disabled button, so never put anything only in the
   * label. Wrap other triggers, such as a `ModalTrigger`, with the tooltip
   * rather than the other way round.
   */
  children: ReactElement;
  /** Whether the tooltip is open, when you control it. */
  open?: boolean;
  /**
   * Whether it is open to begin with, when you do not.
   * @default false
   */
  defaultOpen?: boolean;
  /** Called when hover, focus, Escape or a press asks to open or close it. */
  onOpenChange?: BaseTooltip.Root.Props['onOpenChange'];
  /** Keeps the tooltip from opening; the trigger itself stays usable. */
  disabled?: boolean;
  /**
   * How long the pointer rests on the trigger before it opens, in ms. Keyboard
   * focus opens it at once.
   * @default 600
   */
  delay?: number;
  /**
   * How long it stays after the pointer has left, in ms.
   * @default 0
   */
  closeDelay?: number;
  /**
   * Distance from the trigger to the bubble; the arrow takes 6 of it.
   * @default 12
   */
  sideOffset?: number;
  /**
   * Where the popup is portalled to.
   * @default document.body
   */
  container?: BaseTooltip.Portal.Props['container'];
}

/** A closing bubble keeps the text it had: it does not change while it leaves. */
const Frozen = memo(
  ({ children }: { children: ReactNode; frozen: boolean }) => children,
  (_, next) => next.frozen,
);

export function Tooltip({
  className,
  label,
  variant = 'inverse',
  placement = 'top',
  children,
  open,
  defaultOpen = false,
  onOpenChange,
  disabled,
  delay,
  closeDelay,
  sideOffset = 12,
  container,
  id,
  ...props
}: TooltipProps) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const empty = label == null || typeof label === 'boolean' || label === '';
  // Nothing would report the close of a tooltip that lost its text.
  if (empty && ownOpen) setOwnOpen(false);
  const isOpen = !empty && (open ?? ownOpen);
  const generatedId = useId();
  const popupId = id ?? generatedId;
  const labelRef = useLabelTransition();

  const actionsRef = useRef<BaseTooltip.Root.Actions>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const openedByUser = useRef(false);

  // Base UI hears Escape on the trigger. A tooltip opened by the pointer has
  // focus elsewhere, where a dialog around it would close along with it.
  useEffect(() => {
    if (!isOpen) return;
    const document = triggerRef.current?.ownerDocument;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!openedByUser.current || event.key !== 'Escape' || event.isComposing) return;
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        document?.getElementById(popupId)?.contains(target)
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      actionsRef.current?.close();
    };
    document?.addEventListener('keydown', onKeyDown, true);
    return () => document?.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, popupId]);

  // The trigger's own description stays; the tooltip's is added while it is open.
  // What an element says about itself wins over the trigger, `undefined`
  // included, so a description it names at all is merged on the element.
  const describing =
    isValidElement<{ 'aria-describedby'?: string }>(children) &&
    'aria-describedby' in children.props
      ? children
      : undefined;
  const describedBy =
    [describing?.props['aria-describedby'], isOpen && !disabled ? popupId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <BaseTooltip.Root
      open={isOpen}
      disabled={disabled || empty}
      actionsRef={actionsRef}
      onOpenChange={(next, details) => {
        onOpenChange?.(next, details);
        if (details.isCanceled) return;
        if (!next || !isOpen) {
          openedByUser.current =
            next && (details.reason === 'trigger-hover' || details.reason === 'trigger-focus');
        }
        setOwnOpen(next);
      }}
    >
      <BaseTooltip.Trigger
        ref={triggerRef}
        // The element's own props win over the trigger's, so merge there.
        render={
          describing
            ? cloneElement(describing, { 'aria-describedby': describedBy })
            : children
        }
        delay={delay}
        closeDelay={closeDelay}
        aria-describedby={describedBy}
      />
      <BaseTooltip.Portal container={container}>
        <BaseTooltip.Positioner
          // Its trigger scrolled out of sight: what is left of it stays out of the way.
          className="z-modal data-anchor-hidden:pointer-events-none"
          side={placement}
          sideOffset={sideOffset}
          arrowPadding={12}
          collisionPadding={8}
        >
          <BaseTooltip.Popup
            role="tooltip"
            {...props}
            id={popupId}
            className={cn(
              'flex min-h-8.5 max-w-64 items-center rounded-[min(var(--lurt-radius-control,9999px),1.0625rem)] px-3.5 py-2 text-label-sm',
              'shadow-float-label motion-pop in-data-anchor-hidden:opacity-0',
              // Another `variant` on an open bubble cross-fades like the rest.
              '[transition-property:opacity,transform,background-color,color]',
              'motion-reduce:[transition-property:opacity,background-color,color]',
              // Forced colours drop the fill and the shadow.
              'forced-colors:border',
              variants[variant].popup,
              className,
            )}
          >
            <BaseTooltip.Arrow
              className={cn(
                arrowStyles.sm,
                'transition-colors duration-quick ease-enter',
                variants[variant].arrow,
              )}
            >
              <ArrowShape size="sm" />
            </BaseTooltip.Arrow>
            <span ref={labelRef} className="relative block min-w-0 overflow-clip">
              <span className="block wrap-anywhere">
                <Frozen frozen={!isOpen}>{label}</Frozen>
              </span>
            </span>
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
