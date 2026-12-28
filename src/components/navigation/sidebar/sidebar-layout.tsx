'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import type { ComponentProps } from 'react';

import { cn } from '../../../lib/cn';

/** Every prop of a `<div>`. Give it a height. */
export type SidebarLayoutProps = ComponentProps<'div'>;

/**
 * The page behind a docked Sidebar: the sidebar first, then a SidebarContent,
 * which the sidebar tucks under.
 */
export function SidebarLayout({ className, ...props }: SidebarLayoutProps) {
  return (
    <div
      {...props}
      data-sidebar-layout=""
      className={cn('relative isolate flex h-full min-h-0 bg-bg', className)}
    />
  );
}

/** Every prop of a `<main>`, and `render` to use another element or component. */
export type SidebarContentProps = useRender.ComponentProps<'main'>;

// Says to a Sidebar that hides where its focus can go.
const marker = { 'data-sidebar-content': '' };

/**
 * The card of the app beside a Sidebar, a `<main>` that scrolls. When a sidebar
 * with focus inside is hidden, focus moves here.
 */
export function SidebarContent({ render, ref, className, ...props }: SidebarContentProps) {
  return useRender({
    render,
    ref,
    defaultTagName: 'main',
    props: mergeProps<'main'>(
      {
        tabIndex: -1,
        ...marker,
        className: cn(
          'relative z-1 my-4 ms-2 me-4 min-w-0 flex-1 overflow-auto rounded-xl bg-surface-raised',
          'text-text shadow-soft-4 outline-hidden motion-sidebar-content',
          // The margin of the window, with no sidebar beside it.
          '[[data-sidebar][data-mode=hidden]~&]:ms-4',
          'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-[CanvasText] forced-colors:outline-solid',
          className,
        ),
      },
      props,
    ),
  });
}
