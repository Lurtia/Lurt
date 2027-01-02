'use client';

import { ArrowDownUp, Inbox } from 'lucide-react';
import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { Skeleton } from '../../feedback/skeleton';
import { Button } from '../../forms/button/button';
import { Checkbox } from '../../forms/checkbox';
import { SearchInput } from '../../forms/search-input';
import { Pagination } from '../../navigation/pagination';
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '../../overlays/menu/menu';
import { FilterBar, type FilterOption, type FilterValues } from '../filter-bar/filter-bar';
import { Table, TableBody, TableHeader } from '../table/table';
import { TableCell, TableHead } from '../table/table-cell';
import { TableContainer, TableFooter, TableToolbar } from '../table/table-container';
import type { TableDensity, TableSort, TableVariant } from '../table/table-context';
import { TableEmpty } from '../table/table-empty';
import { TableRow } from '../table/table-row';
import type { TableCheckboxProps } from '../table/table-selection';
import { TableSelectionBar } from '../table/table-selection-bar';
import { TableStackedRow } from '../table/table-stacked-row';
import { useControlledState } from '../table/use-controlled-state';
import { filterFields, filterRows, sortRows, type DataTableValue } from './data-table-model';

/** One column of a `DataTable`. */
export interface DataTableColumn<Row> {
  /** The column's key in `sort` and `filters`. */
  id: string;
  /** The header. It also names the column in the sort menu, the filters and stacked rows. */
  header: string;
  /** What the column is sorted, searched and filtered by, and shown as without `cell`. */
  value?: (row: Row) => DataTableValue;
  /** What a cell holds. @default the value as text */
  cell?: (row: Row) => ReactNode;
  /** What a stacked row holds instead, for a narrow screen. @default `cell` */
  stackedCell?: (row: Row) => ReactNode;
  /** The header sorts the rows. Needs `value`. @default false */
  sortable?: boolean;
  /** The search looks through it. Needs `value`. @default true */
  searchable?: boolean;
  /**
   * Adds a filter chip: with these options, or with `true`, every value the rows
   * hold and how many rows hold it. An option's `value` is compared with `value` as text.
   */
  filter?: boolean | readonly FilterOption[];
  /** `'end'` for numbers. @default 'start' */
  align?: 'start' | 'end';
  /** A CSS grid track, as in `Table`'s `columns`. @default 'minmax(0,1fr)' */
  width?: string;
}

/** The words of a `DataTable`, for translation. */
export interface DataTableLabels {
  search: string;
  sort: string;
  unsorted: string;
  ascending: string;
  descending: string;
  actions: string;
  selectAll: string;
  selectRow: (label: string) => string;
  selected: (count: number) => string;
  selectAllMatching: (count: number) => string;
  clearSelection: string;
  emptyTitle: string;
  emptyDescription: string;
  noMatchesTitle: string;
  noMatchesDescription: string;
  clearSearch: string;
  errorTitle: string;
  errorDescription: string;
  retry: string;
  loading: string;
  showing: (from: number, to: number, total: number) => string;
}

const words: DataTableLabels = {
  search: 'Search',
  sort: 'Sort',
  unsorted: 'Default order',
  ascending: 'ascending',
  descending: 'descending',
  actions: 'Actions',
  selectAll: 'Select all rows',
  selectRow: (label) => `Select ${label}`,
  selected: (count) => `${count} selected`,
  selectAllMatching: (count) => `Select all ${count}`,
  clearSelection: 'Clear',
  emptyTitle: 'Nothing here yet',
  emptyDescription: 'Rows appear here once there are some.',
  noMatchesTitle: 'No matches',
  noMatchesDescription: 'Try a different search or filter.',
  clearSearch: 'Clear search and filters',
  errorTitle: "Couldn't load the data",
  errorDescription: 'Check your connection and try again.',
  retry: 'Try again',
  loading: 'Loading',
  showing: (from, to, total) => `Showing ${from}–${to} of ${total}`,
};

