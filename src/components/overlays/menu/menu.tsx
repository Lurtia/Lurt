'use client';

import { Menu as BaseMenu } from '@base-ui/react/menu';
import { Check, ChevronRight } from 'lucide-react';
import {
  useCallback,
  useContext,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';

import { cn } from '../../../lib/cn';
import { Crossfade } from '../../feedback/shared/crossfade';
import { FocusRescue } from '../modal/focus-rescue';
import { RowDetail } from '../row-detail';
import { usePositionMethod } from '../position-method';
import type { OverlayPlacement } from '../types';
import { foldRows } from './fold-rows';
import { ContextRequestContext, MenuKindContext } from './menu-context';
import { sheetBackdrop, useSheetOnPhones } from '../sheet/sheet-on-phones';

/** `danger` marks a destructive action. */
export type MenuItemVariant = 'default' | 'danger';

const itemBase = [
  // One line is 40px high; the reason of an unavailable item adds a second.
  'group/item relative flex min-h-10 shrink-0 cursor-pointer select-none items-center gap-2.5 rounded-lg touch-target',
  'px-3.5 py-1.5 text-body-md outline-none motion-state',
  'data-disabled:cursor-not-allowed data-disabled:text-disabled-text',
  // Forced colours drop the background that marks the highlighted item.
  'forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2',
  'forced-colors:data-highlighted:outline-solid forced-colors:data-highlighted:outline-[Highlight]',
  'forced-colors:data-disabled:text-[GrayText]',
  // A disabled item takes no hover, but the keyboard must see where it is.
  'data-disabled:focus-visible:bg-surface-hover',
];

const itemVariants: Record<MenuItemVariant, string> = {
  default: 'text-text data-highlighted:not-data-disabled:bg-surface-hover',
  danger: 'text-danger data-highlighted:not-data-disabled:bg-alert-danger',
};

const itemClass = (variant: MenuItemVariant, className?: string) =>
  cn(itemBase, itemVariants[variant], className);

const slot = 'grid size-4 shrink-0 place-items-center [&_svg]:size-4';
const trailingIcon = [
  'motion-state group-data-disabled/item:text-disabled-text',
  'forced-colors:group-data-disabled/item:text-[GrayText]',
];

interface ItemContentProps {
  /** A 16px icon before the label. */
  icon?: ReactNode;
  /** A key hint at the end, such as `⌘K`, or a row of `KeyboardKey`s. */
  shortcut?: ReactNode;
  /**
   * Why the item cannot be used now, such as `Needs a connection`. It then
   * looks disabled and does nothing, but the keyboard still reaches it; the
   * reason shows under the label and is read as its description.
   */
  unavailable?: string;
}

/** What an item takes to be described by its reason, besides what describes it already. */
function useReason(
  unavailable: string | undefined,
  describedBy: string | undefined,
): { id: string; describedBy: string | undefined } {
  const id = useId();
  const all = [describedBy, unavailable ? id : undefined].filter(Boolean).join(' ');
  return { id, describedBy: all || undefined };
}

const shortcutClass = cn(
  'flex shrink-0 items-center gap-1 text-body-xs text-text-muted',
  trailingIcon,
);

const items = '[role^="menuitem"]';

/**
 * Removing the focused item would drop focus to the page, and Firefox and Safari
 * do not say so: hand it to the neighbour. A ref callback, whose cleanup runs
 * while the item is still in the document.
 */
function keepFocus(label: HTMLElement) {
  return () => {
    const item = label.closest<HTMLElement>(items);
    if (!item || item !== item.ownerDocument.activeElement) return;
    const menu = item.closest<HTMLElement>('[role="menu"]');
    const all = [...(menu?.querySelectorAll<HTMLElement>(items) ?? [])];
    const index = all.indexOf(item);
    const neighbours = [...all.slice(index + 1), ...all.slice(0, index).reverse()];
    queueMicrotask(() => {
      const { activeElement, body } = item.ownerDocument;
      if (item.isConnected || (activeElement && activeElement !== body)) return;
      (neighbours.find((other) => other.isConnected) ?? menu)?.focus();
    });
  };
}

function ItemContent({
  icon,
  shortcut,
  unavailable,
  reasonId,
  children,
}: ItemContentProps & { reasonId: string; children: ReactNode }) {
  return (
    <>
      {icon ? (
        <span aria-hidden className={slot}>
          {icon}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span ref={keepFocus} className="truncate">
          {children}
        </span>
        <RowDetail id={reasonId} text={unavailable} reason />
      </span>
      {shortcut ? (
        // A key hint keeps its own direction: `⌘N` must not read `N⌘` right to left.
        <span dir="auto" className={shortcutClass}>
          {shortcut}
        </span>
      ) : null}
    </>
  );
}

/** The check of a selected item. Its space is kept while unchecked. */
const checkClass = cn(slot, 'text-accent', trailingIcon);

/** The props of Base UI's `Menu.Root`. */
export type MenuProps<Payload = unknown> = BaseMenu.Root.Props<Payload>;

/** A dropdown menu: holds its open state (`open`, `defaultOpen`, `onOpenChange`). */
export function Menu(props: MenuProps) {
  return (
    <MenuKindContext value="dropdown">
      <BaseMenu.Root {...props} />
    </MenuKindContext>
  );
}

/** The props of Base UI's `Menu.Trigger`. */
export type MenuTriggerProps<Payload = unknown> = BaseMenu.Trigger.Props<Payload>;

/** Opens the menu. Pass the button as `render`. */
export const MenuTrigger = BaseMenu.Trigger;

export interface MenuContentProps extends Omit<BaseMenu.Popup.Props, 'className'> {
  /** Classes of the popup. */
  className?: string;
  /** @default 'bottom', or beside the parent item for a submenu */
  placement?: OverlayPlacement;
  /** @default 'start' */
  align?: BaseMenu.Positioner.Props['align'];
  /**
   * Gap to the trigger in px.
   * @default 8, 16 for a submenu; a context menu opens at the pointer
   */
  sideOffset?: number;
  /**
   * Shift along the trigger's edge in px.
   * @default 0, -8 for a submenu
   */
  alignOffset?: number;
  /** Where the popup is portalled to. */
  container?: BaseMenu.Portal.Props['container'];
  /**
   * On a screen narrower than 40rem, a sheet from the bottom edge over a dimmed
   * page, instead of a menu by the trigger. A submenu stays a popup, by its item.
   * @default false, or what a `SheetOnPhonesProvider` around it says
   */
  sheetOnPhones?: boolean;
}

// Figma puts 8px between a menu and its button, and between a menu and its
// submenu (whose first item then lines up with the one that opened it). A
// context menu keeps Base UI's place at the pointer.
const offsets = {
  dropdown: { sideOffset: 8, alignOffset: 0 },
  submenu: { sideOffset: 16, alignOffset: -8 },
  context: { sideOffset: undefined, alignOffset: undefined },
};

type Place = Pick<BaseMenu.Positioner.Props, 'side' | 'align'>;

/** Four items and the padding: with less room than this, a growing menu may move. */
const enoughRoom = 192;

/** The popup of a Menu, ContextMenu or MenuSubmenu. */
export function MenuContent({
  className,
  placement,
  align,
  sideOffset,
  alignOffset,
  container,
  onContextMenu,
  onFocus,
  finalFocus,
  sheetOnPhones,
  children,
  ...props
}: MenuContentProps) {
  const kind = useContext(MenuKindContext);
  const inSheet = useSheetOnPhones(sheetOnPhones);
  const sheet = inSheet && kind !== 'submenu';
  const request = useContext(ContextRequestContext);
  // Once its content changes, an open menu stays where it is: a shorter one
  // would otherwise jump back to the side it first had no room on.
  const [held, setHeld] = useState<Place>();
  const positioner = useRef<HTMLDivElement>(null);
  const { positionMethod, positionerRef } = usePositionMethod(positioner);
  // Nothing to fall back on: the rescue reads what had focus as the menu opened.
  const opener = useRef<Element>(null);
  // Base UI drops the offsets of a menu at the pointer once it is told a side,
  // which holding it does.
  const pointer = held && kind === 'context' && !placement && align !== 'center';
  const content = useCallback(
    (node: HTMLDivElement) => {
      // A context menu asked for again is placed afresh.
      if (kind === 'context' && request) request.current.replace = () => setHeld(undefined);
      const stop = foldRows(node, (grows) => {
        const element = positioner.current;
        if (!element) return;
        const { side, align } = element.dataset;
        const room = parseFloat(element.style.getPropertyValue('--available-height'));
        const cramped = grows && room < enoughRoom;
        // Now, before the first frame of the change in size.
        flushSync(() =>
          setHeld((place) => (cramped ? undefined : (place ?? ({ side, align } as Place)))),
        );
      });
      return () => {
        stop();
        setHeld(undefined);
      };
    },
    [kind, request],
  );
  return (
    <BaseMenu.Portal container={container}>
      {sheet ? <BaseMenu.Backdrop className={sheetBackdrop} /> : null}
      <BaseMenu.Positioner
        ref={positionerRef}
        positionMethod={positionMethod}
        // Held in place, it must follow its own size frame by frame.
        className={cn(
          // Its anchor scrolled out of sight: what is left of it stays out of the way.
          'z-modal outline-none data-anchor-hidden:pointer-events-none',
          kind === 'context' && !held && 'motion-glide',
          sheet && 'sheet-positioner',
        )}
        side={held?.side ?? placement}
        align={held?.align ?? align}
        collisionAvoidance={held ? { side: 'none', align: 'shift' } : undefined}
        sideOffset={sideOffset ?? (pointer ? -5 : offsets[kind].sideOffset)}
        alignOffset={alignOffset ?? (pointer ? 2 : offsets[kind].alignOffset)}
        collisionPadding={8}
      >
        <BaseMenu.Popup
          {...props}
          finalFocus={finalFocus}
          onContextMenu={(event) => {
            onContextMenu?.(event);
            // No browser menu over a context menu.
            if (kind === 'context') event.preventDefault();
          }}
          onFocus={(event) => {
            onFocus?.(event);
            // Opened from the keyboard, a context menu starts on its first item.
            if (kind !== 'context' || event.target !== event.currentTarget) return;
            if (!request?.current.fromKeyboard) return;
            request.current.fromKeyboard = false;
            event.preventBaseUIHandler();
            event.currentTarget.querySelector<HTMLElement>(items)?.focus();
          }}
          className={cn(
            'flex max-h-(--available-height) flex-col gap-1 overflow-y-auto p-surface',
            'rounded-xl bg-surface-raised text-text shadow-soft-5 outline-hidden motion-pop',
            'in-data-anchor-hidden:pointer-events-none in-data-anchor-hidden:opacity-0',
            kind === 'submenu' ? 'w-58' : 'w-62',
            sheet && 'sheet-popup',
            className,
          )}
        >
          {/* An item may remove the button that opened the menu. A submenu's is in
              the menu, which goes with it. */}
          {kind === 'submenu' || finalFocus === false ? null : <FocusRescue opener={opener} />}
          {/* No box of its own: the rows stay the popup's flex items. */}
          <div ref={content} className="contents">
            {children}
          </div>
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

export interface MenuItemProps extends Omit<BaseMenu.Item.Props, 'className'>, ItemContentProps {
  /** Added to the item's classes. */
  className?: string;
  /** @default 'default' */
  variant?: MenuItemVariant;
}

/** An action. It closes the menu unless `closeOnClick` is false. */
export function MenuItem({
  className,
  variant = 'default',
  icon,
  shortcut,
  unavailable,
  disabled,
  children,
  'aria-describedby': describedBy,
  ...props
}: MenuItemProps) {
  const reason = useReason(unavailable, describedBy);
  return (
    <BaseMenu.Item
      {...props}
      disabled={disabled || Boolean(unavailable)}
      aria-describedby={reason.describedBy}
      className={itemClass(variant, className)}
    >
      <ItemContent icon={icon} shortcut={shortcut} unavailable={unavailable} reasonId={reason.id}>
        {children}
      </ItemContent>
    </BaseMenu.Item>
  );
}

export interface MenuLinkItemProps
  extends Omit<BaseMenu.LinkItem.Props, 'className'>, ItemContentProps {
  /** Added to the item's classes. */
  className?: string;
  /**
   * Whether following the link closes the menu, as a client-side router keeps
   * the page.
   * @default true
   */
  closeOnClick?: boolean;
}

/** A menu item that is a link. */
export function MenuLinkItem({
  className,
  closeOnClick = true,
  icon,
  shortcut,
  unavailable,
  href,
  render,
  onClick,
  children,
  'aria-describedby': describedBy,
  ...props
}: MenuLinkItemProps) {
  const reason = useReason(unavailable, describedBy);
  // A link that cannot be followed has nowhere to go: not the router's link
  // either, which would want an address.
  const blocked: HTMLAttributes<HTMLElement> & { 'data-disabled'?: '' } = unavailable
    ? { 'aria-disabled': true, 'data-disabled': '' }
    : {};
  return (
    <BaseMenu.LinkItem
      {...props}
      {...blocked}
      href={unavailable ? undefined : href}
      render={unavailable ? <a /> : render}
      closeOnClick={unavailable ? false : closeOnClick}
      onClick={(event) => {
        if (unavailable) event.preventDefault();
        else onClick?.(event);
      }}
      aria-describedby={reason.describedBy}
      className={itemClass('default', className)}
    >
      <ItemContent icon={icon} shortcut={shortcut} unavailable={unavailable} reasonId={reason.id}>
        {children}
      </ItemContent>
    </BaseMenu.LinkItem>
  );
}

export interface MenuCheckboxItemProps
  extends Omit<BaseMenu.CheckboxItem.Props, 'className'>, ItemContentProps {
  /** Added to the item's classes. */
  className?: string;
}

/** An item that is switched on and off. */
export function MenuCheckboxItem({
  className,
  icon,
  shortcut,
  unavailable,
  disabled,
  children,
  'aria-describedby': describedBy,
  ...props
}: MenuCheckboxItemProps) {
  const reason = useReason(unavailable, describedBy);
  return (
    <BaseMenu.CheckboxItem
      {...props}
      disabled={disabled || Boolean(unavailable)}
      aria-describedby={reason.describedBy}
      className={itemClass('default', className)}
    >
      <ItemContent icon={icon} shortcut={shortcut} unavailable={unavailable} reasonId={reason.id}>
        {children}
      </ItemContent>
      <span aria-hidden className={checkClass}>
        <BaseMenu.CheckboxItemIndicator className="motion-swap">
          <Check />
        </BaseMenu.CheckboxItemIndicator>
      </span>
    </BaseMenu.CheckboxItem>
  );
}

export interface MenuGroupProps extends Omit<BaseMenu.Group.Props, 'className'> {
  /** The heading over the items, which also names the group. */
  label?: ReactNode;
  /**
   * A quiet line under the items, such as what they act on. It is read as the
   * description of the group, and is no item: keys pass it by.
   */
  footnote?: ReactNode;
  /** Added to the group's classes. */
  className?: string;
}

/**
 * Items that belong together, under a heading. Without `label`, name it with
 * `aria-label`.
 */
export function MenuGroup({
  className,
  label,
  footnote,
  children,
  'aria-describedby': describedBy,
  ...props
}: MenuGroupProps) {
  const footnoteId = useId();
  const noted = footnote != null && footnote !== false && footnote !== '';
  const described = [describedBy, noted ? footnoteId : undefined].filter(Boolean).join(' ');
  return (
    <BaseMenu.Group
      {...props}
      aria-describedby={described || undefined}
      className={cn('flex shrink-0 flex-col gap-1', className)}
    >
      {label ? (
        <BaseMenu.GroupLabel className="flex min-h-8 shrink-0 items-center px-3.5 pt-2 text-body-xs-semibold wrap-anywhere text-text-muted">
          {label}
        </BaseMenu.GroupLabel>
      ) : null}
      {children}
      {/* A row of its own, so it folds in and out as the items do. */}
      {noted ? (
        <div
          id={footnoteId}
          data-menu-footnote=""
          className="shrink-0 px-3.5 py-1 text-body-xs wrap-anywhere text-text-muted"
        >
          {/* A new text fades in over the old, and the menu eases to its height. */}
          <Crossfade resize swapKey={typeof footnote === 'string' ? footnote : 'node'}>
            {footnote}
          </Crossfade>
        </div>
      ) : null}
    </BaseMenu.Group>
  );
}

export interface MenuRadioGroupProps extends Omit<BaseMenu.RadioGroup.Props, 'className'> {
  /** Added to the group's classes. */
  className?: string;
}

/**
 * Holds which MenuRadioItem is selected (`value`, `defaultValue`,
 * `onValueChange`). Name it with `aria-label` when its items do not say what
 * they choose.
 */
export function MenuRadioGroup({ className, ...props }: MenuRadioGroupProps) {
  return (
    <BaseMenu.RadioGroup {...props} className={cn('flex shrink-0 flex-col gap-1', className)} />
  );
}

export interface MenuRadioItemProps
  extends Omit<BaseMenu.RadioItem.Props, 'className'>, ItemContentProps {
  /** Added to the item's classes. */
  className?: string;
}

/** One of several choices; the chosen one has the check. */
export function MenuRadioItem({
  className,
  icon,
  shortcut,
  unavailable,
  disabled,
  children,
  'aria-describedby': describedBy,
  ...props
}: MenuRadioItemProps) {
  const reason = useReason(unavailable, describedBy);
  return (
    <BaseMenu.RadioItem
      {...props}
      disabled={disabled || Boolean(unavailable)}
      aria-describedby={reason.describedBy}
      className={itemClass('default', className)}
    >
      <ItemContent icon={icon} shortcut={shortcut} unavailable={unavailable} reasonId={reason.id}>
        {children}
      </ItemContent>
      <span aria-hidden className={checkClass}>
        <BaseMenu.RadioItemIndicator className="motion-swap">
          <Check />
        </BaseMenu.RadioItemIndicator>
      </span>
    </BaseMenu.RadioItem>
  );
}

/** The props of Base UI's `Menu.SubmenuRoot`. */
export type MenuSubmenuProps = BaseMenu.SubmenuRoot.Props;

/** A menu inside a menu: a MenuSubmenuTrigger and its MenuContent. */
export function MenuSubmenu(props: MenuSubmenuProps) {
  return (
    <MenuKindContext value="submenu">
      <BaseMenu.SubmenuRoot {...props} />
    </MenuKindContext>
  );
}

export interface MenuSubmenuTriggerProps
  extends Omit<BaseMenu.SubmenuTrigger.Props, 'className'>, ItemContentProps {
  /** Added to the item's classes. */
  className?: string;
}

/** The item that opens a submenu. */
export function MenuSubmenuTrigger({
  className,
  icon,
  shortcut,
  unavailable,
  disabled,
  children,
  'aria-describedby': describedBy,
  ...props
}: MenuSubmenuTriggerProps) {
  const reason = useReason(unavailable, describedBy);
  return (
    <BaseMenu.SubmenuTrigger
      {...props}
      disabled={disabled || Boolean(unavailable)}
      aria-describedby={reason.describedBy}
      className={itemClass('default', cn('data-popup-open:bg-surface-hover', className))}
    >
      <ItemContent icon={icon} shortcut={shortcut} unavailable={unavailable} reasonId={reason.id}>
        {children}
      </ItemContent>
      <span aria-hidden className={cn(slot, 'text-text-muted', trailingIcon)}>
        <ChevronRight className="rtl:rotate-180" />
      </span>
    </BaseMenu.SubmenuTrigger>
  );
}

export interface MenuSeparatorProps extends Omit<BaseMenu.Separator.Props, 'className'> {
  /** Added to the line's classes. */
  className?: string;
}

/** A line between groups of items. */
export function MenuSeparator({ className, ...props }: MenuSeparatorProps) {
  // 9px in Figma: the line and 4px on each side.
  return (
    <BaseMenu.Separator
      {...props}
      className={cn(
        'mx-3.5 my-1 h-px shrink-0 bg-divider forced-colors:bg-[CanvasText]',
        className,
      )}
    />
  );
}

export interface MenuHeaderProps extends Omit<ComponentPropsWithRef<'div'>, 'title' | 'children'> {
  /** An avatar. */
  avatar?: ReactNode;
  /** Who it is. */
  title: ReactNode;
  /** A second line, such as an email address. */
  description?: ReactNode;
}

/** Who the menu belongs to, above its items. */
export function MenuHeader({ className, avatar, title, description, ...props }: MenuHeaderProps) {
  return (
    <div
      role="presentation"
      {...props}
      className={cn('flex shrink-0 items-center gap-2.5 p-2.5', className)}
    >
      {avatar}
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-body-md-semibold leading-[normal]">{title}</span>
        {description ? (
          <span className="truncate text-body-xs leading-[normal] text-text-muted">
            {description}
          </span>
        ) : null}
      </div>
    </div>
  );
}
