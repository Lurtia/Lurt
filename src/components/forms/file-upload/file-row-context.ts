'use client';

import { createContext, type RefObject } from 'react';

export type FileRowEvent = 'added' | 'removed' | 'done' | 'failed';

/** What a `FileRowList` tells the row in each of its places. */
export const FileRowContext = createContext<{
  listKey: string;
  first: boolean;
  last: boolean;
  /** The list is on screen: a row that mounts now was added to it. */
  started: RefObject<boolean>;
  report: (event: FileRowEvent, name: string) => void;
} | null>(null);
