'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { ChevronLeft, Search } from 'lucide-react';
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { useIndicator } from '../../../lib/use-indicator';

interface SidebarContextValue {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  value: string | undefined;
  select: (value: string) => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

function useSidebarContext() {
  const context = useContext(SidebarContext);
  if (!context) throw new Error('Sidebar parts must be inside <Sidebar>.');
  return context;
}

/** Whether the surrounding Sidebar is an icon rail, and a way to change that. */
export function useSidebar() {
  const { collapsed, setCollapsed } = useSidebarContext();
  return { collapsed, setCollapsed };
}

export interface SidebarProps extends Omit<ComponentProps<'aside'>, 'defaultValue'> {
  /** The icon rail, when controlled. */
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** The `value` of the active item, when controlled. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export function Sidebar({
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  value: valueProp,
  defaultValue,
  onValueChange,
  className,
  ...props
}: SidebarProps) {
  const [uncontrolledCollapsed, setUncontrolledCollapsed] = useState(defaultCollapsed);
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const collapsed = collapsedProp ?? uncontrolledCollapsed;
  const value = valueProp ?? uncontrolledValue;

  const context: SidebarContextValue = {
    collapsed,
    value,
    setCollapsed: (next) => {
      if (collapsedProp === undefined) setUncontrolledCollapsed(next);
      onCollapsedChange?.(next);
    },
    select: (next) => {
      if (next === value) return;
      if (valueProp === undefined) setUncontrolledValue(next);
      onValueChange?.(next);
    },
  };

  return (
    <SidebarContext.Provider value={context}>
      <aside
        {...props}
        data-collapsed={collapsed ? '' : undefined}
        className={cn(
          'relative flex shrink-0 flex-col gap-5 rounded-2xl bg-surface-raised p-3 shadow-soft-4 motion-resize',
          // The rail's hover pills reach over the page.
          collapsed ? 'z-dropdown w-17' : 'w-66',
          className,
        )}
      />
    </SidebarContext.Provider>
  );
}

export interface SidebarHeaderProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** A letter or logo for the round brand mark. */
  mark: ReactNode;
  title?: ReactNode;
  subtitle?: ReactNode;
  /** Usually a `SidebarTrigger`. In the rail it shows over the mark on hover. */
  action?: ReactNode;
}

export function SidebarHeader({
  mark,
  title,
  subtitle,
  action,
  className,
  ...props
}: SidebarHeaderProps) {
  const { collapsed } = useSidebarContext();
  const swaps = collapsed && Boolean(action);

  return (
    <div
      {...props}
      className={cn(
        'group/header relative flex h-10 shrink-0 items-center motion-resize',
        collapsed ? 'gap-0 pl-0.5' : 'gap-3 pl-1',
        className,
      )}
    >
      <span
        aria-hidden={title ? true : undefined}
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-full bg-accent text-on-accent',
          'text-[17px] leading-[21px] font-semibold motion-state [&_svg]:size-5',
          swaps &&
            'group-hover/header:scale-60 group-hover/header:opacity-0 group-has-[:focus-visible]/header:scale-60 group-has-[:focus-visible]/header:opacity-0',
        )}
      >
        {mark}
      </span>
      <span
        className={cn(
          'flex min-w-0 flex-1 flex-col gap-0.5 overflow-hidden whitespace-nowrap motion-state',
          collapsed ? 'opacity-0' : action && 'pr-11',
        )}
      >
        <span className="overflow-hidden text-[15px] leading-[18px] font-semibold">{title}</span>
        <span className="overflow-hidden text-body-xs text-text-muted">{subtitle}</span>
      </span>
      {action ? (
        <span
          className={cn(
            'absolute top-1/2 grid size-8 -translate-y-1/2 place-items-center motion-resize',
            collapsed ? 'right-1.5' : 'right-0',
          )}
        >
          <span
            className={cn(
              'grid place-items-center motion-state',
              swaps &&
                'scale-60 opacity-0 group-hover/header:scale-100 group-hover/header:opacity-100 group-has-[:focus-visible]/header:scale-100 group-has-[:focus-visible]/header:opacity-100',
            )}
          >
            {action}
          </span>
        </span>
      ) : null}
    </div>
  );
}

export type SidebarTriggerProps = useRender.ComponentProps<'button'>;

/**
 * Collapses the sidebar to its rail and back. `render` gives it a look, for
 * example `render={<IconButton variant="ghost" aria-label="Toggle sidebar" />}`.
 */
