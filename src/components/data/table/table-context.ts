'use client';

import { createContext } from 'react';

export type TableVariant = 'tiled' | 'simple';

export interface TableSort {
  column: string;
  direction: 'ascending' | 'descending';
}

export interface TableContextValue {
  variant: TableVariant;
  columns: string | undefined;
  sort: TableSort | null;
  setSort: (sort: TableSort | null) => void;
}

export const TableContext = createContext<TableContextValue>({
  variant: 'tiled',
  columns: undefined,
  sort: null,
  setSort: () => {},
});

/** Which part of the table a row or cell is in. */
export const TableSectionContext = createContext<'header' | 'body'>('body');
