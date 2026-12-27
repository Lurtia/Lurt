'use client';

import { Menu as BaseMenu } from '@base-ui/react/menu';
import { Check, ChevronRight } from 'lucide-react';
import { useContext, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import type { OverlayPlacement } from '../types';
import { MenuKindContext } from './menu-context';

export type MenuItemVariant = 'default' | 'danger';

const itemBase = [
  'group/item flex h-10 shrink-0 cursor-pointer select-none items-center gap-2.5 rounded-[20px]',
  'px-3.5 text-body-md outline-hidden motion-state',
  'data-disabled:cursor-not-allowed data-disabled:text-disabled-text',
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
const trailingIcon = 'group-data-disabled/item:text-disabled-text';

interface ItemContentProps {
  /** A 16px icon before the label. */
  icon?: ReactNode;
  /** A key hint at the end, such as `⌘K`. */
  shortcut?: ReactNode;
}

function ItemContent({ icon, shortcut, children }: ItemContentProps & { children: ReactNode }) {
  return (
    <>
      {icon ? (
        <span aria-hidden className={slot}>
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcut ? (
        <span className={cn('shrink-0 text-body-xs text-text-muted', trailingIcon)}>{shortcut}</span>
      ) : null}
    </>
  );
}

/** The check of a selected item. Its space is kept while unchecked. */
const checkClass = cn(slot, 'text-accent', trailingIcon);

/** Holds the open state of a dropdown menu. */
export function Menu(props: BaseMenu.Root.Props) {
  return (
    <MenuKindContext value="dropdown">
      <BaseMenu.Root {...props} />
    </MenuKindContext>
  );
}

/** Opens the menu. Pass the button as `render`. */
export const MenuTrigger = BaseMenu.Trigger;

export interface MenuContentProps extends Omit<BaseMenu.Popup.Props, 'className'> {
  className?: string;
  /** @default 'bottom', or beside the parent item for a submenu */
  placement?: OverlayPlacement;
  /** @default 'start' */
  align?: BaseMenu.Positioner.Props['align'];
  sideOffset?: number;
  alignOffset?: number;
  /** Where the popup is portalled to. */
  container?: BaseMenu.Portal.Props['container'];
}

// Figma puts 8px between a menu and its button, and between a menu and its
// submenu (whose first item then lines up with the one that opened it). A
// context menu keeps Base UI's place at the pointer.
const offsets = {
  dropdown: { sideOffset: 8, alignOffset: 0 },
  submenu: { sideOffset: 16, alignOffset: -8 },
  context: { sideOffset: undefined, alignOffset: undefined },
};

/** The popup of a Menu, ContextMenu or MenuSubmenu. */
export function MenuContent({
  className,
  placement,
  align,
  sideOffset,
  alignOffset,
  container,
  ...props
}: MenuContentProps) {
  const kind = useContext(MenuKindContext);
  return (
    <BaseMenu.Portal container={container}>
      <BaseMenu.Positioner
        className="z-modal outline-hidden"
        side={placement}
        align={align}
        sideOffset={sideOffset ?? offsets[kind].sideOffset}
        alignOffset={alignOffset ?? offsets[kind].alignOffset}
        collisionPadding={8}
      >
        <BaseMenu.Popup
          {...props}
          className={cn(
            'flex max-h-(--available-height) flex-col gap-1 overflow-y-auto p-2',
            'rounded-[28px] bg-surface-raised text-text shadow-soft-5 outline-hidden motion-pop',
            kind === 'submenu' ? 'w-58' : 'w-62',
            className,
          )}
        />
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

export interface MenuItemProps
  extends Omit<BaseMenu.Item.Props, 'className'>, ItemContentProps {
  className?: string;
  /** @default 'default' */
  variant?: MenuItemVariant;
}

export function MenuItem({
  className,
  variant = 'default',
  icon,
  shortcut,
  children,
  ...props
}: MenuItemProps) {
  return (
    <BaseMenu.Item {...props} className={itemClass(variant, className)}>
      <ItemContent icon={icon} shortcut={shortcut}>
        {children}
      </ItemContent>
    </BaseMenu.Item>
  );
}

export interface MenuLinkItemProps
  extends Omit<BaseMenu.LinkItem.Props, 'className'>, ItemContentProps {
  className?: string;
}

/** A menu item that is a link. */
export function MenuLinkItem({
  className,
  icon,
  shortcut,
  children,
  ...props
}: MenuLinkItemProps) {
  return (
    <BaseMenu.LinkItem {...props} className={itemClass('default', className)}>
      <ItemContent icon={icon} shortcut={shortcut}>
        {children}
      </ItemContent>
    </BaseMenu.LinkItem>
  );
}

export interface MenuCheckboxItemProps
  extends Omit<BaseMenu.CheckboxItem.Props, 'className'>, ItemContentProps {
  className?: string;
}

/** An item that is switched on and off. */
export function MenuCheckboxItem({
  className,
  icon,
  shortcut,
  children,
  ...props
}: MenuCheckboxItemProps) {
  return (
    <BaseMenu.CheckboxItem {...props} className={itemClass('default', className)}>
      <ItemContent icon={icon} shortcut={shortcut}>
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

/** Holds which MenuRadioItem is selected. */
export const MenuRadioGroup = ({ className, ...props }: BaseMenu.RadioGroup.Props) => (
  <BaseMenu.RadioGroup {...props} className={cn('flex flex-col gap-1', className as string)} />
);

export interface MenuRadioItemProps
  extends Omit<BaseMenu.RadioItem.Props, 'className'>, ItemContentProps {
  className?: string;
}

/** One of several choices; the chosen one has the check. */
export function MenuRadioItem({
  className,
  icon,
  shortcut,
  children,
  ...props
}: MenuRadioItemProps) {
  return (
    <BaseMenu.RadioItem {...props} className={itemClass('default', className)}>
      <ItemContent icon={icon} shortcut={shortcut}>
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

export function MenuSubmenu(props: BaseMenu.SubmenuRoot.Props) {
  return (
    <MenuKindContext value="submenu">
      <BaseMenu.SubmenuRoot {...props} />
    </MenuKindContext>
  );
}

export interface MenuSubmenuTriggerProps
  extends Omit<BaseMenu.SubmenuTrigger.Props, 'className'>, ItemContentProps {
  className?: string;
}

/** The item that opens a submenu. */
export function MenuSubmenuTrigger({
  className,
  icon,
  shortcut,
  children,
  ...props
}: MenuSubmenuTriggerProps) {
  return (
    <BaseMenu.SubmenuTrigger
      {...props}
      className={itemClass('default', cn('data-popup-open:bg-surface-hover', className))}
    >
      <ItemContent icon={icon} shortcut={shortcut}>
        {children}
      </ItemContent>
      <span aria-hidden className={cn(slot, 'text-text-muted', trailingIcon)}>
        <ChevronRight className="rtl:rotate-180" />
      </span>
    </BaseMenu.SubmenuTrigger>
  );
}

export function MenuSeparator({ className }: { className?: string }) {
  // 9px in Figma: the line and 4px on each side.
  return <BaseMenu.Separator className={cn('mx-3.5 my-1 h-px shrink-0 bg-divider', className)} />;
}

export interface MenuHeaderProps {
  className?: string;
  /** An avatar. */
  avatar?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
}

/** Who the menu belongs to, above its items. */
export function MenuHeader({ className, avatar, title, description }: MenuHeaderProps) {
  return (
    <div role="presentation" className={cn('flex shrink-0 items-center gap-2.5 p-2.5', className)}>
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