export function SidebarTrigger({ render, ref, className, ...props }: SidebarTriggerProps) {
  const { collapsed, setCollapsed } = useSidebarContext();

  return useRender({
    render,
    ref,
    defaultTagName: 'button',
    props: mergeProps<'button'>(
      {
        type: 'button',
        'aria-label': collapsed ? 'Expand sidebar' : 'Collapse sidebar',
        'aria-expanded': !collapsed,
        onClick: () => setCollapsed(!collapsed),
        className: render
          ? className
          : cn(
              'grid size-8 cursor-pointer place-items-center rounded-full text-text-muted outline-hidden',
              'motion-state hover:bg-surface-hover hover:text-text focus-visible:shadow-focus-accent',
              className,
            ),
        children: (
          <span className={cn('grid place-items-center motion-state', collapsed && 'rotate-180')}>
            <ChevronLeft className="size-4" />
          </span>
        ),
      },
      props,
    ),
  });
}

export interface SidebarSearchProps extends Omit<useRender.ComponentProps<'button'>, 'className'> {
  className?: string;
  /** An 18px icon. @default a magnifier */
  icon?: ReactNode;
}

/** A pill that opens search: a button, or whatever `render` gives it. */
export function SidebarSearch({
  render,
  ref,
  className,
  icon = <Search />,
  children = 'Search',
  ...props
}: SidebarSearchProps) {
  const { collapsed } = useSidebarContext();

  return useRender({
    render,
    ref,
    defaultTagName: 'button',
    props: mergeProps<'button'>(
      {
        type: 'button',
        className: cn(
          'flex h-11 w-full shrink-0 cursor-pointer items-center gap-2.5 overflow-hidden rounded-full',
          'bg-surface-inset text-body-md whitespace-nowrap text-text-muted outline-hidden',
          'motion-resize hover:bg-row-hover hover:text-text focus-visible:shadow-focus-accent',
          collapsed ? 'pr-0 pl-[13px]' : 'px-4',
          className,
        ),
        children: (
          <>
            <span aria-hidden className="grid size-4.5 shrink-0 place-items-center [&_svg]:size-4.5">
              {icon}
            </span>
            <span className={cn('min-w-0 overflow-hidden motion-state', collapsed && 'opacity-0')}>
              {children}
            </span>
          </>
        ),
      },
      props,
    ),
  });
}

export type SidebarNavProps = ComponentProps<'nav'>;

/** Holds the groups, and the pill that slides to the active item. */
export function SidebarNav({ className, children, ...props }: SidebarNavProps) {
  const { collapsed } = useSidebarContext();
  const { ref, style, hidden } = useIndicator<HTMLElement>('li[data-active]');

  // While the sidebar changes size the items move every frame, and the pill
  // must stay on its item rather than ease after it.
  const [resizing, setResizing] = useState(false);
  const [previous, setPrevious] = useState(collapsed);
  if (previous !== collapsed) {
    setPrevious(collapsed);
    setResizing(true);
  }
  useEffect(() => {
    if (!resizing) return;
    const timer = setTimeout(() => setResizing(false), 300);
    return () => clearTimeout(timer);
  }, [resizing, collapsed]);

  return (
    <nav
      aria-label="Main"
      {...props}
      ref={ref}
      className={cn('relative flex flex-col gap-5', className)}
    >
      {style ? (
        <span
          aria-hidden
          className="motion-indicator rounded-full bg-accent"
          style={resizing ? { ...style, transitionProperty: 'opacity' } : style}
          data-hidden={hidden || undefined}
        />
      ) : null}
      {children}
    </nav>
  );
}

export interface SidebarGroupProps extends ComponentProps<'div'> {
  /** An overline above the items; it folds away in the rail. */
  label?: ReactNode;
}

export function SidebarGroup({ label, className, children, ...props }: SidebarGroupProps) {
  const { collapsed } = useSidebarContext();
  const id = useId();

  return (
    <div {...props} className={cn('flex flex-col', className)}>
      {label ? (
        <div className="motion-fold" data-collapsed={collapsed ? '' : undefined}>
          <div>
            <div
              id={id}
              className="px-4 pb-2.5 text-overline-sm leading-[13px] whitespace-nowrap text-text-subtle uppercase"
            >
              {label}
            </div>
          </div>
        </div>
      ) : null}
      <ul aria-labelledby={label ? id : undefined} className="flex flex-col gap-1">
        {children}
      </ul>
    </div>
  );
}

