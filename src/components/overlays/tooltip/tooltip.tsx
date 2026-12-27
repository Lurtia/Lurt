'use client';

import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import {
  cloneElement,
  isValidElement,
  useId,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { ArrowShape, arrowStyles } from '../popup-arrow';
import type { OverlayPlacement } from '../types';

export type TooltipVariant = 'inverse' | 'accent';

const variants: Record<TooltipVariant, { popup: string; arrow: string }> = {
  inverse: { popup: 'bg-text text-surface', arrow: 'text-text' },
  accent: { popup: 'bg-accent text-on-accent', arrow: 'text-accent' },
};

/** Groups tooltips: once one is open, its neighbours open without a delay. */
export const TooltipProvider = BaseTooltip.Provider;

export interface TooltipProps extends Omit<BaseTooltip.Popup.Props, 'className' | 'children'> {
  className?: string;
  /** The text of the bubble. */
  label: ReactNode;
  /**
   * The Figma "Style" property.
   * @default 'inverse'
   */
  variant?: TooltipVariant;
  /** @default 'top' */
  placement?: OverlayPlacement;
  /**
   * The element the tooltip describes. It must forward `ref` and props to the
   * DOM, and has its own accessible name: a tooltip does not name it.
   */
  children: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: BaseTooltip.Root.Props['onOpenChange'];
  /** Keeps the tooltip from opening; the trigger itself stays usable. */
  disabled?: boolean;
  /** How long the pointer rests on the trigger before it opens, in ms. */
  delay?: number;
  closeDelay?: number;
  /** Distance from the trigger to the bubble; the arrow takes 6 of it. */
  sideOffset?: number;
  /** Where the popup is portalled to. */
  container?: BaseTooltip.Portal.Props['container'];
}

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
  const isOpen = open ?? ownOpen;
  const generatedId = useId();
  const popupId = id ?? generatedId;

  // The trigger's own description stays; the tooltip's is added while it is open.
  const described =
    isValidElement<{ 'aria-describedby'?: string }>(children) && children.props['aria-describedby']
      ? children
      : undefined;
  const describedBy =
    [described?.props['aria-describedby'], isOpen ? popupId : undefined].filter(Boolean).join(' ') ||
    undefined;

  return (
    <BaseTooltip.Root
      open={isOpen}
      disabled={disabled}
      onOpenChange={(next, details) => {
        onOpenChange?.(next, details);
        if (!details.isCanceled) setOwnOpen(next);
      }}
    >
      <BaseTooltip.Trigger
        // The element's own props win over the trigger's, so merge there.
        render={
          described ? cloneElement(described, { 'aria-describedby': describedBy }) : children
        }
        delay={delay}
        closeDelay={closeDelay}
        aria-describedby={describedBy}
      />
      <BaseTooltip.Portal container={container}>
        <BaseTooltip.Positioner
          className="z-modal"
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
              'flex min-h-8.5 max-w-64 items-center rounded-[17px] px-3.5 py-2 text-label-sm',
              'shadow-float-label motion-pop',
              variants[variant].popup,
              className,
            )}
          >
            <BaseTooltip.Arrow className={cn(arrowStyles.sm, variants[variant].arrow)}>
              <ArrowShape size="sm" />
            </BaseTooltip.Arrow>
            {label}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
