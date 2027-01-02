'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { ChevronDown, ChevronLeft, Search } from 'lucide-react';
import {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
  type RefCallback,
} from 'react';

import { cn } from '../../../lib/cn';
import { rowFocusRing } from '../../../lib/focus-ring';
import { Presence } from '../../../lib/presence';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '../../data/collapsible';
import { useUnavailable } from '../../overlays/tooltip/use-unavailable';
import { SidebarActions, SidebarTrailing, type SidebarActionVisibility } from './sidebar-action';
import {
  closedPanelSelector,
  SidebarBranchContext,
  SidebarGuides,
  SidebarRowContext,
  type SidebarBranchState,
} from './sidebar-branch';
import { unwrapFragments } from './unwrap-fragments';
import {
  SidebarDividersContext,
  SidebarEntries,
  SidebarEntryContext,
  SidebarSection,
} from './sidebar-entries';
import { useSidebarIndicator } from './use-sidebar-indicator';

interface SidebarContextValue {
  /** The id of the Sidebar, for what controls it. */
  id: string;
  mode: SidebarMode;
  setMode: (mode: SidebarMode) => void;
  /** Laid out as a rail; a hidden sidebar keeps the layout it had. */
  collapsed: boolean;
  compact: boolean;
  docked: boolean;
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

/**
 * The mode of the surrounding Sidebar, and whether it is an icon rail (when it
 * is hidden: whether it was one), with a way to change each.
 */
export function useSidebar() {
  const { collapsed, setCollapsed, mode, setMode } = useSidebarContext();
  return { collapsed, setCollapsed, mode, setMode };
}

export type SidebarDensity = 'default' | 'compact';

/** A raised card of its own, or part of the page beside a `SidebarContent`. */
export type SidebarVariant = 'floating' | 'docked';

/** Always shown, icons only, or out of the way. */
export type SidebarMode = 'expanded' | 'rail' | 'hidden';

// The sizes of the rows, read by every part.
const densities: Record<SidebarDensity, string> = {
  default: cn(
    '[--sidebar-row:--spacing(11)] [--sidebar-pad:--spacing(4)] [--sidebar-end:--spacing(2.5)]',
    '[--sidebar-icon:--spacing(5)] [--sidebar-indent:--spacing(5)] [--sidebar-control:--spacing(8)]',
    '[--sidebar-inset:--spacing(1.5)] [--sidebar-group-gap:--spacing(5)] [--entry-gap:--spacing(1)]',
  ),
  compact: cn(
    '[--sidebar-row:--spacing(7.5)] [--sidebar-pad:--spacing(2.5)] [--sidebar-end:--spacing(1.5)]',
    '[--sidebar-icon:--spacing(4)] [--sidebar-indent:--spacing(4)] [--sidebar-control:--spacing(6)]',
    '[--sidebar-inset:--spacing(0.75)] [--sidebar-group-gap:--spacing(3)] [--entry-gap:--spacing(0.5)]',
    // Compact is for a mouse: a finger gets the rows of the default.
    'pointer-coarse:[--sidebar-row:--spacing(11)] pointer-coarse:[--sidebar-control:--spacing(8)]',
  ),
};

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
  /**
   * Which of the three modes it is in, when controlled. It takes precedence over
   * `collapsed`. Pointer hover never changes it.
   */
  mode?: SidebarMode;
  /** The mode it starts in, when uncontrolled. @default from `defaultCollapsed` */
  defaultMode?: SidebarMode;
  /** Called when a part of the sidebar asks for another mode. */
  onModeChange?: (mode: SidebarMode) => void;
  /**
   * `floating` is a raised card. `docked` has no background and belongs to the
   * page: put it in a `SidebarLayout`, before a `SidebarContent`. Its rail keeps
   * open branches open.
   * @default 'floating'
   */
  variant?: SidebarVariant;
  /** The `value` of the active item, when controlled. An empty string marks none. */
  value?: string;
  /** The `value` of the item that starts active, when uncontrolled. */
  defaultValue?: string;
  /** Called with the `value` of an item that is activated and was not active. */
  onValueChange?: (value: string) => void;
  /**
   * How tall the rows are: 44px, or 30px for a dense app.
   * @default 'default'
   */
  density?: SidebarDensity;
}

