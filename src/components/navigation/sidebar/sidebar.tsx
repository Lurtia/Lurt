'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { ChevronLeft, Search } from 'lucide-react';
import {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
  type Ref,
  type RefCallback,
} from 'react';

import { cn } from '../../../lib/cn';
import { rowFocusRing } from '../../../lib/focus-ring';
import { Presence } from '../../../lib/presence';
import { SidebarEntries, SidebarEntryContext, SidebarSection } from './sidebar-entries';
import { useSidebarIndicator } from './use-sidebar-indicator';

interface SidebarContextValue {
  /** The id of the Sidebar, for what controls it. */
  id: string;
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

/** Besides these, takes every prop of an `<aside>`. Name it with `aria-label`. */
export interface SidebarProps extends Omit<ComponentProps<'aside'>, 'defaultValue'> {
  /** Whether the sidebar is an icon rail, when controlled. */
  collapsed?: boolean;
  /**
   * Starts as an icon rail, when uncontrolled.
   * @default false
   */
  defaultCollapsed?: boolean;
  /** Called when a part of the sidebar asks to collapse or expand it. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** The `value` of the active item, when controlled. An empty string marks none. */
  value?: string;
  /** The `value` of the item that starts active, when uncontrolled. */
  defaultValue?: string;
  /** Called with the `value` of an item that is activated and was not active. */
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
  id,
  ...props
}: SidebarProps) {
  const generatedId = useId();
  const [uncontrolledCollapsed, setUncontrolledCollapsed] = useState(defaultCollapsed);
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const collapsed = collapsedProp ?? uncontrolledCollapsed;
  const value = valueProp ?? uncontrolledValue;

  const context: SidebarContextValue = {
    id: id ?? generatedId,
    collapsed,
    value,
    setCollapsed: (next) => {
      if (next === collapsed) return;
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
        id={context.id}
        data-sidebar=""
        data-collapsed={collapsed ? '' : undefined}
        className={cn(
          'relative flex shrink-0 flex-col gap-5 rounded-xl bg-surface-raised p-surface shadow-soft-4 motion-resize',
          // Forced colours drop the shadow, which is all that bounds the sidebar.
          'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-[CanvasText] forced-colors:outline-solid',
          // The rail's hover pills reach over the page.
          // The rail is the 44px of an item and the padding on both sides of it.
          collapsed ? 'z-dropdown w-[calc(--spacing(11)+var(--lurt-gap,--spacing(2))*2)]' : 'w-66',
          className,
        )}
      />
    </SidebarContext.Provider>
  );
}

/** Besides these, takes every prop of a `<div>`. */
export interface SidebarHeaderProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** A letter or logo for the round brand mark. Hidden from screen readers when there is a `title`. */
  mark: ReactNode;
  /** The name of the app or workspace. */
  title?: ReactNode;
  /** A second line under the title. */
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
        collapsed ? 'gap-0 ps-0.5' : 'gap-3 ps-1',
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
          'min-w-0 flex-1 overflow-hidden whitespace-nowrap motion-state',
          collapsed && 'opacity-0',
        )}
      >
        {/* Room for the action, kept in the rail too so the text never jumps. */}
        <span className={cn('flex flex-col gap-0.5', Boolean(action) && 'me-11')}>
          {title ? (
            <span className="overflow-hidden text-[15px] leading-[18px] font-semibold">{title}</span>
          ) : null}
          {subtitle ? (
            <span className="overflow-hidden text-body-xs text-text-muted">{subtitle}</span>
          ) : null}
        </span>
      </span>
      {action ? (
        <span
          className={cn(
            'absolute top-1/2 grid size-8 -translate-y-1/2 place-items-center motion-resize',
            collapsed ? 'end-1.5' : 'end-0',
          )}
        >
          <span
            className={cn(
              'grid place-items-center motion-state',
              swaps &&
                // Scaled only where there is hover: on touch the hidden action
                // keeps its full target over the mark.
                'opacity-0 [@media(hover:hover)]:scale-60 group-hover/header:scale-100 group-hover/header:opacity-100 group-has-[:focus-visible]/header:scale-100 group-has-[:focus-visible]/header:opacity-100',
            )}
          >
            {action}
          </span>
        </span>
      ) : null}
    </div>
  );
}