export interface DataTableProps<Row> extends Omit<ComponentProps<'div'>, 'title' | 'children'> {
  /** Names the table for screen readers. */
  'aria-label': string;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  /** A key that stays with its row: it is animated and selected by it. */
  getRowKey: (row: Row) => string;
  /** Names a row in its checkbox. @default the first column's value, or the key */
  getRowLabel?: (row: Row) => string;
  /** The heading over the table. */
  title?: ReactNode;
  /** A line under the title. */
  description?: ReactNode;
  /** Buttons beside the search, such as "Invite". */
  actions?: ReactNode;
  /** The buttons at the end of a row. */
  rowActions?: (row: Row) => ReactNode;
  /** Makes rows pressable, with a pointer, Enter or Space. */
  onRowClick?: (row: Row, event: MouseEvent<HTMLElement>) => void;
  /** @default 'tiled' */
  variant?: TableVariant;
  /** @default 'default' */
  density?: TableDensity;
  /** Shows the search field. @default true where a column has a `value` */
  searchable?: boolean;
  query?: string;
  /** @default '' */
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  filters?: FilterValues;
  /** @default {} */
  defaultFilters?: FilterValues;
  onFiltersChange?: (filters: FilterValues) => void;
  sort?: TableSort | null;
  /** @default null */
  defaultSort?: TableSort | null;
  onSortChange?: (sort: TableSort | null) => void;
  /** Rows on a page. 0 shows them all. @default 10 */
  pageSize?: number;
  page?: number;
  /** @default 1 */
  defaultPage?: number;
  /** A page was picked, or a new search, filter or sort went back to the first. */
  onPageChange?: (page: number) => void;
  /** Adds the checkboxes and the selection bar. @default false */
  selectable?: boolean;
  selectedKeys?: string[];
  /** @default [] */
  defaultSelectedKeys?: string[];
  onSelectedKeysChange?: (keys: string[]) => void;
  /** The buttons of the selection bar. `clear` drops the selection. */
  bulkActions?: (keys: string[], clear: () => void) => ReactNode;
  /**
   * The server searches, filters, sorts and pages: `rows` is the page as it is
   * to be shown, and `totalRows` says how many there are in all.
   * @default false
   */
  manual?: boolean;
  /** How many rows match on the server. Only with `manual`. */
  totalRows?: number;
  /** Shows placeholder rows. @default false */
  loading?: boolean;
  /** Shows that the load failed, in place of the rows. `true` for the built-in words. */
  error?: boolean | ReactNode;
  /** Adds "Try again" under the error. */
  onRetry?: () => void;
  /** Shown when there are no rows and nothing is searched for, usually a `TableEmpty`. */
  empty?: ReactNode;
  /** The width in pixels under which rows stack into cards. 0 never stacks. @default 640 */
  stackBelow?: number;
  labels?: Partial<DataTableLabels>;
}

const drawCheckbox = (props: TableCheckboxProps) => <Checkbox size="md" {...props} />;

/** Whether the element is narrower than `below`. Measured before the first paint. */
function useNarrow(below: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver !== 'function') return;
    const measure = () => {
      // 0 is not laid out yet, or hidden: it says nothing about the room there is.
      const width = element.offsetWidth;
      if (width) setNarrow(width < below);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [below]);
  return { ref, narrow };
}

/**
 * A table of data with search, filters, sorting, pages and selection, built from
 * `Table`, `FilterBar` and `Pagination`. It works through `rows` itself; with
 * `manual` the server does. Where it is narrow, each row becomes a card and the
 * headers become a sort menu.
 */
