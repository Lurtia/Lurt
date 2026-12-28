'use client';

import { createContext } from 'react';

import type { TableSelection } from './table-selection';

/** Tiles, or plain rows with lines between them. */
export type TableVariant = 'tiled' | 'simple';

/** How high the rows of the body are. */
export type TableDensity = 'default' | 'compact';

/** Which column the rows are sorted by, and which way. */
export interface TableSort {
  /** The `column` of the sorted `TableHead`. */
  column: string;
  direction: 'ascending' | 'descending';
}

/** What the body shows: its rows, or what stands in for them. */
export type TableStatus = 'rows' | 'loading' | 'empty' | 'error';

export interface TableContextValue {
  variant: TableVariant;
  density: TableDensity;
  columns: string | undefined;
  sort: TableSort | null;
  setSort: (sort: TableSort | null) => void;
  selection: TableSelection | null;
  status: TableStatus;
  setStatus: (status: TableStatus) => void;
  /** What the status region says. */
  setMessage: (message: string) => void;
  loadingLabel: string;
  selectionColumnLabel: string;
}

export const TableContext = createContext<TableContextValue>({
  variant: 'tiled',
  density: 'default',
  columns: undefined,
  sort: null,
  setSort: () => {},
  selection: null,
  status: 'rows',
  setStatus: () => {},
  setMessage: () => {},
  loadingLabel: 'Loading',
  selectionColumnLabel: 'Selection',
});

/** A stacked row places its own checkbox. */
export const StackedRowContext = createContext(false);

/** Which part of the table a row or cell is in. */
export const TableSectionContext = createContext<'header' | 'body'>('body');
