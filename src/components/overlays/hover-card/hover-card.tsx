'use client';

import { PreviewCard as BasePreviewCard } from '@base-ui/react/preview-card';
import {
  createContext,
  use,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type RefAttributes,
  type RefObject,
} from 'react';

import { BeforeUpdate } from '../../../lib/before-update';
import { cn } from '../../../lib/cn';
import { Skeleton } from '../../feedback/skeleton';
import { createFade } from '../popover/popover-fade';
import { fitPopup } from '../popover/popover-layout';
import { ArrowShape, arrowStyles } from '../popup-arrow';
import type { OverlayPlacement } from '../types';

// `id` marks the triggers of one card: Base UI links them to it with no attribute.
const HoverCardContext = createContext<{
  id?: string;
  actions?: RefObject<BasePreviewCard.Root.Actions | null>;
}>({});

export type HoverCardProps<Payload = unknown> = Omit<
  BasePreviewCard.Root.Props<Payload>,
  'handle'
>;

/**
 * A preview that opens when the pointer rests on a link or a name, or the
 * keyboard focuses it. Holds the open state: `open` / `defaultOpen` /
 * `onOpenChange`. It never holds anything that cannot be reached elsewhere: a
 * finger follows the link instead, and Tab goes past the card.
 */
export function HoverCard<Payload = unknown>({
  actionsRef,
  ...props
}: HoverCardProps<Payload>) {
  const id = useId();
  const ownActions = useRef<BasePreviewCard.Root.Actions>(null);
  const actions = actionsRef ?? ownActions;
  const context = useMemo(() => ({ id, actions }), [id, actions]);
  return (
    <HoverCardContext value={context}>
      <BasePreviewCard.Root {...props} actionsRef={actions} />
    </HoverCardContext>
  );
}

export type HoverCardTriggerProps<Payload = unknown> = Omit<
  BasePreviewCard.Trigger.Props<Payload>,
  'handle'
> &
  RefAttributes<HTMLElement>;

/**
 * The link that opens the card, an `<a>` with no style of its own. Pass your
 * router's link as `render`. `delay` (600 ms) and `closeDelay` (300 ms) say how
 * long the pointer rests before it opens and stays away before it closes.
 */
export function HoverCardTrigger<Payload = unknown>(props: HoverCardTriggerProps<Payload>) {
  return <BasePreviewCard.Trigger {...props} data-hover-card={use(HoverCardContext).id} />;
}

export interface HoverCardContentProps extends Omit<BasePreviewCard.Popup.Props, 'className'> {
  /**
   * Merged last onto the card. What is in it stacks in a column, 12px apart: for
   * another layout put an element of your own inside.
   */
  className?: string;
  /**
   * The Figma "Loading" type: skeletons stand in for the children, which
   * cross-fade in once it is false.
   * @default false
   */
  loading?: boolean;
  /**
   * What a screen reader finds in a card that is loading.
   * @default 'Loading'
   */
  loadingLabel?: string;
  /**
   * The Figma "Placement" property: the side of the trigger the card opens on,
   * the other one if it does not fit there. While it is open, content that
   * changes does not move it to another side.
   * @default 'top'
   */
  placement?: Extract<OverlayPlacement, 'top' | 'bottom'>;
  /** `start` and `end` follow the writing direction. @default 'center' */
  align?: BasePreviewCard.Positioner.Props['align'];
  /** Distance from the trigger to the card; the arrow takes 7 of it. @default 15 */
  sideOffset?: number;
  /** Moves the card along the side of the trigger. @default 0 */
  alignOffset?: number;
  /** Where the popup is portalled to. @default document.body */
  container?: BasePreviewCard.Portal.Props['container'];
}

/** What the card shows: loading, or the names and titles in it. */
const shown = (content: Element) =>
  content.querySelector(':scope > [data-slot=hover-card-loading]')
    ? 'loading'
    : Array.from(content.querySelectorAll('[data-part]'), (part) => part.textContent).join('\n');

/**
 * A card that closes around the focused control, by Escape or as the pointer
 * leaves, would drop focus on the page: it goes back to the link.
 */
function returnFocus(popup: HTMLElement, openTrigger: () => HTMLElement | null) {
  const root = popup.getRootNode() as Document;
  // Read as focus comes in: a closing card no longer has an open trigger.
  let back: HTMLElement | null = null;
  const remember = () => {
    back = openTrigger() ?? back;
  };
  popup.addEventListener('focusin', remember);
  const giveBack = () => {
    if (popup.contains(root.activeElement)) back?.focus({ preventScroll: true });
  };
  // As it starts to fade out.
  const closing = new MutationObserver(() => popup.hasAttribute('data-closed') && giveBack());
  closing.observe(popup, { attributeFilter: ['data-closed'] });
  return () => {
    popup.removeEventListener('focusin', remember);
    closing.disconnect();
    // Gone without an exit, as with no styles: once React has taken it out.
    if (popup.contains(root.activeElement)) {
      queueMicrotask(() => back?.isConnected && back.focus({ preventScroll: true }));
    }
  };
}

