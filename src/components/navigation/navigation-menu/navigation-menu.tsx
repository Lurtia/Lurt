'use client';

import { NavigationMenu as BaseNavigationMenu } from '@base-ui/react/navigation-menu';
import { ChevronDown } from 'lucide-react';
import { createContext, useContext, useRef, useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { foldRows } from '../../overlays/menu/fold-rows';
import { usePanelGlide } from './use-panel-glide';

/** The Figma "Type" property of a panel. */
export type NavigationMenuPanelVariant = 'list' | 'grid' | 'featured';

export interface NavigationMenuProps extends Omit<
  BaseNavigationMenu.Root.Props,
  'className' | 'orientation'
> {
  /** Classes of the `<nav>` around the bar. */
  className?: string;
  /** The `value` of the item whose panel is open, when controlled. `null` closes it. */
  value?: BaseNavigationMenu.Root.Props['value'];
  /** The `value` of the item that starts open, when uncontrolled. */
  defaultValue?: BaseNavigationMenu.Root.Props['defaultValue'];
  /** Called when hover, a press, a key or a click outside asks to open or close a panel. */
  onValueChange?: BaseNavigationMenu.Root.Props['onValueChange'];
  /** How long the pointer rests on a trigger before its panel opens, in ms. @default 50 */
  delay?: number;
  /** How long a panel stays after the pointer has left, in ms. @default 50 */
  closeDelay?: number;
  /** How the panel lines up with its trigger. `start` and `end` follow the writing direction. @default 'start' */
  align?: BaseNavigationMenu.Positioner.Props['align'];
  /** Moves the panel along the bar, from where `align` puts it. @default -36, or 0 when not at `start` */
  alignOffset?: number;
  /** Distance from the trigger to the panel: 8px under the 56px bar of Figma. @default 18 */
  sideOffset?: number;
  /** Where the panel is portalled to. @default document.body */
  container?: BaseNavigationMenu.Portal.Props['container'];
}

/** How long after a hover a click still means "open", in ms; Base UI's own figure. */
const patientClick = 500;

/**
 * The top level links of a site, in a `<nav>`: give it an `aria-label`. It holds
 * a `NavigationMenuList`, and renders the one panel they all share.
 */
export function NavigationMenu({
  value,
  defaultValue = null,
  onValueChange,
  align = 'start',
  alignOffset = align === 'start' ? -36 : 0,
  sideOffset = 18,
  container,
  children,
  ...props
}: NavigationMenuProps) {
  const [ownValue, setOwnValue] = useState(defaultValue);
  const current = value === undefined ? ownValue : value;
  const glide = usePanelGlide(current);
  // When the pointer last brought a panel up.
  const hovered = useRef(-Infinity);

  return (
    <BaseNavigationMenu.Root
      {...props}
      value={current}
      onValueChange={(next, details) => {
        if (details.reason === 'trigger-hover' && next != null) {
          hovered.current = details.event.timeStamp;
        } else if (
          next == null &&
          details.reason === 'trigger-press' &&
          // Not a key press, which is meant: its click counts no presses.
          (details.event as MouseEvent).detail > 0 &&
          details.event.timeStamp - hovered.current < patientClick
        ) {
          // Base UI ignores a click on a panel the pointer has just opened, but
          // not on one it has just switched to, which the click would close.
          details.cancel();
          return;
        }
        onValueChange?.(next, details);
        if (!details.isCanceled) setOwnValue(next);
      }}
    >
      {children}
      <BaseNavigationMenu.Portal container={container}>
        <BaseNavigationMenu.Positioner
          ref={glide}
          // Its trigger scrolled out of sight: what is left of it stays out of the way.
          className={cn(
            'z-modal h-(--positioner-height) w-(--positioner-width) max-w-(--available-width)',
            'motion-navigation-move data-anchor-hidden:pointer-events-none',
          )}
          align={align}
          alignOffset={alignOffset}
          sideOffset={sideOffset}
          collisionPadding={8}
        >
          <BaseNavigationMenu.Popup
            // A `<nav>` of its own would be a second, unnamed landmark.
            render={<div />}
            className={cn(
              // At the left of the positioner in right-to-left too: the positioner
              // takes its new width at once, and a popup at its right edge would jump.
              'absolute left-0 h-(--popup-height) w-(--popup-width) max-w-(--available-width)',
              'max-h-(--available-height) origin-(--transform-origin) rounded-xl',
              'bg-surface-raised text-text shadow-soft-5 motion-navigation-popup',
              'data-anchor-hidden:opacity-0',
              'forced-colors:outline-1 forced-colors:outline-solid',
            )}
          >
            <BaseNavigationMenu.Viewport className="relative size-full overflow-hidden rounded-[inherit]" />
          </BaseNavigationMenu.Popup>
        </BaseNavigationMenu.Positioner>
      </BaseNavigationMenu.Portal>
    </BaseNavigationMenu.Root>
  );
}

export interface NavigationMenuListProps extends Omit<BaseNavigationMenu.List.Props, 'className'> {
  className?: string;
}

/** The row of triggers and links. It wraps when there is no room. */
export function NavigationMenuList({ className, ...props }: NavigationMenuListProps) {
  return (
    <BaseNavigationMenu.List
      {...props}
      className={cn('flex min-w-0 flex-wrap items-center gap-2', className)}
    />
  );
}

/** The props of Base UI's `NavigationMenu.Item`. */
export type NavigationMenuItemProps = BaseNavigationMenu.Item.Props;

/**
 * One place in the row: a trigger with its content, or a link. Pass `value` to
 * control which panel is open.
 */
export const NavigationMenuItem = BaseNavigationMenu.Item;

// What a trigger and a top level link share (78-navigation-menu).
const pill = [
  'group/pill relative inline-flex min-h-9 max-w-full cursor-pointer select-none items-center gap-1 rounded-control-lg touch-target',
  'py-1.5 ps-3.5 pe-2.5 text-start text-label-md text-text-muted wrap-anywhere outline-hidden',
  'motion-state hover:bg-surface-hover hover:text-text',
  'focus-visible:text-text focus-visible:shadow-focus-accent',
  // Figma fills a focused one with the page colour.
  'focus-visible:not-hover:not-data-popup-open:not-data-active:bg-bg',
  // The section of the current page stays in the accent family under the pointer.
  'data-active:bg-accent data-active:text-on-accent',
  'data-active:hover:bg-accent-hover data-active:hover:text-on-accent',
  'data-active:focus-visible:text-on-accent',
  'aria-disabled:cursor-not-allowed aria-disabled:bg-transparent aria-disabled:text-disabled-text',
  'aria-disabled:hover:bg-transparent aria-disabled:hover:text-disabled-text',
  // Forced colours drop the fills and the shadow.
  'forced-colors:hover:outline-1 forced-colors:hover:outline-solid',
  'forced-colors:data-active:bg-[Highlight] forced-colors:data-active:text-[HighlightText]',
  'forced-colors:data-active:forced-color-adjust-none',
  'forced-colors:aria-disabled:text-[GrayText]',
];

export interface NavigationMenuTriggerProps extends Omit<
  BaseNavigationMenu.Trigger.Props,
  'className'
> {
  className?: string;
  /**
   * The current page is in this section: the trigger takes the accent.
   * @default false
   */
  current?: boolean;
  /** The Figma "Show chevron" property. @default true */
  chevron?: boolean;
}

/** Opens the panel of its item, under the pointer, on a press or with the keyboard. */
export function NavigationMenuTrigger({
  className,
  current = false,
  chevron = true,
  children,
  ...props
}: NavigationMenuTriggerProps) {
  return (
    <BaseNavigationMenu.Trigger
      aria-current={current || undefined}
      data-active={current ? '' : undefined}
      {...props}
      className={cn(
        pill,
        'data-popup-open:not-data-active:bg-surface-hover data-popup-open:not-data-active:text-text',
        className,
      )}
    >
      {children}
      {chevron ? (
        <span
          aria-hidden
          className="grid size-3.5 shrink-0 place-items-center motion-state group-data-popup-open/pill:rotate-180"
        >
          <ChevronDown className="size-3.5" />
        </span>
      ) : null}
    </BaseNavigationMenu.Trigger>
  );
}

const PanelContext = createContext(false);

/** Whether there is anything to draw: `0` is content, `''` and `false` are not. */
const has = (node: ReactNode) => node != null && typeof node !== 'boolean' && node !== '';

const panels: Record<NavigationMenuPanelVariant, { panel: string; list: string }> = {
  list: { panel: 'w-70', list: 'flex flex-col' },
  // Columns of at least 264px: one of them when there is no room for two.
  grid: { panel: 'w-137', list: 'columns-[16.5rem_2] gap-x-1' },
  featured: {
    panel: 'w-126',
    list: cn(
      'grid grid-cols-[13.75rem_minmax(0,1fr)] content-start gap-x-1 *:col-start-2',
      'max-[32.5rem]:grid-cols-1 max-[32.5rem]:*:col-start-1',
    ),
  },
};

/** Links that join or leave an open panel fold open and shut, as menu items do. */
const fold = (list: HTMLUListElement) => foldRows(list, () => {});

/** The rows of a panel. Not exported from the package: stories show it at rest. */
export function NavigationMenuPanel({
  variant = 'list',
  children,
}: {
  variant?: NavigationMenuPanelVariant;
  children: ReactNode;
}) {
  return (
    <PanelContext value={true}>
      <ul ref={fold} className={cn('px-2 py-1.5', panels[variant].list)}>
        {children}
      </ul>
    </PanelContext>
  );
}

export interface NavigationMenuContentProps extends Omit<
  BaseNavigationMenu.Content.Props,
  'className'
> {
  className?: string;
  /**
   * The Figma "Type" property: one column, two columns, or a
   * `NavigationMenuFeature` beside a column of links.
   * @default 'list'
   */
  variant?: NavigationMenuPanelVariant;
  /** `NavigationMenuLink`s, and for `featured` one `NavigationMenuFeature` before them. */
  children?: ReactNode;
}

/** The panel of an item. It scrolls when the window has no room for it. */
export function NavigationMenuContent({
  className,
  variant = 'list',
  children,
  ...props
}: NavigationMenuContentProps) {
  return (
    <BaseNavigationMenu.Content
      {...props}
      data-variant={variant}
      className={cn(
        'max-h-(--available-height) max-w-[min(calc(100vw-1rem),var(--available-width,100vw))]',
        'overflow-y-auto overscroll-contain motion-navigation-content',
        panels[variant].panel,
        className,
      )}
    >
      <NavigationMenuPanel variant={variant}>{children}</NavigationMenuPanel>
    </BaseNavigationMenu.Content>
  );
}

export interface NavigationMenuLinkProps extends Omit<
  BaseNavigationMenu.Link.Props,
  'className' | 'active'
> {
  className?: string;
  /** The Figma "Title" in a panel, the label in the bar. */
  children?: ReactNode;
  /** A 20px icon on a tile. Panel links only. */
  icon?: ReactNode;
  /** A line of help under the title. Panel links only. */
  description?: ReactNode;
  /**
   * The link to the current page: it takes the accent and `aria-current="page"`.
   * @default false
   */
  current?: boolean;
  /**
   * Keeps it focusable, without going anywhere.
   * @default false
   */
  disabled?: boolean;
  /**
   * Closes the panel when the link is followed, for routers that stay on the page.
   * @default true
   */
  closeOnClick?: boolean;
}

/** What a disabled link drops, so that it stays one that goes nowhere. */
const off = {
  href: undefined,
  role: 'link',
  'aria-disabled': true,
  tabIndex: 0,
  closeOnClick: false,
} as const;

/** A link: a pill in the bar, a row with an icon and a line of help in a panel. */
export function NavigationMenuLink({
  className,
  icon,
  description,
  current,
  disabled,
  closeOnClick = true,
  onClick,
  render,
  children,
  ...props
}: NavigationMenuLinkProps) {
  const panel = useContext(PanelContext);
  const shared = {
    closeOnClick,
    active: current,
    // A router link would navigate with its own address.
    render: disabled ? undefined : render,
    ...props,
    ...(disabled ? off : null),
    onClick: disabled
      ? (event: Parameters<NonNullable<typeof onClick>>[0]) => event.preventDefault()
      : onClick,
  };

  if (!panel) {
    return (
      <BaseNavigationMenu.Link {...shared} className={cn(pill, 'px-3.5', className)}>
        {children}
      </BaseNavigationMenu.Link>
    );
  }

  return (
    <li className="break-inside-avoid py-0.5">
      <BaseNavigationMenu.Link
        {...shared}
        className={cn(
          'group/link flex cursor-pointer items-center gap-3 rounded-lg p-2',
          'text-text outline-hidden motion-state wrap-anywhere',
          'hover:bg-surface-hover focus-visible:shadow-focus-accent',
          'data-active:bg-accent data-active:text-on-accent data-active:hover:bg-accent-hover',
          'aria-disabled:cursor-not-allowed aria-disabled:bg-transparent aria-disabled:text-disabled-text',
          'aria-disabled:hover:bg-transparent',
          'forced-colors:hover:outline-1 forced-colors:hover:outline-solid',
          'forced-colors:data-active:bg-[Highlight] forced-colors:data-active:text-[HighlightText]',
          'forced-colors:data-active:forced-color-adjust-none',
          'forced-colors:aria-disabled:text-[GrayText]',
          className,
        )}
      >
        {icon ? (
          <span
            aria-hidden
            className={cn(
              'grid size-10 shrink-0 place-items-center rounded-md [&_svg]:size-5',
              'bg-accent-soft text-accent motion-state',
              'group-data-active/link:bg-surface',
              'group-aria-disabled/link:bg-disabled-bg group-aria-disabled/link:text-disabled-text',
              'forced-colors:group-data-active/link:bg-[Canvas] forced-colors:group-data-active/link:text-[CanvasText]',
              'forced-colors:group-aria-disabled/link:text-[GrayText]',
            )}
          >
            {icon}
          </span>
        ) : null}
        <span className="flex min-w-0 flex-col">
          <span className="text-body-md-medium">{children}</span>
          {has(description) ? (
            <span
              className={cn(
                'text-body-xs text-text-muted motion-state group-data-active/link:text-on-accent',
                'group-aria-disabled/link:text-disabled-text',
                'forced-colors:group-data-active/link:text-[HighlightText]',
                'forced-colors:group-aria-disabled/link:text-[GrayText]',
              )}
            >
              {description}
            </span>
          ) : null}
        </span>
      </BaseNavigationMenu.Link>
    </li>
  );
}

export interface NavigationMenuFeatureProps extends Omit<
  BaseNavigationMenu.Link.Props,
  'className'
> {
  className?: string;
  /** The title. */
  children?: ReactNode;
  /** A 20px icon in the round mark. */
  icon?: ReactNode;
  /** The text under the title. */
  description?: ReactNode;
  /** @default true */
  closeOnClick?: boolean;
}

/** The tinted card of a `featured` panel, a link like the rows beside it. */
export function NavigationMenuFeature({
  className,
  icon,
  description,
  closeOnClick = true,
  children,
  ...props
}: NavigationMenuFeatureProps) {
  return (
    // Spans every row of the links; the rows it spans beyond them are empty.
    <li className="col-start-1! row-span-100 row-start-1 py-0.5 max-[32.5rem]:row-auto">
      <BaseNavigationMenu.Link
        closeOnClick={closeOnClick}
        {...props}
        className={cn(
          'flex h-full min-h-44 cursor-pointer flex-col items-start justify-between gap-3 rounded-lg',
          'bg-accent-soft p-4 text-text outline-hidden motion-state wrap-anywhere',
          'hover:bg-accent-soft-hover focus-visible:shadow-focus-accent',
          'forced-colors:border forced-colors:border-[LinkText]',
          className,
        )}
      >
        {icon ? (
          <span
            aria-hidden
            className={cn(
              'grid size-10 shrink-0 place-items-center rounded-full bg-accent text-on-accent',
              '[&_svg]:size-5',
            )}
          >
            {icon}
          </span>
        ) : null}
        <span className="flex min-w-0 flex-col gap-1">
          <span className="text-heading-h5">{children}</span>
          {has(description) ? (
            <span className="text-body-sm text-text-muted">{description}</span>
          ) : null}
        </span>
      </BaseNavigationMenu.Link>
    </li>
  );
}
