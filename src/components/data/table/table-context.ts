'use client';

import { createContext } from 'react';

import type { TableSelection } from './table-selection';

export type TableVariant = 'tiled' | 'simple';

export interface TableSort {
  column: string;
  direction: 'ascending' | 'descending';
}

/** What the body shows: its rows, or what stands in for them. */
export type TableStatus = 'rows' | 'loading' | 'empty' | 'error';

export interface TableContextValue {
  variant: TableVariant;
  columns: string | undefined;
  sort: TableSort | null;
  setSort: (sort: TableSort | null) => void;
  selection: TableSelection | null;
  status: TableStatus;
  setStatus: (status: TableStatus) => void;
}

export const TableContext = createContext<TableContextValue>({
  variant: 'tiled',
  columns: undefined,
  sort: null,
  setSort: () => {},
  selection: null,
  status: 'rows',
  setStatus: () => {},
});

/** A stacked row places its own checkbox. */
export const StackedRowContext = createContext(false);

/** Which part of the table a row or cell is in. */
export const TableSectionContext = createContext<'header' | 'body'>('body');
