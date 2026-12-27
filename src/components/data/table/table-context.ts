'use client';

import { createContext } from 'react';

export type TableVariant = 'tiled' | 'simple';

export interface TableContextValue {
  variant: TableVariant;
  columns: string | undefined;
}

export const TableContext = createContext<TableContextValue>({
  variant: 'tiled',
  columns: undefined,
});

/** Which part of the table a row or cell is in. */
export const TableSectionContext = createContext<'header' | 'body'>('body');
