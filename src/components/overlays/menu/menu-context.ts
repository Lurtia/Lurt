'use client';

import { createContext } from 'react';

/** What a MenuContent is the popup of: it decides where the popup opens. */
export const MenuKindContext = createContext<'dropdown' | 'submenu' | 'context'>('dropdown');