/**
 * Every prop of a `<button>`, and `render` to use another element or component.
 * `aria-label` defaults to "Toggle sidebar"; replace it to translate it.
 */
export type SidebarTriggerProps = useRender.ComponentProps<'button'>;

/**
 * Collapses the sidebar to its rail and back; `aria-expanded` says which it is.
 * `render` gives it a look, for example
 * `render={<IconButton variant="ghost" aria-label="Toggle sidebar" />}`.
 */
export function SidebarTrigger({ render, ref, className, ...props }: SidebarTriggerProps) {
  const { id, collapsed, setCollapsed } = useSidebarContext();

  return useRender({
    render,
    ref,
    defaultTagName: 'button',
    props: mergeProps<'button'>(
      {
        type: 'button',
        'aria-label': 'Toggle sidebar',
        'aria-expanded': !collapsed,
        'aria-controls': id,
        onClick: () => setCollapsed(!collapsed),
        className: render
          ? className
          : cn(
              'grid size-8 cursor-pointer place-items-center rounded-control text-text-muted outline-hidden',
              'motion-state hover:bg-surface-hover hover:text-text focus-visible:shadow-focus-accent',
              className,
            ),
        children: (
          <span className={cn('grid place-items-center motion-state', collapsed && 'rotate-180')}>
            <ChevronLeft aria-hidden className="size-4 rtl:-scale-x-100" />
          </span>
        ),
      },
      props,
    ),
  });
}

/** Besides these, takes every prop of a `<button>`, and `render`. */
export interface SidebarSearchProps extends Omit<useRender.ComponentProps<'button'>, 'className'> {
  /** Merged with the pill's classes. */
  className?: string;
  /** An 18px icon. @default a magnifier */
  icon?: ReactNode;
}