export function Sidebar({
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  mode: modeProp,
  defaultMode,
  onModeChange,
  variant = 'floating',
  value: valueProp,
  defaultValue,
  onValueChange,
  density = 'default',
  className,
  id,
  ref,
  ...props
}: SidebarProps) {
  const generatedId = useId();
  const [uncontrolledMode, setUncontrolledMode] = useState<SidebarMode>(
    defaultMode ?? (defaultCollapsed ? 'rail' : 'expanded'),
  );
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const mode =
    modeProp ??
    (collapsedProp === undefined ? uncontrolledMode : collapsedProp ? 'rail' : 'expanded');
  const value = valueProp ?? uncontrolledValue;
  const docked = variant === 'docked';

  // Hidden, it keeps the layout it had, so that nothing in it changes on its way.
  const [shownMode, setShownMode] = useState(mode === 'rail' ? 'rail' : 'expanded');
  if (mode !== 'hidden' && mode !== shownMode) setShownMode(mode);
  const collapsed = (mode === 'hidden' ? shownMode : mode) === 'rail';

  const setMode = (next: SidebarMode) => {
    if (next === mode) return;
    if (modeProp === undefined && collapsedProp === undefined) setUncontrolledMode(next);
    onModeChange?.(next);
    if (next !== 'hidden' && (next === 'rail') !== collapsed) onCollapsedChange?.(next === 'rail');
  };

  const aside = useRef<HTMLElement | null>(null);
  const setRefs = useCallback<RefCallback<HTMLElement>>(
    (element) => {
      aside.current = element;
      if (typeof ref === 'function') return ref(element);
      if (ref) ref.current = element;
    },
    [ref],
  );
  // Out of the way it takes no focus and no pointer, on its way there too.
  useLayoutEffect(() => {
    const element = aside.current;
    if (!element) return;
    const hidden = mode === 'hidden';
    if (hidden && element.contains(document.activeElement)) {
      element.parentElement?.querySelector<HTMLElement>(':scope > [data-sidebar-content]')?.focus();
    }
    element.inert = hidden;
  }, [mode]);

  const context: SidebarContextValue = {
    id: id ?? generatedId,
    mode,
    setMode,
    collapsed,
    compact: density === 'compact',
    docked,
    value,
    setCollapsed: (next) => setMode(next ? 'rail' : 'expanded'),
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
        ref={setRefs}
        id={context.id}
        data-sidebar=""
        data-collapsed={collapsed ? '' : undefined}
        data-density={density}
        data-mode={mode}
        data-variant={variant}
        className={cn(
          'relative flex w-(--sidebar-width) shrink-0 flex-col gap-(--sidebar-group-gap) motion-sidebar',
          densities[density],
          docked
            ? [
                'p-3',
                // The design's gap; a compact sidebar has its own.
                density === 'default' && '[--sidebar-group-gap:--spacing(4)]',
                collapsed
                  ? 'ms-1 [--sidebar-start:--spacing(1)] [--sidebar-width:--spacing(17)]'
                  : 'z-0 [--sidebar-width:--spacing(60)]',
              ]
            : [
                'rounded-xl bg-surface-raised p-surface shadow-soft-4',
                // Forced colours drop the shadow, which is all that bounds the sidebar.
                'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-[CanvasText] forced-colors:outline-solid',
                // The rail is the 44px of an item and the padding on both sides of it.
                collapsed
                  ? '[--sidebar-width:calc(--spacing(11)+var(--lurt-gap,--spacing(2))*2)]'
                  : '[--sidebar-width:--spacing(66)]',
              ],
          // The rail's hover pills reach over the page.
          collapsed && 'z-dropdown',
          mode === 'hidden' &&
            'invisible z-0 me-[calc(-1*(var(--sidebar-width)+var(--sidebar-start,0px)))] opacity-0',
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
  description?: ReactNode;
  /** Usually a `SidebarTrigger`. In the rail it shows over the mark on hover. */
  action?: ReactNode;
}

export function SidebarHeader({
  mark,
  title,
  description,
  action,
  className,
  ...props
}: SidebarHeaderProps) {
  const { collapsed, docked } = useSidebarContext();
  const swaps = collapsed && Boolean(action);

  return (
    <div
      {...props}
      className={cn(
        'group/header relative flex h-10 shrink-0 items-center motion-resize',
        collapsed ? 'gap-0 ps-0.5' : cn('gap-3', docked ? 'ps-0.5' : 'ps-1'),
        className,
      )}
    >
      <span
        aria-hidden={title ? true : undefined}
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-full bg-accent text-on-accent',
          'text-[17px] leading-[21px] font-semibold motion-state [&_svg]:size-5',
          swaps &&
            // Where nothing can hover, the action is there to be seen instead.
            'group-hover/header:scale-60 group-hover/header:opacity-0 group-has-[:focus-visible]/header:scale-60 group-has-[:focus-visible]/header:opacity-0 [@media(hover:none)]:scale-60 [@media(hover:none)]:opacity-0',
        )}
      >
        {mark}
      </span>
      <span
        className={cn(
          'min-w-0 flex-1 overflow-hidden whitespace-nowrap motion-inherited',
          collapsed && 'opacity-0',
        )}
      >
        {/* Room for the action, kept in the rail too so the text never jumps. */}
        <span className={cn('flex flex-col gap-0.5', Boolean(action) && 'me-11')}>
          {title ? (
            <span className="overflow-hidden text-[15px] leading-[18px] font-semibold">
              {title}
            </span>
          ) : null}
          {description ? (
            <span className="overflow-hidden text-body-xs text-text-muted">{description}</span>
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
              'grid place-items-center motion-inherited',
              swaps &&
                // Hidden only where there is hover to bring it out, so on touch it
                // is seen, and keeps its full target.
                '[@media(hover:hover)]:scale-60 [@media(hover:hover)]:opacity-0 group-hover/header:scale-100 group-hover/header:opacity-100 group-has-[:focus-visible]/header:scale-100 group-has-[:focus-visible]/header:opacity-100',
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
 * Collapses the sidebar to its rail and back, and brings a hidden one back in
 * full; `aria-expanded` says whether it is.
 * `render` gives it a look, for example
 * `render={<IconButton variant="ghost" aria-label="Toggle sidebar" />}`.
 */
export function SidebarTrigger({ render, ref, className, ...props }: SidebarTriggerProps) {
  const { id, mode, collapsed, setMode } = useSidebarContext();

  return useRender({
    render,
    ref,
    defaultTagName: 'button',
    props: mergeProps<'button'>(
      {
        type: 'button',
        'aria-label': 'Toggle sidebar',
        'aria-expanded': mode === 'expanded',
        'aria-controls': id,
        onClick: () => setMode(mode === 'expanded' ? 'rail' : 'expanded'),
        className: render
          ? className
          : cn(
              'relative grid size-8 cursor-pointer place-items-center rounded-control text-text-muted outline-hidden touch-target',
              'motion-state hover:bg-surface-hover hover:text-text focus-visible:shadow-focus-accent',
              className,
            ),
        children: (
          <span
            className={cn('grid place-items-center motion-inherited', collapsed && 'rotate-180')}
          >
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
  const { collapsed, compact } = useSidebarContext();

  return useRender({
    render,
    ref,
    defaultTagName: 'button',
    props: mergeProps<'button'>(
      {
        ...(!render && { type: 'button' as const }),
        className: cn(
          'flex h-(--sidebar-row) w-full shrink-0 cursor-pointer items-center gap-2.5 overflow-hidden rounded-control',
          'bg-surface-inset text-body-md whitespace-nowrap text-text-muted',
          compact && 'gap-2 text-body-sm',
          'motion-resize-tinted hover:bg-row-hover hover:text-text',
          rowFocusRing,
          collapsed ? 'ps-3.25 pe-0' : 'px-4',
          'forced-colors:border forced-colors:border-[ButtonText]',
          className,
        ),
        children: (
          <>
            <span
              aria-hidden
              className="grid size-4.5 shrink-0 place-items-center [&_svg]:size-4.5"
            >
              {icon}
            </span>
            <span
              className={cn('min-w-0 overflow-hidden motion-inherited', collapsed && 'opacity-0')}
            >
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
export interface SidebarNavProps extends ComponentProps<'nav'> {
  /**
   * Draws a line between the groups, in the middle of the space between them. A
   * docked rail then marks a group with its `mark` alone.
   * @default false
   */
  dividers?: boolean;
}

/**
 * Holds the groups, and the pill that slides to the active item. Groups added or
 * removed later animate in and out. In a sidebar with a set height that is too
 * short for them they scroll, and the header and account stay.
 */
export function SidebarNav({
  dividers = false,
  className,
  children,
  ref,
  ...props
}: SidebarNavProps) {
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
        'relative flex min-h-0 flex-col gap-(--sidebar-group-gap) motion-sidebar-gap',
        // At least two items stay in view. They have to be at rest, or the floor
        // would be there before they have grown.
        'has-[[data-sidebar-section]:not([data-moving])_li:not([data-moving])~li:not([data-moving])]:min-h-[calc(2*var(--sidebar-row))]',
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
      <SidebarDividersContext value={dividers}>
        <SidebarEntries>
          {Children.map(children, (child) =>
            isValidElement(child) ? <SidebarSection>{child}</SidebarSection> : child,
          )}
        </SidebarEntries>
      </SidebarDividersContext>
    </nav>
  );
}

/**
 * How the heading of a group looks: a small uppercase overline, as in the
 * design, or a title in sentence case.
 */
export type SidebarGroupLabelVariant = 'overline' | 'title';

/** Besides these, takes every prop of a `<div>`. */
export interface SidebarGroupProps extends ComponentProps<'div'> {
  /**
   * A heading above the items, which also names their list. In the rail it folds
   * away, unless there is a `mark`; a docked sidebar draws a short line.
   */
  label?: ReactNode;
  /** The look of `label`. @default 'overline' */
  labelVariant?: SidebarGroupLabelVariant;
  /**
   * Merged with the classes of the text of `label`, to restyle it; a conflicting
   * class wins over the built-in one. The header is as tall as the text needs.
   */
  labelClassName?: string;
  /** A few letters or a small icon in place of `label` in the rail, such as `WEB`. */
  mark?: ReactNode;
  /**
   * Buttons at the end of the header, such as a `SidebarAction`. They fold away
   * with it in the rail.
   */
  action?: ReactNode;
  /**
   * Whether `action` shows at rest, or only while the header is hovered or holds
   * focus. On a touch screen it always shows.
   * @default 'always'
   */
  actionVisibility?: SidebarActionVisibility;
}

/** A list of SidebarItems. Items added or removed later animate in and out. */
export function SidebarGroup({
  label,
  labelVariant = 'overline',
  labelClassName,
  mark,
  action,
  actionVisibility = 'always',
  className,
  children,
  ...props
}: SidebarGroupProps) {
  const { collapsed, compact, docked } = useSidebarContext();
  const dividers = useContext(SidebarDividersContext);
  const id = useId();
  // What the header shows in the rail, where its label has no room.
  const railMark =
    mark !== undefined && mark !== null && mark !== false ? (
      mark
    ) : docked && !dividers ? (
      <span className="h-0.5 w-5 rounded-full bg-neutral-soft forced-colors:bg-[CanvasText]" />
    ) : null;
  const hasAction = action !== undefined && action !== null && action !== false;
  const header = useRef<HTMLDivElement>(null);
  // For an action with focus that goes, or folds away with the header in the
  // rail: to the first item with it, not to the page.
  const focusFirst = useCallback(() => {
    header.current
      ?.closest('[data-sidebar-group]')
      ?.querySelector<HTMLElement>('[data-sidebar-row] > :is(a, button:not(:disabled))')
      ?.focus();
  }, []);
  // The header as a whole goes, with no action left to say so.
  useLayoutEffect(() => {
    if (label || hasAction || !header.current?.contains(document.activeElement)) return;
    focusFirst();
  }, [label, hasAction, focusFirst]);

  // On the page, where the subtle text falls short of the contrast it needs.
  const overline = docked ? 'text-text-muted' : 'text-text-subtle';

  return (
    <div {...props} data-sidebar-group="" className={cn('flex flex-col', className)}>
      <Presence present={Boolean(label) || hasAction}>
        <div
          className="motion-fold motion-fold-bleed"
          data-collapsed={collapsed && !railMark ? '' : undefined}
        >
          <div>
            <div
              ref={header}
              className={cn(
                // As tall as the label needs, so that a restyled one fits.
                'group/sidebar-row relative flex items-center ps-4 motion-resize',
                compact && 'ps-2.5',
                hasAction
                  ? 'min-h-(--sidebar-row) gap-2 pe-(--sidebar-inset) pb-0'
                  : cn('min-h-[23px] pe-4 pb-2.5', compact && 'min-h-[19px] pe-2.5 pb-1.5'),
              )}
            >
              <div
                id={id}
                className={cn(
                  'min-w-0 flex-1 overflow-hidden whitespace-nowrap motion-state',
                  labelVariant === 'title'
                    ? cn('text-body-sm-semibold text-text', compact && 'text-body-xs-semibold')
                    : cn('text-overline-sm leading-[13px] uppercase', overline),
                  // One after the other: the two would read as one word.
                  collapsed ? 'opacity-0' : railMark && 'delay-(--lurt-duration-quick)',
                  labelClassName,
                )}
              >
                {label}
              </div>
              {railMark ? (
                // Where the middle of the rail will be, so it only has to fade in.
                <span
                  aria-hidden
                  data-sidebar-group-mark=""
                  className={cn(
                    'pointer-events-none absolute start-0 top-0 flex w-11 items-center justify-center',
                    'text-overline-sm leading-[13px] whitespace-nowrap uppercase motion-state [&_svg]:size-3.5',
                    overline,
                    // Level with the label, above the padding under it.
                    hasAction ? 'bottom-0' : cn('bottom-2.5', compact && 'bottom-1.5'),
                    collapsed ? 'delay-(--lurt-duration-quick)' : 'opacity-0',
                  )}
                >
                  {railMark}
                </span>
              ) : null}
              {/* No height of its own: an action that is leaving would hold the
                  header up until it is gone, and then let it drop. */}
              <span className="flex h-0 shrink-0 items-center">
                <SidebarActions
                  present={hasAction && !collapsed}
                  visibility={actionVisibility}
                  onLeavingWithFocus={focusFirst}
                >
                  {action}
                </SidebarActions>
              </span>
            </div>
          </div>
        </div>
      </Presence>
      <ul
        aria-labelledby={label ? id : undefined}
        className="flex flex-col gap-(--entry-gap) motion-sidebar-gap"
      >
        <SidebarEntries>{children}</SidebarEntries>
      </ul>
    </div>
  );
}

const iconBox = cn(
  'grid size-(--sidebar-icon) shrink-0 place-items-center justify-center motion-resize',
  '[&_svg]:size-(--sidebar-icon) [&_svg]:motion-resize',
);

// Drawn from an attribute when made up here, so that it is not part of any text.
const shortMark =
  'text-[10px] leading-none font-semibold whitespace-nowrap uppercase before:content-[attr(data-sidebar-initials)]';

/** The first letters of the first two words, or of the only one. */
function initials(label: ReactNode) {
  if (typeof label !== 'string') return undefined;
  const words = label.trim().split(/\s+/);
  const [first = '', second] = words;
  return second
    ? `${Array.from(first)[0]}${Array.from(second)[0]}`
    : Array.from(first).slice(0, 2).join('');
}

/** Besides these, takes every prop of an `<a>`; they reach the link or button, not its `li`. */
export interface SidebarItemProps extends Omit<useRender.ComponentProps<'a'>, 'className'> {
  /** Merged with the classes of the link or button. */
  className?: string;
  /**
   * A 20px icon, or a mark of up to three letters, such as `"IOS"`. It is all a
   * rail shows. Without one the label starts where the icon would be, and the
   * rail shows the initials of the label.
   */
  icon?: ReactNode;
  /** A badge after the label, shown in the rail while the item is hovered or focused. */
  badge?: ReactNode;
  /**
   * Buttons at the end of the row, beside the link and not inside it, such as a
   * `SidebarAction` that opens a menu. The rail shows none.
   */
  action?: ReactNode;
  /**
   * Whether `action` shows at rest, or only while the row is hovered or holds
   * focus. On a touch screen it always shows.
   * @default 'always'
   */
  actionVisibility?: SidebarActionVisibility;
  /** Matches the Sidebar's `value`. @default `href`, else the label */
  value?: string;
  /**
   * Renders a disabled button, also when there is an `href` or `render`.
   * @default false
   */
  disabled?: boolean;
  /**
   * Why the item cannot be used now, such as "Needs a connection". It stays in
   * the Tab order, leads nowhere, and says why: under hover, keyboard focus or a
   * press, and to screen readers. The button beside a link with nested items
   * still works. `disabled` takes precedence.
   */
  unavailable?: string;
  /**
   * SidebarItems nested under this one, which it shows and hides. With `href` or
   * `render` the item stays a link and a button beside it opens them; otherwise
   * the item itself does. The rail shows none of them.
   */
  items?: ReactNode;
  /** Whether the nested items are shown, when controlled. */
  open?: boolean;
  /**
   * Starts with the nested items shown, when uncontrolled.
   * @default false
   */
  defaultOpen?: boolean;
  /** Called when the item asks to show or hide its nested items. */
  onOpenChange?: (open: boolean) => void;
  /**
   * The name of the button beside a link with nested items.
   * @default `Toggle ${label}`
   */
  toggleLabel?: string;
}

/**
 * A link with `href`, otherwise a button. `render` swaps in a router link. With
 * `items` it is a branch of a tree: ArrowRight opens it and ArrowLeft closes it,
 * or goes up from a nested item (mirrored right to left).
 */
export function SidebarItem({
  className,
  render,
  ref,
  href,
  icon,
  badge,
  action,
  actionVisibility = 'always',
  value,
  disabled = false,
  unavailable,
  items,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  toggleLabel,
  children,
  ...props
}: SidebarItemProps) {
  const { collapsed, compact, docked, setCollapsed, value: selected, select } = useSidebarContext();
  const entry = useContext(SidebarEntryContext);
  const parent = useContext(SidebarBranchContext);
  const depth = parent?.depth ?? 0;
  const id = useId();
  // Its own id, when it is given one, is what names the nested list.
  const itemId = props.id ?? `${id}-item`;
  const key = value ?? href ?? (typeof children === 'string' ? children : id);
  const active = selected === key;
  const tag = href !== undefined && !disabled ? 'a' : 'button';
  const reason = disabled ? undefined : unavailable;
  const why = useUnavailable(reason, {
    placement: 'inline-end',
    describedBy: props['aria-describedby'],
  });
  const blocked = Boolean(reason);
  const hasBadge = badge !== undefined && badge !== null && badge !== false;

  const branch = items !== undefined && items !== null && items !== false;
  // A link keeps navigating, so the nested items get a button of their own.
  const ownToggle = branch && (href !== undefined || Boolean(render));
  const rowToggle = branch && !ownToggle;
  // Where the row itself opens and closes them, that is what cannot be used.
  const stuck = rowToggle && blocked;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;
  // The floating rail shows no nested items; a docked one keeps them.
  const tucked = collapsed && !docked;
  const shown = branch && open && !tucked;
  const setOpen = (next: boolean) => {
    if (stuck) return;
    // Opening them opens the sidebar.
    if (next && tucked) setCollapsed(false);
    if (next === open) return;
    if (openProp === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  // How many nested items hold the current page, at any depth.
  const [marks, setMarks] = useState(0);
  const holdsCurrent = branch && marks > 0;
  // With the current page out of sight, this row stands for it.
  const filled = active || (holdsCurrent && !shown);
  const mark = useCallback(() => {
    setMarks((count) => count + 1);
    return () => setMarks((count) => count - 1);
  }, []);
  const markParent = parent?.mark;
  const current = active || holdsCurrent;
  useLayoutEffect(() => {
    if (current) return markParent?.();
  }, [current, markParent]);

  const row = useRef<HTMLDivElement>(null);
  const focusRow = useCallback(() => {
    row.current?.querySelector<HTMLElement>(':scope > [data-slot=collapsible-trigger]')?.focus();
  }, []);
  const branchState = useMemo<SidebarBranchState>(
    () => ({ depth: depth + 1, mark, focusRow }),
    [depth, mark, focusRow],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || tucked) return;
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      if (!branch || disabled) return;
      event.preventDefault();
      setOpen(true);
    } else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      if (shown && !disabled && !stuck) setOpen(false);
      else if (parent) parent.focusRow();
      else return;
      event.preventDefault();
    }
  };

  const hasIcon = icon !== undefined && icon !== null && icon !== false && icon !== '';
  const hasAction = action !== undefined && action !== null && action !== false;
  const actionsShown = hasAction && !collapsed;
  // The box of the actions stays once there was one, for it to fade out of.
  const [acted, setActed] = useState(hasAction);
  if (hasAction && !acted) setActed(true);
  const controlRef = useRef<HTMLElement | null>(null);
  // An action with focus is going: to the row with it, not to the page.
  const focusControl = useCallback(() => controlRef.current?.focus(), []);

  // On the accent fill forced colours need their own pair, on the text itself or
  // Chromium paints a backplate behind it.
  const onFill =
    filled && 'forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none';

  const item = useRender({
    render: disabled ? undefined : render,
    ref: [ref, controlRef].filter(Boolean) as Ref<HTMLAnchorElement>[],
    defaultTagName: tag,
    props: mergeProps<'a'>(
      {
        ...(tag === 'a'
          ? // Without `href` it leads nowhere, and stays the element that had focus.
            // A router link keeps its own.
            blocked && !render
            ? { role: 'link', tabIndex: 0 }
            : { href }
          : { type: 'button', disabled }),
        ...(branch && {
          id: itemId,
          // What focus goes back to when the nested items close around it.
          ...(ownToggle && { 'data-slot': 'collapsible-trigger' }),
          ...(rowToggle && disabled && { 'aria-expanded': shown }),
        }),
        'aria-current': active ? 'page' : filled ? 'true' : undefined,
        onKeyDown: (branch || parent ? onKeyDown : undefined) as
          ((event: KeyboardEvent<HTMLAnchorElement>) => void) | undefined,
        onClick: (event: MouseEvent<HTMLAnchorElement>) => {
          // It opens and closes, and is no page of its own.
          if (rowToggle || blocked) return;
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
          'absolute start-0 top-0 flex h-(--sidebar-row) cursor-pointer items-center gap-3 rounded-control',
          'text-start text-label-md whitespace-nowrap select-none',
          compact && 'gap-2 text-label-sm',
          'motion-rail-item',
          rowFocusRing,
          // One width rule for both states, so that reversing halfway has nothing
          // to snap to: only the limit changes, and it is transitioned.
          'w-max min-w-full',
          collapsed
            ? // Centred in the 44px of the rail.
              'max-w-60 ps-[calc((--spacing(11)-var(--sidebar-icon))/2)] pe-0'
            : 'max-w-full ps-(--sidebar-pad) pe-(--sidebar-end)',
          !collapsed &&
            depth > 0 &&
            'ps-[calc(var(--sidebar-pad)+var(--sidebar-depth)*var(--sidebar-indent))]',
          // Room for the chevron and the actions at the end.
          !collapsed &&
            (branch || hasAction) &&
            'pe-[calc(var(--sidebar-trailing,var(--sidebar-control))+2*var(--sidebar-inset))]',
          // Under the pointer on an action the row is still the one pointed at.
          !filled &&
            !disabled &&
            !blocked &&
            !collapsed &&
            hasAction && [
              'group-has-[[data-sidebar-actions]:hover]/sidebar-row:bg-surface-hover',
              'group-has-[[data-popup-open]]/sidebar-row:bg-surface-hover',
            ],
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
          (disabled || blocked) && 'cursor-not-allowed',
          filled
            ? [
                // The pill of the nav is the fill; this one covers until it is
                // measured (server rendering), and while the item or its group leaves.
                // Not any data-ending-style: a branch that closes has one too.
                'text-on-accent not-in-data-sidebar-pill:bg-accent',
                'in-[:is(li,[data-sidebar-section])[data-ending-style]]:bg-accent',
                'forced-colors:not-in-data-sidebar-pill:bg-[Highlight]',
                collapsed &&
                  !disabled && [
                    'hover:bg-accent focus-visible:bg-accent',
                    'forced-colors:hover:bg-[Highlight] forced-colors:focus-visible:bg-[Highlight]',
                  ],
              ]
            : disabled
              ? 'text-disabled-text'
              : blocked
                ? cn(
                    'text-disabled-text forced-colors:text-[GrayText]',
                    // The pill of the rail lies over the page: it needs a fill.
                    collapsed && 'hover:bg-surface-hover focus-visible:bg-surface-hover',
                  )
                : cn(
                    'text-text-muted hover:bg-surface-hover hover:text-text active:bg-surface-pressed',
                    collapsed && 'focus-visible:bg-surface-hover focus-visible:text-text',
                  ),
          className,
        ),
        ...(depth > 0 && { style: { '--sidebar-depth': depth } as CSSProperties }),
        children: (
          <>
            {depth > 0 ? <SidebarGuides depth={depth} hidden={filled || collapsed} /> : null}
            {hasIcon ? (
              <span aria-hidden className={cn(iconBox, onFill)}>
                {typeof icon === 'string' ? <span className={shortMark}>{icon}</span> : icon}
              </span>
            ) : depth === 0 || docked ? (
              // Takes no room beside the label. In the rail, which shows no
              // label, it stands for the item with its initials.
              <span
                aria-hidden
                data-sidebar-stand-in=""
                className={cn(
                  'shrink-0 motion-item',
                  compact ? '[--collapse-gap:--spacing(2)]' : '[--collapse-gap:--spacing(3)]',
                )}
                data-collapsed={collapsed ? undefined : ''}
              >
                {/* As wide as the track, which clips the mark while it opens. */}
                <span className="flex overflow-hidden">
                  <span className={cn(iconBox, onFill)}>
                    <span className={shortMark} data-sidebar-initials={initials(children)} />
                  </span>
                </span>
              </span>
            ) : null}
            <span
              // Grows in both states: dropping it for the rail would move the
              // badge to the label in one frame.
              className={cn('min-w-0 flex-auto motion-rail-label', onFill)}
              data-collapsed={collapsed ? '' : undefined}
            >
              {/* As tall as a badge, so the box does not shrink when it goes. */}
              <span className="flex h-6 items-center motion-sidebar-text">
                {/* Clipped, not truncated: an ellipsis would show while the width changes. */}
                <span className="flex-1 overflow-hidden">{children}</span>
                <Presence present={hasBadge}>
                  <span className="motion-item shrink-0">
                    <span className="flex ps-3 forced-colors:forced-color-adjust-auto">
                      {badge}
                    </span>
                  </span>
                </Presence>
              </span>
            </span>
            {rowToggle ? (
              <span
                aria-hidden
                className={cn(
                  'absolute end-(--sidebar-inset) top-(--sidebar-inset) grid size-(--sidebar-control)',
                  'place-items-center motion-inherited',
                  collapsed && 'opacity-0',
                  onFill,
                )}
              >
                <BranchChevron open={shown} />
              </span>
            ) : null}
            {why.description}
          </>
        ),
        ...(!disabled && { 'data-rail-item': '' }),
      },
      mergeProps<'a'>(
        { ...props, ...((disabled || blocked) && { onClick: undefined }) },
        (why.props ?? {}) as useRender.ElementProps<'a'>,
      ),
    ),
  });

  const entryProps = {
    ref: entry?.ref as Ref<HTMLLIElement> | undefined,
    'data-moving': entry?.moving ? '' : undefined,
    'data-starting-style': entry?.status === 'starting' ? '' : undefined,
    'data-ending-style': entry?.status === 'ending' ? '' : undefined,
  };

  const trailing =
    acted || branch ? (
      <SidebarTrailing>
        <SidebarRowContext value={{ filled }}>
          <SidebarActions
            present={actionsShown}
            visibility={actionVisibility}
            onLeavingWithFocus={focusControl}
          >
            {action}
          </SidebarActions>
        </SidebarRowContext>
        {ownToggle ? (
          <Presence present={!collapsed}>
            <span className="motion-item">
              <CollapsibleTrigger
                render={
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={
                      toggleLabel ??
                      (typeof children === 'string' ? `Toggle ${children}` : 'Toggle section')
                    }
                    onKeyDown={onKeyDown}
                    className={cn(
                      'relative grid size-(--sidebar-control) cursor-pointer place-items-center rounded-control outline-hidden touch-target',
                      'motion-sidebar-part focus-visible:shadow-focus-accent disabled:cursor-not-allowed',
                      filled
                        ? 'text-on-accent hover:bg-accent-hover forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none'
                        : disabled
                          ? 'text-disabled-text'
                          : 'text-text-muted hover:bg-surface-pressed hover:text-text',
                    )}
                  >
                    <BranchChevron open={shown} />
                  </button>
                }
              />
            </span>
          </Presence>
        ) : rowToggle ? (
          // Where the chevron of the row is. It folds away as the toggle does.
          <Presence present={!collapsed}>
            <span aria-hidden className="pointer-events-none! motion-item">
              <span className="w-(--sidebar-control) motion-resize" />
            </span>
          </Presence>
        ) : null}
      </SidebarTrailing>
    ) : null;

  if (!branch) {
    return (
      <li
        {...entryProps}
        data-sidebar-row=""
        data-active={active ? '' : undefined}
        className="group/sidebar-row relative h-(--sidebar-row) shrink-0 motion-sidebar-entry"
      >
        {item}
        {trailing}
        {why.hint}
      </li>
    );
  }

  return (
    <li {...entryProps} data-sidebar-branch="" className="shrink-0 motion-sidebar-branch">
      <div>
        <Collapsible open={shown} onOpenChange={setOpen} disabled={disabled}>
          <div
            ref={row}
            data-sidebar-row=""
            data-active={filled ? '' : undefined}
            className="group/sidebar-row relative h-(--sidebar-row) shrink-0 motion-resize"
          >
            {rowToggle && !disabled ? <CollapsibleTrigger render={item} /> : item}
            {trailing}
            {why.hint}
          </div>
          <SidebarBranchContext value={branchState}>
            {/* Kept while closed: it says whether the current page is inside. */}
            <CollapsiblePanel keepMounted className="pt-(--entry-gap)">
              <ul
                aria-labelledby={itemId}
                className="flex flex-col gap-(--entry-gap) motion-sidebar-gap"
              >
                <SidebarEntries>{unwrapFragments(items)}</SidebarEntries>
              </ul>
            </CollapsiblePanel>
          </SidebarBranchContext>
        </Collapsible>
      </div>
    </li>
  );
}

/** Points along the reading direction while closed, and down while open. */
function BranchChevron({ open }: { open: boolean }) {
  return (
    <span
      className={cn(
        'grid place-items-center motion-inherited',
        !open && '-rotate-90 rtl:rotate-90',
      )}
    >
      <ChevronDown aria-hidden className="size-3.5" />
    </span>
  );
}

/** Besides these, takes every prop of a `<div>`. */
export interface SidebarAccountProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** A 40px avatar. */
  avatar: ReactNode;
  /** Who is signed in. */
  name: ReactNode;
  /** A second line under the name. */
  description?: ReactNode;
  /** A 32px icon button, such as sign out. Hidden in the rail. */
  action?: ReactNode;
}

export function SidebarAccount({
  avatar,
  name,
  description,
  action,
  className,
  ...props
}: SidebarAccountProps) {
  const { collapsed, docked } = useSidebarContext();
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
      (control) =>
        element.compareDocumentPosition(control) === Node.DOCUMENT_POSITION_PRECEDING &&
        !control.closest(closedPanelSelector),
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
          : docked
            ? // Part of the page, with the avatar where the rail has it.
              'h-11 gap-2.5 rounded-control-lg bg-transparent ps-0.5 pe-0'
            : 'h-16 gap-3 rounded-lg bg-surface-inset ps-3 pe-2',
        className,
      )}
    >
      <span className="flex shrink-0">{avatar}</span>
      <span
        className={cn(
          'flex min-w-0 flex-1 flex-col gap-0.5 whitespace-nowrap motion-inherited',
          collapsed && 'opacity-0',
        )}
      >
        <span className="overflow-hidden text-body-sm-semibold">{name}</span>
        {description ? (
          <span className="overflow-hidden text-body-xs text-text-muted">{description}</span>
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
