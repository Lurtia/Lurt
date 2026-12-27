'use client';

import { Drawer as BaseDrawer } from '@base-ui/react/drawer';
import { X } from 'lucide-react';
import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { IconButton } from '../../forms/button';
import type { OverlayPlacement } from '../types';
import { useScrollTabStop } from './use-scroll-tab-stop';

export type DrawerSide = OverlayPlacement;
export type DrawerVariant = 'edge' | 'floating';

const DrawerContext = createContext<{ side: DrawerSide; variant: DrawerVariant }>({
  side: 'right',
  variant: 'edge',
});

const swipeDirections = { right: 'right', left: 'left', bottom: 'down', top: 'up' } as const;

const sides: Record<
  DrawerSide,
  { viewport: string; popup: string; edge: string; closed: string }
> = {
  right: {
    viewport: 'justify-end',
    popup: 'w-70 motion-drawer-right',
    edge: 'rounded-l-2xl',
    closed: 'translateX(calc(100% + 12px))',
  },
  left: {
    viewport: 'justify-start',
    popup: 'w-70 motion-drawer-left',
    edge: 'rounded-r-2xl',
    closed: 'translateX(calc(-100% - 12px))',
  },
  bottom: {
    viewport: 'flex-col justify-end',
    popup: 'max-h-[calc(100%-3rem)] w-full motion-drawer-bottom',
    edge: 'rounded-t-2xl',
    closed: 'translateY(calc(100% + 12px))',
  },
  top: {
    viewport: 'flex-col justify-start',
    popup: 'max-h-[calc(100%-3rem)] w-full motion-drawer-top',
    edge: 'rounded-b-2xl',
    closed: 'translateY(calc(-100% - 12px))',
  },
};

export interface DrawerProps extends Omit<BaseDrawer.Root.Props, 'swipeDirection'> {
  /**
   * The edge it slides in from, and can be swiped back to.
   * @default 'right'
   */
  side?: DrawerSide;
  /**
   * The Figma "Style" property: flush with the edge, or 12px away from it.
   * @default 'edge'
   */
  variant?: DrawerVariant;
}

export function Drawer({ side = 'right', variant = 'edge', ...props }: DrawerProps) {
  return (
    <DrawerContext value={{ side, variant }}>
      <BaseDrawer.Root {...props} swipeDirection={swipeDirections[side]} />
    </DrawerContext>
  );
}

/** Opens the drawer. Pass the button as `render`. */
export const DrawerTrigger = BaseDrawer.Trigger;

/** Closes the drawer. Pass the button as `render`. */
export const DrawerClose = BaseDrawer.Close;

export interface DrawerContentProps extends Omit<
  BaseDrawer.Popup.Props,
  'className' | 'title' | 'style'
> {
  className?: string;
  style?: CSSProperties;
  title: ReactNode;
  description?: ReactNode;
  /** The buttons, aligned to the end. */
  footer?: ReactNode;
  /** Name of the close button in the corner. @default 'Close' */
  closeLabel?: string;
  /** Where the drawer is portalled to. */
  container?: BaseDrawer.Portal.Props['container'];
}

export function DrawerContent({
  className,
  style,
  title,
  description,
  footer,
  closeLabel = 'Close',
  container,
  children,
  ...props
}: DrawerContentProps) {
  const { side, variant } = useContext(DrawerContext);
  const floating = variant === 'floating';
  const sheet = side === 'bottom' || side === 'top';
  const scrollTabStop = useScrollTabStop();
  const handle = sheet ? (
    <div aria-hidden className="flex shrink-0 cursor-grab justify-center">
      <span className="h-1 w-10 rounded-full bg-neutral-soft" />
    </div>
  ) : null;

  return (
    <BaseDrawer.Portal container={container}>
      <BaseDrawer.Backdrop className="fixed inset-0 z-modal bg-overlay motion-backdrop" />
      <BaseDrawer.Viewport
        className={cn('fixed inset-0 z-modal flex', sides[side].viewport, floating && 'p-3')}
      >
        <BaseDrawer.Popup
          {...props}
          // A floating drawer has 12px more to travel before it is off screen.
          style={
            {
              ...(floating && { '--lurt-drawer-closed': sides[side].closed }),
              ...style,
            } as CSSProperties
          }
          className={cn(
            // It scrolls as a whole only if title and footer alone do not fit.
            'flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain',
            'bg-surface-raised p-5 text-text shadow-soft-6 outline-hidden wrap-break-word',
            floating ? 'rounded-2xl' : sides[side].edge,
            sides[side].popup,
            // On a narrow screen a strip of the page stays in sight.
            !sheet && (floating ? 'max-w-[calc(100%-1.5rem)]' : 'max-w-[calc(100%-2.5rem)]'),
            className,
          )}
        >
          {side === 'bottom' ? handle : null}
          <div className="flex shrink-0 items-center gap-2">
            <BaseDrawer.Title className="min-w-0 flex-1 text-heading-h4 leading-[normal]">
              {title}
            </BaseDrawer.Title>
            <BaseDrawer.Close
              render={
                <IconButton variant="ghost" aria-label={closeLabel}>
                  <X />
                </IconButton>
              }
            />
          </div>
          {/* The negative margin keeps focus rings from being clipped. */}
          <BaseDrawer.Content
            ref={scrollTabStop}
            className={cn(
              '-m-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto rounded-sm p-1',
              // No outline-hidden at rest: forced colours would draw a box around it.
              'focus-visible:shadow-focus-accent focus-visible:outline-hidden',
              'forced-colors:focus-visible:outline-4 forced-colors:focus-visible:outline-solid',
              'forced-colors:focus-visible:outline-[Highlight]',
            )}
          >
            {description ? (
              // With the gap, 12px above the content.
              <BaseDrawer.Description className="shrink-0 text-body-md leading-[normal] text-text-muted not-last:mb-2">
                {description}
              </BaseDrawer.Description>
            ) : null}
            {children}
          </BaseDrawer.Content>
          {footer ? <div className="flex shrink-0 flex-wrap justify-end gap-2">{footer}</div> : null}
          {side === 'top' ? handle : null}
        </BaseDrawer.Popup>
      </BaseDrawer.Viewport>
    </BaseDrawer.Portal>
  );
}
