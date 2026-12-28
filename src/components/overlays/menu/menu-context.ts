'use client';

import { createContext, type RefObject } from 'react';

/** What a MenuContent is the popup of: it decides where the popup opens. */
export const MenuKindContext = createContext<'dropdown' | 'submenu' | 'context'>('dropdown');

/** How the context menu was last asked for. */
export interface ContextRequest {
  fromKeyboard: boolean;
  /** Set by the popup: it forgets where it has held itself. */
  replace?: () => void;
}

export const ContextRequestContext = createContext<RefObject<ContextRequest> | null>(null);
