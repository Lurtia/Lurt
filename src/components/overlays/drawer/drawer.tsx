'use client';

import { Drawer as BaseDrawer } from '@base-ui/react/drawer';
import { X } from 'lucide-react';
import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { Crossfade } from '../../feedback/shared/crossfade';
import { IconButton } from '../../forms/button';
import { EaseHeight } from '../modal/ease-height';
import { FocusRescue } from '../modal/focus-rescue';
import type { OverlayPlacement } from '../types';
import { useFocusKeeper } from './use-focus-keeper';
import { useScrollTabStop } from './use-scroll-tab-stop';
import { useSheetHeight } from './use-sheet-height';

/** The Figma "Side" property: the edge, physical, so it does not flip in RTL. */
export type DrawerSide = OverlayPlacement;
/** The Figma "Style" property. */
export type DrawerVariant = 'edge' | 'floating';

const DrawerContext = createContext<{
  side: DrawerSide;
  variant: DrawerVariant;
  /** The button it was last opened with. */
  opener: RefObject<Element | null>;
}>({ side: 'right', variant: 'edge', opener: { current: null } });

/** Changes when plain text does, so the old line can fade out under the new one. */
const textKey = (node: ReactNode) =>
  typeof node === 'string' || typeof node === 'number' ? `text:${node}` : 'node';

const swipeDirections = { right: 'right', left: 'left', bottom: 'down', top: 'up' } as const;

const sides: Record<
  DrawerSide,
  { viewport: string; popup: string; edge: string; closed: string }