/**
 * Base UI hears Escape from elsewhere only after a dialog around the link has
 * closed itself, so an open card takes it first.
 */
function takeEscape(popup: HTMLElement, openTrigger: () => HTMLElement | null, close: () => void) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.isComposing || !popup.hasAttribute('data-open')) return;
    const target = event.target as Node;
    // There it hears it in time.
    if (popup.contains(target) || openTrigger()?.contains(target)) return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };
  const document = popup.ownerDocument;
  document.addEventListener('keydown', onKeyDown, true);
  return () => document.removeEventListener('keydown', onKeyDown, true);
}

/** The Figma "Loading" type. */
function Loading({ label }: { label: string }) {
  return (
    <div data-slot="hover-card-loading" className="flex flex-col gap-3">
      <span className="sr-only">{label}</span>
      <div className="flex items-center gap-3">
        <Skeleton shape="circle" />
        <div className="flex min-w-0 flex-col gap-2">
          <Skeleton shape="title" className="w-35" />
          <Skeleton className="w-20" />
        </div>
      </div>
      <Skeleton />
      <Skeleton />
      <Skeleton className="w-45" />
    </div>
  );
}

/**
 * The card. Lay it out with `HoverCardProfile`, `HoverCardProject` or
 * `HoverCardLinkPreview`, or with children of your own. A change of what it
 * shows eases it to its new height, and what does not fit the screen scrolls.
 */
export function HoverCardContent({
  className,
  loading = false,
  loadingLabel = 'Loading',
  placement = 'top',
  align = 'center',
  sideOffset = 15,
  alignOffset,
  container,
  children,
  ...props
}: HoverCardContentProps) {
  const { id, actions } = use(HoverCardContext);
  // The side the card holds on to once its content has changed.
  const [held, setHeld] = useState<OverlayPlacement>();
  const [asked, setAsked] = useState(placement);
  if (asked !== placement) {
    setAsked(placement);
    setHeld(undefined);
  }
  const [fade] = useState(() => createFade(shown));
  const fit = useCallback(
    (content: HTMLDivElement | null) => {
      if (!content) return;
      const root = content.getRootNode() as Document;
      const openTrigger = () =>
        root.querySelector<HTMLElement>(`[data-hover-card="${id}"][data-popup-open]`);
      const popup = content.parentElement!.parentElement!;
      const release = fitPopup(content, setHeld, fade, openTrigger);
      const unreturn = returnFocus(popup, openTrigger);
      const unbind = takeEscape(popup, openTrigger, () => actions?.current?.close());
      return () => {
        release?.();
        unreturn();
        unbind();
      };
    },
    [fade, id, actions],
  );

  return (
    <BasePreviewCard.Portal container={container}>
      <BasePreviewCard.Positioner
        // Its trigger scrolled out of sight: what is left of it stays out of the way.
        className="z-modal motion-popover-move data-anchor-hidden:pointer-events-none"
        side={held ?? placement}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        arrowPadding={24}
        collisionPadding={8}
      >
        <BasePreviewCard.Popup
          {...props}
          aria-busy={loading || undefined}
          className={cn(
            'flex max-h-(--available-height) w-75 max-w-(--available-width) flex-col rounded-xl p-4',
            'bg-surface-raised text-text wrap-anywhere shadow-soft-5 outline-hidden motion-pop',
            'in-data-anchor-hidden:opacity-0',
            className,
          )}
        >
          <BasePreviewCard.Arrow className={cn(arrowStyles.md, 'text-surface-raised')}>
            <ArrowShape size="md" />
          </BasePreviewCard.Arrow>
          <BeforeUpdate take={fade.take} />
          {/* The arrow hangs outside the card, so this scrolls, not the card. */}
          <div
            className={cn(
              'relative isolate -m-1 flex min-h-0 flex-col rounded-md motion-popover-resize',
              'data-clipped:overflow-clip data-scrollable:overflow-y-auto',
              'focus-visible:shadow-focus-accent focus-visible:outline-hidden',
            )}
          >
            <div ref={fit} className="flex flex-col gap-3 p-1">
              {loading ? <Loading label={loadingLabel} /> : children}
            </div>
          </div>
        </BasePreviewCard.Popup>
      </BasePreviewCard.Positioner>
    </BasePreviewCard.Portal>
  );
}
