'use client';

import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { createContext, useContext, useImperativeHandle, useRef } from 'react';

import { BeforeUpdate } from '../../../lib/before-update';
import { cn } from '../../../lib/cn';
import { usePanelChange } from './use-panel-change';
import { useTabList } from './use-tab-list';

/** The Figma `Style` of the tabs. */
export type TabsVariant = 'underline' | 'pill';

const VariantContext = createContext<TabsVariant>('underline');

// Ring in forced colours, where the focus shadow is dropped. Not outline-hidden:
// that draws its outline there whether or not the part has focus.
export const focus = cn(
  'outline-none focus-visible:shadow-focus-accent',
  'forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid',
  'forced-colors:focus-visible:outline-[Highlight]',
);

/** Props of the root. The tabs are horizontal: the design has no vertical ones. */
export interface TabsProps extends Omit<BaseTabs.Root.Props, 'className' | 'orientation'> {
  /** Classes for the root element. */
  className?: string;
  /** The Figma `Style` property. @default 'underline' */
  variant?: TabsVariant;
}

/**
 * Tabs with their panels. Controlled with `value` and `onValueChange`, or
 * uncontrolled with `defaultValue`; without either the first tab is selected.
 * Set `defaultValue` when rendering on a server, or no panel is in the HTML.
 */
export function Tabs({ className, variant = 'underline', ref, ...props }: TabsProps) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  usePanelChange(root);
  return (
    <VariantContext.Provider value={variant}>
      <BaseTabs.Root
        {...props}
        ref={root}
        data-tabs=""
        // The panels share one cell, so the old one fades out under the new one.
        // The clip margin leaves room for a focus ring while the height changes.
        className={cn(
          'relative grid max-w-full min-w-0 grid-cols-[minmax(0,1fr)]',
          // The list scrolls, so it has no minimum height of its own: its row
          // must not be squeezed while the height eases.
          'grid-rows-[max-content]',
          'content-start justify-items-start gap-y-4',
          '[overflow-clip-margin:4px]',
          className,
        )}
      />
    </VariantContext.Provider>
  );
}

const list: Record<TabsVariant, string> = {
  pill: cn(
    'max-w-full gap-1 scroll-px-8 rounded-control bg-surface-hover p-1',
    'forced-colors:outline-1 forced-colors:outline-solid forced-colors:outline-[CanvasText]',
  ),
  // The padding is room for a focus ring inside the scrolling box.
  underline: '-m-1 max-w-[calc(100%+0.5rem)] items-end gap-2 scroll-px-8 p-1',
};

const indicator: Record<TabsVariant, string> = {
  pill: 'rounded-control bg-accent',
  // 2px along the bottom, under the label: the tab has 8px padding each side.
  underline: cn(
    'rounded-full bg-accent [--indicator-height:2px]',
    '[--indicator-left:calc(var(--active-tab-left)_+_0.5rem)]',
    '[--indicator-width:calc(var(--active-tab-width)_-_1rem)]',
    '[--indicator-top:calc(var(--active-tab-top)_+_var(--active-tab-height)_-_2px)]',
  ),
};

/**
 * Props of the list. Give it an `aria-label` or `aria-labelledby`. With
 * `activateOnFocus` the arrow keys select, without it Enter or Space does.
 */
export interface TabsListProps extends Omit<BaseTabs.List.Props, 'className'> {
  /** Classes for the list element. */
  className?: string;
}

/**
 * The row of tabs. It scrolls sideways when they do not fit. Tabs that are added
 * or removed fold in and out, and reordered ones slide.
 */
export function TabsList({ className, children, onFocus, ref, ...props }: TabsListProps) {
  const variant = useContext(VariantContext);
  const element = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => element.current as HTMLDivElement, []);
  const { onFocus: enterOnSelected, take } = useTabList(element);
  return (
    <BaseTabs.List
      {...props}
      ref={element}
      onFocus={(event) => {
        onFocus?.(event);
        enterOnSelected(event);
      }}
      className={cn(
        // The indicator sits between the hover hints and the labels.
        'relative isolate col-start-1 row-start-1 flex w-max',
        'overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none]',
        'motion-safe:scroll-smooth',
        list[variant],
        className,
      )}
    >
      <BaseTabs.Indicator
        data-indicator=""
        className={cn('motion-indicator -z-10 forced-colors:bg-[Highlight]', indicator[variant])}
      />
      {children}
      <BeforeUpdate take={take} />
    </BaseTabs.List>
  );
}

