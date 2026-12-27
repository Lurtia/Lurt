'use client';

import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { createContext, useContext, useImperativeHandle, useRef } from 'react';

import { cn } from '../../../lib/cn';
import { usePanelChange } from './use-panel-change';
import { useTabList } from './use-tab-list';

export type TabsVariant = 'underline' | 'pill';

const VariantContext = createContext<TabsVariant>('underline');

export interface TabsProps extends Omit<BaseTabs.Root.Props, 'className'> {
  className?: string;
  /** The Figma `Style` property. @default 'underline' */
  variant?: TabsVariant;
}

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
  pill: 'max-w-full gap-1 scroll-px-8 rounded-full bg-surface-hover p-1',
  // The padding is room for a focus ring inside the scrolling box.
  underline: '-m-1 max-w-[calc(100%+0.5rem)] items-end gap-2 scroll-px-8 p-1',
};

const indicator: Record<TabsVariant, string> = {
  pill: 'rounded-full bg-accent',
  // 2px along the bottom, under the label: the tab has 8px padding each side.
  underline: cn(
    'rounded-full bg-accent [--indicator-height:2px]',
    '[--indicator-left:calc(var(--active-tab-left)_+_0.5rem)]',
    '[--indicator-width:calc(var(--active-tab-width)_-_1rem)]',
    '[--indicator-top:calc(var(--active-tab-top)_+_var(--active-tab-height)_-_2px)]',
  ),
};

export interface TabsListProps extends Omit<BaseTabs.List.Props, 'className'> {
  className?: string;
}

/** The row of tabs. It scrolls sideways when they do not fit. */
export function TabsList({ className, children, onFocus, ref, ...props }: TabsListProps) {
  const variant = useContext(VariantContext);
  const element = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => element.current as HTMLDivElement, []);
  const enterOnSelected = useTabList(element);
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
      <BaseTabs.Indicator className={cn('motion-indicator -z-10', indicator[variant])} />
      {children}
    </BaseTabs.List>
  );
}

const tab: Record<TabsVariant, string> = {
  pill: cn(
    'h-9 items-center rounded-full px-4 data-active:text-on-accent',
    'before:absolute before:inset-0 before:-z-20 before:rounded-full before:motion-state',
    'not-data-disabled:hover:before:bg-surface-pressed',
  ),
  underline: 'h-[37px] items-start rounded-sm px-2 pt-2.5 data-active:text-accent',
};

export interface TabProps extends Omit<BaseTabs.Tab.Props, 'className'> {
  className?: string;
}

export function Tab({ className, children, ...props }: TabProps) {
  const variant = useContext(VariantContext);
  return (
    <BaseTabs.Tab
      {...props}
      className={cn(
        'group/tab relative flex cursor-pointer justify-center gap-2 whitespace-nowrap select-none',
        'text-label-md text-text-muted outline-hidden motion-indicated focus-visible:shadow-focus-accent',
        'not-data-disabled:not-data-active:hover:text-text',
        'data-disabled:cursor-not-allowed data-disabled:text-disabled-text',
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
          )}
        />
      ) : null}
    </BaseTabs.Tab>
  );
}

export interface TabsPanelProps extends Omit<BaseTabs.Panel.Props, 'className'> {
  className?: string;
}

export function TabsPanel({ className, ...props }: TabsPanelProps) {
  return (
    <BaseTabs.Panel
      {...props}
      className={cn(
        'col-start-1 col-end-2 row-start-2 w-full rounded-sm text-body-md wrap-break-word outline-hidden',
        'motion-state focus-visible:shadow-focus-accent',
        'data-ending-style:opacity-0 data-starting-style:opacity-0',
        // A closing panel is inert and leaves the layout, so the height is already
        // the new one's. Not data-ending-style: a panel reopened mid-fade keeps
        // that for a frame. Nor the inert variant, which also matches an open panel
        // inside an inert ancestor, such as a closing dialog.
        '[&[inert]]:absolute [&[inert]]:inset-x-0 [&[inert]]:top-0',
        // It never reaches past the new height, over what follows the tabs.
        '[&[inert]]:max-h-full [&[inert]]:overflow-clip',
        className,
      )}
    />
  );
}