/**
 * A pill that opens search: a button, or whatever `render` gives it. Its
 * children name it, also in the rail; the default is "Search".
 */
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
        ...(!render && { type: 'button' as const }),
        className: cn(
          'flex h-11 w-full shrink-0 cursor-pointer items-center gap-2.5 overflow-hidden rounded-control',
          'bg-surface-inset text-body-md whitespace-nowrap text-text-muted',
          'motion-resize hover:bg-row-hover hover:text-text',
          rowFocusRing,
          collapsed ? 'ps-3.25 pe-0' : 'px-4',
          'forced-colors:border forced-colors:border-[ButtonText]',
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

/** Every prop of a `<nav>`. It is named "Main"; replace `aria-label` to translate it. */
export type SidebarNavProps = ComponentProps<'nav'>;

/**
 * Holds the groups, and the pill that slides to the active item. Groups added or
 * removed later animate in and out. In a sidebar with a set height that is too
 * short for them they scroll, and the header and account stay.
 */
export function SidebarNav({ className, children, ref, ...props }: SidebarNavProps) {
  const { collapsed } = useSidebarContext();
  const { nav, pill } = useSidebarIndicator();
  const setRefs = useCallback<RefCallback<HTMLElement>>(
    (element) => {
      nav.current = element;
      if (typeof ref === 'function') return ref(element);
      if (ref) ref.current = element;
    },
    [nav, ref],
  );

  return (
    <nav
      aria-label="Main"
      {...props}
      ref={setRefs}
      className={cn(
        'relative flex min-h-0 flex-col gap-5',
        // At least two items stay in view. They have to be at rest, or the floor
        // would be there before they have grown.
        'has-[[data-sidebar-section]:not([data-moving])_li:not([data-moving])~li:not([data-moving])]:min-h-22',
        // Set by useSidebarIndicator. The padding is room for the focus ring.
        'data-scrolls:-mx-surface data-scrolls:-my-1 data-scrolls:scroll-py-1 data-scrolls:px-surface data-scrolls:py-1',
        'data-scrolls:overflow-x-hidden data-scrolls:overflow-y-auto',
        'data-scrolls:[scrollbar-width:none] data-scrolls:[&::-webkit-scrollbar]:hidden',
        // A scroller clips sideways too, so in the rail it is made wide enough
        // for the hover pill, and lets the page through where it has nothing.
        collapsed &&
          'data-scrolls:pointer-events-none data-scrolls:-me-56 data-scrolls:pe-56 data-scrolls:*:pointer-events-auto',
        className,
      )}
    >
      <span
        aria-hidden
        ref={pill}
        data-hidden=""
        className="motion-indicator rounded-control bg-accent forced-colors:bg-[Highlight] forced-colors:forced-color-adjust-none"
      />
      <SidebarEntries>
        {Children.map(children, (child) =>
          isValidElement(child) ? <SidebarSection>{child}</SidebarSection> : child,
        )}
      </SidebarEntries>
    </nav>
  );
}

/** Besides these, takes every prop of a `<div>`. */
export interface SidebarGroupProps extends ComponentProps<'div'> {
  /** An overline above the items, which also names their list. It folds away in the rail. */
  label?: ReactNode;
}

/** A list of SidebarItems. Items added or removed later animate in and out. */
export function SidebarGroup({ label, className, children, ...props }: SidebarGroupProps) {
  const { collapsed } = useSidebarContext();
  const id = useId();

  return (
    <div {...props} className={cn('flex flex-col', className)}>
      <Presence present={Boolean(label)}>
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
      </Presence>
      <ul aria-labelledby={label ? id : undefined} className="flex flex-col gap-1">
        <SidebarEntries>{children}</SidebarEntries>
      </ul>
    </div>
  );
}

/** Besides these, takes every prop of an `<a>`; they reach the link or button, not its `li`. */
export interface SidebarItemProps extends Omit<useRender.ComponentProps<'a'>, 'className'> {
  /** Merged with the classes of the link or button. */
  className?: string;
  /** A 20px icon. */
  icon: ReactNode;
  /** A badge after the label, shown in the rail while the item is hovered or focused. */
  badge?: ReactNode;
  /** Matches the Sidebar's `value`. @default `href`, else the label */
  value?: string;
  /**
   * Renders a disabled button, also when there is an `href` or `render`.
   * @default false
   */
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
  const entry = useContext(SidebarEntryContext);
  const id = useId();
  const key = value ?? href ?? (typeof children === 'string' ? children : id);
  const active = selected === key;
  const tag = href !== undefined && !disabled ? 'a' : 'button';
  const hasBadge = badge !== undefined && badge !== null && badge !== false;
  // On the accent fill forced colours need their own pair, on the text itself or
  // Chromium paints a backplate behind it.
  const onFill =
    active && 'forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none';

  const item = useRender({
    render: disabled ? undefined : render,
    ref,
    defaultTagName: tag,
    props: mergeProps<'a'>(
      {
        ...(tag === 'a' ? { href } : { type: 'button', disabled }),
        'aria-current': active ? 'page' : undefined,
        onClick: (event: MouseEvent<HTMLAnchorElement>) => {
          // A link opened in another tab leaves this page current.
          const link = event.currentTarget;
          const elsewhere =
            link.tagName === 'A' &&
            (link.target === '_blank' ||
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey);
          if (!elsewhere) select(key);
        },
        className: cn(
          'absolute start-0 top-0 flex h-11 cursor-pointer items-center gap-3 rounded-control text-start',
          'text-label-md whitespace-nowrap select-none',
          'motion-rail-item',
          rowFocusRing,
          // One width rule for both states, so that reversing halfway has nothing
          // to snap to: only the limit changes, and it is transitioned.
          'w-max min-w-full',
          collapsed ? 'max-w-60 ps-3 pe-0' : 'max-w-full ps-4 pe-2.5',
          // Under reduced motion nothing resizes: the rail takes its width at
          // once, and the fading label must not stay behind over the page.
          collapsed &&
            'motion-reduce:not-hover:not-focus-visible:max-w-full motion-reduce:not-hover:not-focus-visible:overflow-hidden',
          collapsed &&
            !disabled && [
              'hover:z-10 hover:pe-4 hover:shadow-float-label focus-visible:z-10 focus-visible:pe-4',
              // The edge of the hover pill, where forced colours drop its shadow.
              'forced-colors:after:absolute forced-colors:after:inset-0 forced-colors:after:rounded-[inherit]',
              'forced-colors:after:border-[CanvasText] forced-colors:hover:after:border',
            ],
          disabled && 'cursor-not-allowed',
          active
            ? [
                // The pill of the nav is the fill; this one covers until it is
                // measured (server rendering), and while the item leaves.
                'text-on-accent not-in-data-sidebar-pill:bg-accent in-data-ending-style:bg-accent',
                'forced-colors:not-in-data-sidebar-pill:bg-[Highlight]',
                collapsed &&
                  !disabled && [
                    'hover:bg-accent focus-visible:bg-accent',
                    'forced-colors:hover:bg-[Highlight] forced-colors:focus-visible:bg-[Highlight]',
                  ],
              ]
            : disabled
              ? 'text-disabled-text'
              : cn(
                  'text-text-muted hover:bg-surface-hover hover:text-text active:bg-surface-pressed',
                  collapsed && 'focus-visible:bg-surface-hover focus-visible:text-text',
                ),
          className,
        ),
        children: (
          <>
            <span
              aria-hidden
              className={cn('grid size-5 shrink-0 place-items-center [&_svg]:size-5', onFill)}
            >
              {icon}
            </span>
            <span
              // Grows in both states: dropping it for the rail would move the
              // badge to the label in one frame.
              className={cn('min-w-0 flex-auto motion-rail-label', onFill)}
              data-collapsed={collapsed ? '' : undefined}
            >
              {/* As tall as a badge, so the box does not shrink when it goes. */}
              <span className="flex h-6 items-center">
                {/* Clipped, not truncated: an ellipsis would show while the width changes. */}
                <span className="flex-1 overflow-hidden">{children}</span>
                <Presence present={hasBadge}>
                  <span className="motion-item shrink-0">
                    <span className="flex ps-3 forced-colors:forced-color-adjust-auto">{badge}</span>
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
    <li
      ref={entry?.ref as Ref<HTMLLIElement> | undefined}
      data-active={active ? '' : undefined}
      data-moving={entry?.moving ? '' : undefined}
      data-starting-style={entry?.status === 'starting' ? '' : undefined}
      data-ending-style={entry?.status === 'ending' ? '' : undefined}
      className="relative h-11 shrink-0 motion-sidebar-entry"
    >
      {item}
    </li>
  );
}

/** Besides these, takes every prop of a `<div>`. */
export interface SidebarAccountProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** A 40px avatar. */
  avatar: ReactNode;
  /** Who is signed in. */
  name: ReactNode;
  /** A second line under the name. */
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
  const actionRef = useRef<HTMLSpanElement>(null);
  const hidden = collapsed || !action;

  // The rail hides the action, and it can be taken away. If it had focus, pass
  // it to the control before it rather than let it drop to the page.
  useLayoutEffect(() => {
    const element = actionRef.current;
    if (!hidden || !element?.contains(document.activeElement)) return;
    const before = [
      ...(element
        .closest('[data-sidebar]')
        ?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)') ?? []),
    ].filter(
      (control) => element.compareDocumentPosition(control) === Node.DOCUMENT_POSITION_PRECEDING,
    );
    before.at(-1)?.focus();
  }, [hidden]);

  return (
    <div
      {...props}
      className={cn(
        'mt-auto flex shrink-0 items-center overflow-hidden motion-resize',
        collapsed
          ? 'h-11 gap-0 rounded-control-lg bg-transparent ps-0.5 pe-0'
          : 'h-16 gap-3 rounded-lg bg-surface-inset ps-3 pe-2',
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
        {email ? (
          <span className="overflow-hidden text-body-xs text-text-muted">{email}</span>
        ) : null}
      </span>
      <Presence present={Boolean(action)}>
        <span
          ref={actionRef}
          className="motion-item shrink-0"
          data-collapsed={collapsed ? '' : undefined}
        >
          <span className="flex">{action}</span>
        </span>
      </Presence>
    </div>
  );
}
