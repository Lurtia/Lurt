'use client';

import { createContext, type RefObject } from 'react';

/** What a MenuContent is the popup of: it decides where the popup opens. */
export const MenuKindContext = createContext<'dropdown' | 'submenu' | 'context'>('dropdown');

/** Whether the context menu was last asked for from the keyboard. */
export const ContextKeyboardContext = createContext<RefObject<boolean> | null>(null);
