'use client';

import { Popover as BasePopover } from '@base-ui/react/popover';
import type { ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { ArrowShape, arrowStyles } from '../popup-arrow';
import type { OverlayPlacement } from '../types';

/** Holds the open state. */
export const Popover = BasePopover.Root;

/** Opens the popover. Pass the button as `render`. */
export const PopoverTrigger = BasePopover.Trigger;

/** Closes the popover. Pass the button as `render`. */
export const PopoverClose = BasePopover.Close;

export interface PopoverContentProps extends Omit<
  BasePopover.Popup.Props,
  'className' | 'title'
> {
  className?: string;
  title?: ReactNode;
  /** The Figma "Body" property. */
  description?: ReactNode;
  /** @default 'top' */
  placement?: OverlayPlacement;
  /** @default 'center' */
  align?: BasePopover.Positioner.Props['align'];
  /**
   * With the arrow, the compact 220px hint of the Figma component. Without it,
   * the roomier 280px panel for controls of the Figma examples.
   * @default true
   */
  arrow?: boolean;
  /** Distance from the trigger to the panel; the arrow takes 7 of it. */
  sideOffset?: number;
  alignOffset?: number;
  /** Where the popup is portalled to. */
  container?: BasePopover.Portal.Props['container'];
}

export function PopoverContent({
  className,
  title,
  description,
  placement = 'top',
  align = 'center',
  arrow = true,
  sideOffset = arrow ? 14 : 8,
  alignOffset,
  container,
  children,
  ...props
}: PopoverContentProps) {
  return (
    <BasePopover.Portal container={container}>
      <BasePopover.Positioner
        className="z-modal"
        side={placement}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        arrowPadding={24}
        collisionPadding={8}
      >
        <BasePopover.Popup
          {...props}
          className={cn(
            'flex max-w-(--available-width) flex-col bg-surface-raised text-text',
            'shadow-soft-5 outline-hidden motion-pop',
            arrow ? 'w-55 gap-1 rounded-xl p-4' : 'w-70 gap-3 rounded-[28px] p-5',
            className,
          )}
        >
          {arrow ? (
            <BasePopover.Arrow className={cn(arrowStyles.md, 'text-surface-raised')}>
              <ArrowShape size="md" />
            </BasePopover.Arrow>
          ) : null}
          {title ? (
            <BasePopover.Title
              // The text style first: it would drop a leading set before it.
              className={cn(
                arrow ? 'text-body-md-semibold' : 'text-body-lg-semibold',
                'leading-[normal]',
              )}
            >
              {title}
            </BasePopover.Title>
          ) : null}
          {description ? (
            <BasePopover.Description className="text-body-sm leading-[normal] text-text-muted">
              {description}
            </BasePopover.Description>
          ) : null}
          {children}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}
