'use client';

import { Popover as BasePopover } from '@base-ui/react/popover';
import { useCallback, useState, type ReactNode } from 'react';

import { BeforeUpdate } from '../../../lib/before-update';
import { cn } from '../../../lib/cn';
import { ArrowShape, arrowStyles } from '../popup-arrow';
import { usePositionMethod } from '../position-method';
import { sheetBackdrop, useKeyboardInset, useSheetOnPhones } from '../sheet/sheet-on-phones';
import type { OverlayPlacement } from '../types';
import { createFade } from './popover-fade';
import { fitPopup } from './popover-layout';

/** The props of Base UI's `Popover.Root`. */
export type PopoverProps<Payload = unknown> = BasePopover.Root.Props<Payload>;

/**
 * Holds the open state: `open` / `defaultOpen` / `onOpenChange`. It is not modal
 * unless `modal` is set.
 */
export const Popover = BasePopover.Root;

/** The props of Base UI's `Popover.Trigger`. */
export type PopoverTriggerProps<Payload = unknown> = BasePopover.Trigger.Props<Payload>;

/** Opens and closes the popover. Pass the button as `render`. */
export const PopoverTrigger = BasePopover.Trigger;

/** The props of Base UI's `Popover.Close`. */
export type PopoverCloseProps = BasePopover.Close.Props;

/** Closes the popover. Pass the button as `render`. */
export const PopoverClose = BasePopover.Close;

export interface PopoverContentProps extends Omit<
  BasePopover.Popup.Props,
  'className' | 'title'
> {
  /**
   * Merged last onto the panel. What is in it stacks in a column, with the
   * panel's `gap` and `align-items`: for another layout, such as a row or a grid,
   * put an element of your own inside.
   */
  className?: string;
  /**
   * The heading of the panel, which also names it. A change of it cross-fades,
   * as does one of `description`, and what another trigger brings. Without one, pass
   * `aria-label`; failing that, the panel is named after its trigger.
   */
  title?: ReactNode;
  /** The Figma "Body" property. It describes the panel to a screen reader. */
  description?: ReactNode;
  /**
   * The side of the trigger the panel opens on, the other one if it does not fit
   * there. While it is open, content that changes does not move it to another
   * side. `left` and `right` are the sides of the screen in right-to-left too.
   * @default 'top'
   */
  placement?: OverlayPlacement;
  /** `start` and `end` follow the writing direction. @default 'center' */
  align?: BasePopover.Positioner.Props['align'];
  /**
   * With the arrow, the compact 220px hint of the Figma component. Without it,
   * the roomier 280px panel for controls of the Figma examples.
   * @default true
   */
  arrow?: boolean;
  /**
   * Distance from the trigger to the panel; the arrow takes 7 of it.
   * @default 14, or 8 without the arrow
   */
  sideOffset?: number;
  /** Moves the panel along the side of the trigger. @default 0 */
  alignOffset?: number;
  /**
   * What the panel stands by, where that is not the trigger: such as the whole
   * field around a button that opens it.
   * @default the trigger
   */
  anchor?: BasePopover.Positioner.Props['anchor'];
  /** Where the popup is portalled to. @default document.body */
  container?: BasePopover.Portal.Props['container'];
  /**
   * On a screen narrower than 40rem, a sheet from the bottom edge over a dimmed
   * page, instead of a panel by the trigger.
   * @default false, or what a `SheetOnPhonesProvider` around it says
   */
  sheetOnPhones?: boolean;
}

/** Whether there is anything to draw: `0` is content, `''` and `false` are not. */
const has = (node: ReactNode) => node != null && typeof node !== 'boolean' && node !== '';

/**
 * The floating panel. It takes focus when it opens and gives it back to the
 * trigger when it closes. What does not fit the screen scrolls inside it.
 */
export function PopoverContent({
  className,
  title,
  description,
  placement = 'top',
  align = 'center',
  arrow = true,
  sideOffset = arrow ? 14 : 8,
  alignOffset,
  anchor,
  container,
  sheetOnPhones,
  children,
  ...props
}: PopoverContentProps) {
  const sheet = useSheetOnPhones(sheetOnPhones);
  const { positionMethod, positionerRef } = usePositionMethod(useKeyboardInset(sheet));
  // The side the panel holds on to once its content has changed.
  const [held, setHeld] = useState<OverlayPlacement>();
  const [asked, setAsked] = useState(placement);
  if (asked !== placement) {
    setAsked(placement);
    setHeld(undefined);
  }
  const [fade] = useState(createFade);
  const fit = useCallback(
    (content: HTMLDivElement | null) => fitPopup(content, setHeld, fade),
    [fade],
  );

  return (
    <BasePopover.Portal container={container}>
      {sheet ? <BasePopover.Backdrop className={sheetBackdrop} /> : null}
      <BasePopover.Positioner
        ref={positionerRef}
        // Its trigger scrolled out of sight: what is left of it stays out of the way.
        className={cn(
          'z-modal motion-popover-move data-anchor-hidden:pointer-events-none',
          sheet && 'sheet-positioner',
        )}
        positionMethod={positionMethod}
        side={held ?? placement}
        anchor={anchor}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        arrowPadding={24}
        collisionPadding={8}
      >
        <BasePopover.Popup
          {...props}
          className={cn(
            'flex max-h-(--available-height) max-w-(--available-width) flex-col',
            'bg-surface-raised text-text wrap-anywhere shadow-soft-5 outline-hidden motion-pop',
            'in-data-anchor-hidden:opacity-0',
            arrow ? 'w-55 gap-1 rounded-xl p-4' : 'w-70 gap-3 rounded-xl p-5',
            sheet && 'sheet-popup',
            className,
          )}
        >
          {arrow ? (
            <BasePopover.Arrow
              className={cn(arrowStyles.md, 'text-surface-raised', sheet && 'max-sm:hidden')}
            >
              <ArrowShape size="md" />
            </BasePopover.Arrow>
          ) : null}
          <BeforeUpdate take={fade.take} />
          {/* The arrow hangs outside the panel, so this scrolls, not the panel. */}
          <div
            className={cn(
              'relative isolate -m-1 flex min-h-0 flex-col self-stretch rounded-md motion-popover-resize',
              'data-clipped:overflow-clip data-scrollable:overflow-y-auto',
              'focus-visible:shadow-focus-accent focus-visible:outline-hidden',
              '[align-items:inherit] [gap:inherit]',
            )}
          >
            <div
              ref={fit}
              className="flex flex-col self-stretch p-1 [align-items:inherit] [gap:inherit]"
            >
              {has(title) ? (
                <BasePopover.Title
                  data-part
                  // The text style first: it would drop a leading set before it.
                  className={cn(
                    arrow ? 'text-body-md-semibold' : 'text-body-lg-semibold',
                    'leading-[normal]',
                  )}
                >
                  {title}
                </BasePopover.Title>
              ) : null}
              {has(description) ? (
                <BasePopover.Description
                  data-part
                  className="text-body-sm leading-[normal] text-text-muted">
                  {description}
                </BasePopover.Description>
              ) : null}
              {children}
            </div>
          </div>
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}