const tab: Record<TabsVariant, string> = {
  pill: cn(
    'h-9 items-center rounded-control px-4 data-active:text-on-accent',
    'before:absolute before:inset-0 before:-z-20 before:rounded-control before:motion-state',
    'not-data-disabled:hover:before:bg-surface-pressed',
    // The label sits on the indicator, without the backplate that would hide it.
    'forced-colors:data-active:text-[HighlightText]',
    'forced-colors:data-active:forced-color-adjust-none',
    // Until the indicator is measured, as in server HTML, the tab paints itself.
    '[[data-indicator][hidden]~&]:data-active:bg-accent',
    'forced-colors:[[data-indicator][hidden]~&]:data-active:bg-[Highlight]',
  ),
  underline: 'h-[37px] items-start rounded-sm px-2 pt-2.5 data-active:text-accent',
};

/** Props of one tab. `value` pairs it with its panel. */
export interface TabProps extends Omit<BaseTabs.Tab.Props, 'className'> {
  /** Classes for the button. */
  className?: string;
}

/** A button that shows the panel with the same `value`. */
export function Tab({ className, children, ...props }: TabProps) {
  const variant = useContext(VariantContext);
  return (
    <BaseTabs.Tab
      {...props}
      className={cn(
        'group/tab relative flex cursor-pointer justify-center gap-2 whitespace-nowrap select-none touch-target',
        'text-label-md text-text-muted motion-indicated',
        focus,
        'not-data-disabled:not-data-active:hover:text-text',
        'data-disabled:cursor-not-allowed data-disabled:text-disabled-text',
        'forced-colors:data-disabled:text-[GrayText]',
        tab[variant],
        className,
      )}
    >
      {children}
      {variant === 'underline' ? (
        <span
          aria-hidden
          className={cn(
            'absolute inset-x-2 bottom-0 -z-20 h-0.5 rounded-full bg-line-input opacity-0 motion-state',
            'group-hover/tab:opacity-100 group-data-disabled/tab:opacity-0!',
            '[[data-indicator][hidden]~[data-active]>&]:bg-accent',
            '[[data-indicator][hidden]~[data-active]>&]:opacity-100',
          )}
        />
      ) : null}
    </BaseTabs.Tab>
  );
}

/** Props of one panel. `value` pairs it with its tab. */
export interface TabsPanelProps extends Omit<BaseTabs.Panel.Props, 'className'> {
  /** Classes for the panel element. */
  className?: string;
}

/**
 * What a tab shows. Unmounted while closed, unless `keepMounted`. The height
 * eases from one panel to the next, and when what is in it changes.
 */
export function TabsPanel({ className, ...props }: TabsPanelProps) {
  return (
    <BaseTabs.Panel
      {...props}
      className={cn(
        'col-start-1 col-end-2 row-start-2 w-full rounded-sm text-body-md wrap-break-word motion-state',
        focus,
        'data-ending-style:opacity-0 data-starting-style:opacity-0',
        // A closing panel is inert and leaves the layout, so the height is already
        // the new one's. Not data-ending-style: a panel reopened mid-fade keeps
        // that for a frame. Nor the inert variant, which also matches an open panel
        // inside an inert ancestor, such as a closing dialog.
        '[&[inert]]:absolute [&[inert]]:inset-x-0 [&[inert]]:top-0',
        // It never reaches past the new height, over what follows the tabs.
        '[&[inert]]:max-h-full [&[inert]]:overflow-clip',
        // Room for focus rings while a wrapped panel changes height.
        '[overflow-clip-margin:4px]',
        className,
      )}
    />
  );
}
