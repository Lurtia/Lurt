'use client';

import { createContext } from 'react';

import type { TableSelection } from './table-selection';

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
  selection: TableSelection | null;
}

export const TableContext = createContext<TableContextValue>({
  variant: 'tiled',
  columns: undefined,
  sort: null,
  setSort: () => {},
  selection: null,
});

/** Which part of the table a row or cell is in. */
export const TableSectionContext = createContext<'header' | 'body'>('body');
