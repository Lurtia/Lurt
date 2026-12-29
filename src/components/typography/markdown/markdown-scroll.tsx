'use client';

import type { ReactNode } from 'react';

import { useScrollTabStop } from '../../overlays/drawer/use-scroll-tab-stop';

/** What is too wide for the text, such as a table, scrolls sideways in here. */
export function MarkdownScroll({ children }: { children: ReactNode }) {
  const scroll = useScrollTabStop({ sideways: true });
  return (
    <div
      ref={scroll}
      data-markdown-scroll=""
      className="overflow-x-auto rounded-sm outline-hidden [scrollbar-width:thin] focus-visible:shadow-[inset_0_0_0_2px_var(--lurt-shadow-focus-accent)] forced-colors:focus-visible:-outline-offset-4"
    >
      {children}
    </div>
  );
}