export function DataTable<Row>({
  'aria-label': name,
  columns,
  rows,
  getRowKey,
  getRowLabel,
  title,
  description,
  actions,
  rowActions,
  onRowClick,
  variant = 'tiled',
  density = 'default',
  searchable: searchableProp,
  query: queryProp,
  defaultQuery = '',
  onQueryChange,
  filters: filtersProp,
  defaultFilters = {},
  onFiltersChange,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  pageSize = 10,
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  selectable = false,
  selectedKeys,
  defaultSelectedKeys,
  onSelectedKeysChange,
  bulkActions,
  manual = false,
  totalRows,
  loading = false,
  error = false,
  onRetry,
  empty,
  stackBelow = 640,
  labels: ownLabels,
  className,
  ref,
  ...props
}: DataTableProps<Row>) {
  const labels = { ...words, ...ownLabels };
  const [query, setQuery] = useControlledState(queryProp, defaultQuery, onQueryChange);
  const [filters, setFilters] = useControlledState(filtersProp, defaultFilters, onFiltersChange);
  const [sort, setSort] = useControlledState(sortProp, defaultSort, onSortChange);
  const [page, setPage] = useControlledState(pageProp, defaultPage, onPageChange);
  const [emptySelection] = useState(() => defaultSelectedKeys ?? []);
  const [selected, setSelected] = useControlledState(
    selectedKeys,
    emptySelection,
    onSelectedKeysChange,
  );
  const { ref: measured, narrow } = useNarrow(stackBelow);
  useImperativeHandle(ref, () => measured.current as HTMLDivElement, [measured]);

  const matching = manual ? rows : filterRows(rows, columns, query, filters);
  const sorted = manual ? rows : sortRows(matching, columns, sort);
  const total = manual ? (totalRows ?? rows.length) : sorted.length;
  const size = pageSize > 0 ? pageSize : Math.max(total, 1);
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * size;
  const shown = manual ? rows : sorted.slice(start, start + size);
  const failed = Boolean(error);
  // By all there is, not by what a search leaves: the footer keeps its height.
  const paged = pageSize > 0 && (manual ? total : rows.length) > pageSize;
  const narrowed = Boolean(query.trim()) || Object.values(filters).some((set) => set.length > 0);

  const restart = () => {
    if (current !== 1) setPage(1);
  };
  const changeQuery = (next: string) => {
    setQuery(next);
    restart();
  };
  const changeFilters = (next: FilterValues) => {
    setFilters(next);
    restart();
  };
  const changeSort = (next: TableSort | null) => {
    setSort(next);
    restart();
  };
  const clear = () => {
    setQuery('');
    setFilters({});
    restart();
  };

  const searchable = searchableProp ?? columns.some((column) => column.value);
  const fields = filterFields(rows, columns, !manual);
  const sortable = columns.filter((column) => column.sortable && column.value);
  const textOf = (row: Row, column: DataTableColumn<Row>) => {
    const value = column.value?.(row);
    return value instanceof Date ? value.toLocaleDateString() : String(value ?? '');
  };
  const content = (row: Row, column: DataTableColumn<Row>) =>
    column.cell ? column.cell(row) : textOf(row, column);
  const stackedContent = (row: Row, column: DataTableColumn<Row>) =>
    column.stackedCell ? column.stackedCell(row) : content(row, column);
  const labelOf = (row: Row) =>
    getRowLabel?.(row) || (columns[0] ? textOf(row, columns[0]) : '') || getRowKey(row);
  const press = (row: Row) =>
    onRowClick ? { onClick: (event: MouseEvent<HTMLElement>) => onRowClick(row, event) } : {};

  const tracks = [
    ...columns.map((column) => column.width ?? 'minmax(0,1fr)'),
    ...(rowActions ? ['minmax(4.5rem,max-content)'] : []),
  ].join(' ');

  const [primary, ...rest] = columns;
  const body = shown.map((row) => {
    const key = getRowKey(row);
    const shared = { value: key, label: labelOf(row), ...press(row) };
    return narrow ? (
      <TableStackedRow
        key={key}
        {...shared}
        name={primary ? stackedContent(row, primary) : key}
        actions={rowActions?.(row)}
      >
        {rest.map((column) => (
          <span key={column.id} className="flex min-w-0 basis-full items-center gap-3">
            <span className="shrink-0 text-body-xs-semibold">{column.header}</span>
            <span className="ms-auto min-w-0 text-end text-text wrap-anywhere">
              {stackedContent(row, column)}
            </span>
          </span>
        ))}
      </TableStackedRow>
    ) : (
      <TableRow key={key} {...shared}>
        {columns.map((column) => (
          <TableCell key={column.id} align={column.align ?? 'start'}>
            {content(row, column)}
          </TableCell>
        ))}
        {rowActions ? <TableCell align="end">{rowActions(row)}</TableCell> : null}
      </TableRow>
    );
  });

  const check = selectable ? <Skeleton className="size-5 rounded-xs" /> : undefined;
  const skeleton = Array.from({ length: Math.min(size, 5) }, (_, index) => (
    <TableRow key={index} {...(narrow || !check ? {} : { check })}>
      {narrow ? (
        <div role="cell" className="flex flex-col gap-2 p-4">
          <Skeleton className="w-2/5" />
          <Skeleton className="w-4/5" />
          <Skeleton className="w-3/5" />
        </div>
      ) : (
        [
          ...columns.map((column, at) => (
            <TableCell key={column.id} align={column.align ?? 'start'}>
              <Skeleton style={{ width: `${[70, 55, 45, 60][(index + at) % 4]}%` }} />
            </TableCell>
          )),
          rowActions ? (
            <TableCell key="actions" align="end">
              <Skeleton className="w-6" />
            </TableCell>
          ) : null,
        ]
      )}
    </TableRow>
  ));

  const nothing = narrowed ? (
    <TableEmpty
      title={labels.noMatchesTitle}
      description={labels.noMatchesDescription}
      action={
        <Button size="md" variant="secondary" onClick={clear}>
          {labels.clearSearch}
        </Button>
      }
    />
  ) : (
    (empty ?? (
      <TableEmpty
        icon={<Inbox />}
        title={labels.emptyTitle}
        description={labels.emptyDescription}
      />
    ))
  );
  const failure =
    error === true ? (
      <TableEmpty
        tone="danger"
        title={labels.errorTitle}
        description={labels.errorDescription}
        action={
          onRetry ? (
            <Button size="md" variant="secondary" onClick={onRetry}>
              {labels.retry}
            </Button>
          ) : undefined
        }
      />
    ) : (
      error
    );

  const keys = shown.map(getRowKey);
  const chosen = new Set(selected);
  const onPage = keys.filter((key) => chosen.has(key)).length;
  const sortedBy = sortable.find((column) => column.id === sort?.column);

  const sortMenu =
    narrow && sortable.length > 0 ? (
      <Menu>
        <MenuTrigger
          render={
            <Button variant="secondary" size="sm" leadingIcon={<ArrowDownUp />}>
              {sortedBy && sort
                ? `${labels.sort}: ${sortedBy.header}, ${labels[sort.direction]}`
                : labels.sort}
            </Button>
          }
        />
        <MenuContent>
          <MenuRadioGroup
            aria-label={labels.sort}
            value={sort ? `${sort.column}/${sort.direction}` : ''}
            onValueChange={(next) => {
              const value = next as string;
              if (!value) return changeSort(null);
              const [column, direction] = value.split('/') as [string, TableSort['direction']];
              changeSort({ column, direction });
            }}
          >
            <MenuRadioItem value="" closeOnClick>
              {labels.unsorted}
            </MenuRadioItem>
            {sortable.flatMap((column) =>
              (['ascending', 'descending'] as const).map((direction) => (
                <MenuRadioItem
                  key={`${column.id}/${direction}`}
                  value={`${column.id}/${direction}`}
                  closeOnClick
                >
                  {`${column.header}, ${labels[direction]}`}
                </MenuRadioItem>
              )),
            )}
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
    ) : null;

  const search = searchable ? (
    <SearchInput
      size="md"
      variant="filled"
      aria-label={labels.search}
      placeholder={labels.search}
      value={query}
      onValueChange={changeQuery}
      className={narrow ? 'w-full' : 'w-70'}
    />
  ) : null;

  const controls = fields.length > 0 || sortMenu || (narrow && selectable);

  return (
    <div {...props} ref={measured} className={cn('w-full min-w-0', className)}>
      <TableContainer>
        {title ? (
          <TableToolbar title={title} description={description}>
            {search}
            {actions}
          </TableToolbar>
        ) : search || actions ? (
          <div className="flex flex-wrap items-center justify-end gap-3 pb-3">
            <div className="me-auto min-w-0">{search}</div>
            {actions}
          </div>
        ) : null}
        {controls ? (
          <div className="flex flex-wrap items-center gap-2 px-1 pb-3">
            {narrow && selectable ? (
              <label className="flex min-h-11 items-center gap-2 px-2 text-body-sm text-text-muted">
                <Checkbox
                  size="md"
                  aria-label={labels.selectAll}
                  checked={keys.length > 0 && onPage === keys.length}
                  indeterminate={onPage > 0 && onPage < keys.length}
                  disabled={loading || failed || keys.length === 0}
                  onCheckedChange={(next) =>
                    setSelected(
                      next
                        ? [...new Set([...selected, ...keys])]
                        : selected.filter((key) => !keys.includes(key)),
                    )
                  }
                />
                <span aria-hidden>{labels.selectAll}</span>
              </label>
            ) : null}
            {sortMenu}
            {fields.length > 0 ? (
              <FilterBar fields={fields} value={filters} onValueChange={changeFilters} />
            ) : null}
          </div>
        ) : null}
        {selectable ? (
          <TableSelectionBar count={selected.length} formatCount={labels.selected}>
            {!manual && selected.length < total ? (
              <Button
                variant="ghost"
                onClick={() => setSelected([...new Set([...selected, ...sorted.map(getRowKey)])])}
              >
                {labels.selectAllMatching(total)}
              </Button>
            ) : null}
            <Button variant="ghost" onClick={() => setSelected([])}>
              {labels.clearSelection}
            </Button>
            {bulkActions?.(selected, () => setSelected([]))}
          </TableSelectionBar>
        ) : null}
        <Table
          aria-label={name}
          variant={variant}
          density={density}
          {...(narrow ? {} : { columns: tracks })}
          sort={sort}
          onSortChange={changeSort}
          loadingLabel={labels.loading}
          selectAllLabel={labels.selectAll}
          selectRowLabel={labels.selectRow}
          {...(selectable
            ? {
                renderCheckbox: drawCheckbox,
                selectedKeys: selected,
                onSelectedKeysChange: setSelected,
              }
            : {})}
        >
          {narrow ? null : (
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead
                    key={column.id}
                    align={column.align ?? 'start'}
                    {...(column.sortable && column.value ? { column: column.id } : {})}
                  >
                    {column.header}
                  </TableHead>
                ))}
                {rowActions ? (
                  <TableHead>
                    <span className="sr-only">{labels.actions}</span>
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
          )}
          <TableBody
            loading={loading}
            skeleton={skeleton}
            error={failed ? failure : undefined}
            empty={nothing}
          >
            {body}
          </TableBody>
        </Table>
        <TableFooter
          summary={
            loading || failed || total === 0
              ? ''
              : labels.showing(start + 1, Math.min(start + shown.length, total), total)
          }
        >
          {paged ? (
            <Pagination
              count={pages}
              page={current}
              onPageChange={(next) => setPage(next)}
              disabled={loading || failed}
            />
          ) : null}
        </TableFooter>
      </TableContainer>
    </div>
  );
}
