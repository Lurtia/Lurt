'use client';

import { createContext, useContext } from 'react';

/** `gone`: closed, with nothing left on screen to animate. */
export type TagState = 'shown' | 'leaving' | 'gone';

export interface TagGroupItem {
  /** Says whether the tag of this item is open; the group animates it. */
  report: (state: TagState) => void;
  /** Goes up when a removed item comes back before it had left. */
  revision: number;
}

export const TagGroupContext = createContext<TagGroupItem | null>(null);

export const useTagGroupItem = () => useContext(TagGroupContext);