export interface SidebarItemProps extends Omit<useRender.ComponentProps<'a'>, 'className'> {
  className?: string;
  /** A 20px icon. */
  icon: ReactNode;
  /** A badge after the label, hidden in the rail until hover. */
  badge?: ReactNode;
  /** Matches the Sidebar's `value`. @default `href`, else the label */
  value?: string;
  disabled?: boolean;
}

/** A link with `href`, otherwise a button. `render` swaps in a router link. */
export function SidebarItem({
  className,
  render,
  ref,
  href,
  icon,
  badge,
  value,
  disabled = false,
  children,
  ...props
}: SidebarItemProps) {
  const { collapsed, value: selected, select } = useSidebarContext();
  const id = useId();
  const key = value ?? href ?? (typeof children === 'string' ? children : id);
  const active = selected === key;
  const tag = href !== undefined && !disabled ? 'a' : 'button';
  const hasBadge = badge !== undefined && badge !== null && badge !== false;

  const item = useRender({
    render: disabled ? undefined : render,
    ref,
    defaultTagName: tag,
    props: mergeProps<'a'>(
      {
        ...(tag === 'a' ? { href } : { type: 'button', disabled }),
        'aria-current': active ? 'page' : undefined,
        onClick: () => select(key),
        className: cn(
          'absolute top-0 left-0 flex h-11 cursor-pointer items-center gap-3 rounded-full text-left',
          'text-label-md whitespace-nowrap outline-hidden select-none',
          'motion-rail-item focus-visible:shadow-focus-accent',
          collapsed ? 'w-max min-w-full pr-0 pl-3' : 'w-full pr-2.5 pl-4',
          collapsed &&
            !disabled &&
            'hover:z-10 hover:pr-4 hover:shadow-float-label focus-visible:z-10 focus-visible:pr-4',
          disabled
            ? 'cursor-not-allowed text-disabled-text'
            : active
              ? cn('text-on-accent', collapsed && 'hover:bg-accent focus-visible:bg-accent')
              : cn(
                  'text-text-muted hover:bg-surface-hover hover:text-text active:bg-surface-pressed',
                  collapsed && 'focus-visible:bg-surface-hover focus-visible:text-text',
                ),
          className,
        ),
        children: (
          <>
            <span aria-hidden className="grid size-5 shrink-0 place-items-center [&_svg]:size-5">
              {icon}
            </span>
            <span
              className={cn('motion-rail-label', !collapsed && 'flex-1')}
              data-collapsed={collapsed ? '' : undefined}
            >
              <span className="flex items-center">
                {/* Clipped, not truncated: an ellipsis would show while the width changes. */}
                <span className="flex-1 overflow-hidden">{children}</span>
                <Presence present={hasBadge}>
                  <span className="motion-item shrink-0">
                    <span className="flex pl-3">{badge}</span>
                  </span>
                </Presence>
              </span>
            </span>
          </>
        ),
        ...(!disabled && { 'data-rail-item': '' }),
      },
      { ...props, ...(disabled && { onClick: undefined }) },
    ),
  });

  return (
    <li data-active={active ? '' : undefined} className="relative h-11 shrink-0">
      {item}
    </li>
  );
}

export interface SidebarAccountProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** A 40px avatar. */
  avatar: ReactNode;
  name: ReactNode;
  email?: ReactNode;
  /** A 32px icon button, such as sign out. Hidden in the rail. */
  action?: ReactNode;
}

export function SidebarAccount({
  avatar,
  name,
  email,
  action,
  className,
  ...props
}: SidebarAccountProps) {
  const { collapsed } = useSidebarContext();

  return (
    <div
      {...props}
      className={cn(
        'mt-auto flex shrink-0 items-center overflow-hidden motion-resize',
        collapsed
          ? 'h-11 gap-0 rounded-[22px] bg-transparent pr-0 pl-0.5'
          : 'h-16 gap-3 rounded-[20px] bg-surface-inset pr-2 pl-3',
        className,
      )}
    >
      <span className="flex shrink-0">{avatar}</span>
      <span
        className={cn(
          'flex min-w-0 flex-1 flex-col gap-0.5 whitespace-nowrap motion-state',
          collapsed && 'opacity-0',
        )}
      >
        <span className="overflow-hidden text-body-sm-semibold">{name}</span>
        <span className="overflow-hidden text-body-xs text-text-muted">{email}</span>
      </span>
      {action ? (
        <span className="motion-item shrink-0" data-collapsed={collapsed ? '' : undefined}>
          <span className="flex">{action}</span>
        </span>
      ) : null}
    </div>
  );
}
