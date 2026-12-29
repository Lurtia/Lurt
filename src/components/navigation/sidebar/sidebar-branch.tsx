'use client';

// What an item shares with what is nested under it, and with its actions.
import { createContext, type CSSProperties } from 'react';

import { cn } from '../../../lib/cn';

/** For a SidebarAction: whether its row lies on the accent fill. */
export const SidebarRowContext = createContext<{ filled: boolean } | null>(null);

export interface SidebarBranchState {
  /** How many items are above the nested one. */
  depth: number;
  /** Says that the current page is in here. The returned function takes it back. */
  mark: () => () => void;
  /** Moves focus to the row the items are nested under. */
  focusRow: () => void;
}

export const SidebarBranchContext = createContext<SidebarBranchState | null>(null);

/** Under a closed branch: kept in the page, not to be seen, reached or measured. */
export const closedPanelSelector = '[data-slot=collapsible-panel][data-closed]';

/** The soft indent guides of a nested row, one for each level above it. */
export function SidebarGuides({ depth, hidden }: { depth: number; hidden: boolean }) {
  return Array.from({ length: depth }, (_, level) => (
    <span
      key={level}
      aria-hidden
      data-sidebar-guide=""
      // Under the middle of the icon of the item at that level.
      style={{ '--sidebar-guide': level } as CSSProperties}
      className={cn(
        'pointer-events-none absolute w-0.5 rounded-full bg-neutral-soft motion-sidebar-part',
        'start-[calc(var(--sidebar-pad)+var(--sidebar-icon)/2-1px+var(--sidebar-guide)*var(--sidebar-indent))]',
        'top-2 h-[calc(var(--sidebar-row)-1rem)]',
        hidden && 'opacity-0',
      )}
    />
  ));
}
