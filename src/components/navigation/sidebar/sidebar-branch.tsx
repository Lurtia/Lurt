'use client';

// What an item with nested items shares with them.
import { createContext, type CSSProperties } from 'react';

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
      className={
        'pointer-events-none absolute start-[calc(25px+var(--sidebar-guide)*--spacing(5))] top-2 h-7 w-0.5 ' +
        `rounded-full bg-neutral-soft motion-state ${hidden ? 'opacity-0' : ''}`
      }
    />
  ));
}