> = {
  right: {
    viewport: 'justify-end',
    popup: 'w-70 motion-drawer-right',
    edge: 'rounded-l-xl',
    closed: 'translateX(calc(100% + 12px))',
  },
  left: {
    viewport: 'justify-start',
    popup: 'w-70 motion-drawer-left',
    edge: 'rounded-r-xl',
    closed: 'translateX(calc(-100% - 12px))',
  },
  bottom: {
    viewport: 'flex-col justify-end',
    popup: 'max-h-[calc(100%-3rem)] w-full motion-drawer-bottom',
    edge: 'rounded-t-xl',
    closed: 'translateY(calc(100% + 12px))',
  },
  top: {
    viewport: 'flex-col justify-start',
    popup: 'max-h-[calc(100%-3rem)] w-full motion-drawer-top',
    edge: 'rounded-b-xl',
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

/**
 * A panel that slides in from an edge, over the page. Takes the props of Base
 * UI's `Drawer.Root`, such as `open`, `defaultOpen` and `onOpenChange`.
 */
export function Drawer({ side = 'right', variant = 'edge', onOpenChange, ...props }: DrawerProps) {
  const opener = useRef<Element | null>(null);
  const change: DrawerProps['onOpenChange'] = (open, details) => {
    // The second click of a double-click on the trigger lands outside the drawer
    // the first one opened.
    if (!open && details.reason === 'outside-press' && (details.event as MouseEvent).detail > 1) {
      details.cancel();
      return;
    }
    if (open) opener.current = details.trigger ?? null;
    onOpenChange?.(open, details);
  };

  return (
    <DrawerContext value={{ side, variant, opener }}>
      <BaseDrawer.Root {...props} onOpenChange={change} swipeDirection={swipeDirections[side]} />
    </DrawerContext>
  );
}

/** The props of Base UI's `Drawer.Trigger`. */
export type DrawerTriggerProps<Payload = unknown> = BaseDrawer.Trigger.Props<Payload>;

/** Opens the drawer. Pass the button as `render`. */
export const DrawerTrigger = BaseDrawer.Trigger;

/** The props of Base UI's `Drawer.Close`. */
export type DrawerCloseProps = BaseDrawer.Close.Props;

/** Closes the drawer. Pass the button as `render`. */
export const DrawerClose = BaseDrawer.Close;

/** Besides these, takes every prop of Base UI's `Drawer.Popup`, `ref` included. */
export interface DrawerContentProps extends Omit<
  BaseDrawer.Popup.Props,
  'className' | 'title' | 'style'
> {
  /** Merged with the drawer's classes; a conflicting class wins over the built-in one. */
  className?: string;
  /** Styles of the panel. */
  style?: CSSProperties;
  /** The heading, and the accessible name of the drawer. */
  title: ReactNode;
  /** The text under the title, and the accessible description of the drawer. */
  description?: ReactNode;
  /** The buttons, aligned to the end. */
  actions?: ReactNode;
  /** Name of the close button in the corner. @default 'Close' */
  closeLabel?: string;
  /**
   * The close button in the corner. Without it, give the drawer another way out
   * that a screen reader can reach, such as a button among the actions. @default true
   */
  closeButton?: boolean;
  /** The grip of a top or bottom sheet, which swipes either way. @default true */
  handle?: boolean;
  /** Where the drawer is portalled to. @default document.body */
  container?: BaseDrawer.Portal.Props['container'];
}

/** The panel, its backdrop included. What does not fit scrolls between title and actions. */
export function DrawerContent({
  className,
  style,
  title,
  description,
  actions,
  closeLabel = 'Close',
  closeButton = true,
  handle: grip = true,
  container,
  children,
  onClickCapture,
  onKeyDownCapture,
  onSubmitCapture,
  ...props
}: DrawerContentProps) {
  const { side, variant, opener } = useContext(DrawerContext);
  const floating = variant === 'floating';
  const sheet = side === 'bottom' || side === 'top';
  const scrollTabStop = useScrollTabStop();
  const sheetHeight = useSheetHeight();
  const focusKeeper = useFocusKeeper();
  const closeRef = useRef<HTMLButtonElement>(null);
  const descriptionRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const hasDescription = Boolean(description);
  const hasActions = Boolean(actions);
  const hasChildren = Boolean(children);
  // True from a press made while the drawer is open until what it sets off has
  // happened: the button that submits a form may close the drawer first.
  const pressed = useRef(false);
  const press = () => {
    pressed.current = true;
    // Not a microtask, which would run before the browser submits.
    setTimeout(() => {
      pressed.current = false;
    });
  };
  // A sheet eases its own height: a part easing too would leave it measuring a
  // height that is only on the way.
  const Ease = sheet ? Fragment : EaseHeight;

  // A part on its way out is inert, which would drop its focus on <body>.
  useLayoutEffect(() => {
    const parts = [
      [hasDescription, descriptionRef],
      [hasActions, actionsRef],
    ] as const;
    for (const [present, part] of parts) {
      if (!present && part.current?.contains(document.activeElement)) closeRef.current?.focus();
    }
  }, [hasDescription, hasActions]);
  // On the header: it is always there, and the popup is its parent.
  const popupChild = useCallback(
    (node: HTMLDivElement | null) => {
      const stopKeeping = focusKeeper(node);
      const stopEasing = sheet ? sheetHeight(node) : undefined;
      return () => {
        stopKeeping?.();
        stopEasing?.();
      };
    },
    [sheet, focusKeeper, sheetHeight],
  );
  const handle = sheet && grip ? (
    <div aria-hidden className="flex shrink-0 cursor-grab justify-center">
      <span className="h-1 w-10 rounded-full bg-neutral-soft forced-colors:bg-[CanvasText]" />
    </div>
  ) : null;

  return (
    <BaseDrawer.Portal container={container}>
      {/* The `starting:` classes animate a drawer that is open from its first render. */}
      <BaseDrawer.Backdrop className="fixed inset-0 z-modal bg-overlay motion-backdrop starting:opacity-0" />
      <BaseDrawer.Viewport
        className={cn('fixed inset-0 z-modal flex', sides[side].viewport, floating && 'p-3')}
      >
        <BaseDrawer.Popup
          {...props}
          // A drawer on its way out still has focus: a second Enter or click must
          // not run its action again.
          onClickCapture={(event) => {
            if (event.currentTarget.hasAttribute('data-closed')) {
              event.preventDefault();
              event.stopPropagation();
            } else {
              press();
              onClickCapture?.(event);
            }
          }}
          onKeyDownCapture={(event) => {
            if (!event.currentTarget.hasAttribute('data-closed')) press();
            onKeyDownCapture?.(event);
          }}
          onSubmitCapture={(event) => {
            if (event.currentTarget.hasAttribute('data-closed') && !pressed.current) {
              event.preventDefault();
              event.stopPropagation();
            } else onSubmitCapture?.(event);
          }}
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
            'starting:opacity-0 starting:[transform:var(--lurt-drawer-closed)]',
            'motion-reduce:starting:[transform:var(--lurt-drawer-rest)]',
            floating ? 'rounded-xl' : sides[side].edge,
            sides[side].popup,
            // On a narrow screen a strip of the page stays in sight.
            !sheet && (floating ? 'max-w-[calc(100%-1.5rem)]' : 'max-w-[calc(100%-2.5rem)]'),
            className,
          )}
        >
          {/* For a drawer that deleted the button it was opened with. */}
          {props.finalFocus === false ? null : <FocusRescue opener={opener} />}
          {side === 'bottom' ? handle : null}
          <div ref={popupChild} className="flex shrink-0 items-center gap-2">
            <BaseDrawer.Title className="min-w-0 flex-1 text-heading-h4 leading-[normal]">
              <Crossfade resize={!sheet} swapKey={textKey(title)}>
                {title}
              </Crossfade>
            </BaseDrawer.Title>
            {closeButton ? (
              <BaseDrawer.Close
                ref={closeRef}
                render={
                  <IconButton variant="ghost" aria-label={closeLabel}>
                    <X />
                  </IconButton>
                }
              />
            ) : null}
          </div>
          {/* The negative margin keeps focus rings from being clipped. */}
          <BaseDrawer.Content
            ref={scrollTabStop}
            data-drawer-body
            className={cn(
              '-m-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto rounded-sm p-1',
              'data-resizing:overflow-hidden',
              // No outline-hidden at rest: forced colours would draw a box around it.
              'focus-visible:shadow-focus-accent focus-visible:outline-hidden',
              'forced-colors:focus-visible:outline-4 forced-colors:focus-visible:outline-solid',
              'forced-colors:focus-visible:outline-[Highlight]',
            )}
          >
            {/* No gap for the wrapper itself: the 12px above the content is inside
                it, so it opens and closes with the description. */}
            <div className={cn('shrink-0', hasChildren && '-mb-1')}>
              <Ease>
                <Presence present={hasDescription}>
                  <div ref={descriptionRef} className={cn('motion-fade', hasChildren && 'pb-3')}>
                    <BaseDrawer.Description className="text-body-md leading-[normal] text-text-muted">
                      <Crossfade resize={!sheet} swapKey={textKey(description)}>
                        {description}
                      </Crossfade>
                    </BaseDrawer.Description>
                  </div>
                </Presence>
              </Ease>
            </div>
            {children}
          </BaseDrawer.Content>
          {/* As above, the popup's own gap is inside, so it comes and goes too. */}
          <div className="-mt-3 shrink-0">
            <Ease>
              <Presence present={hasActions}>
                <div ref={actionsRef} className="flex flex-wrap justify-end gap-2 pt-3 motion-fade">
                  {actions}
                </div>
              </Presence>
            </Ease>
          </div>
          {side === 'top' ? handle : null}
        </BaseDrawer.Popup>
      </BaseDrawer.Viewport>
    </BaseDrawer.Portal>
  );
}
