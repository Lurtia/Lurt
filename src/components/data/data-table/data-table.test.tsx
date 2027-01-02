import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { DataTable, type DataTableColumn, type DataTableProps } from './data-table';
import * as stories from './data-table.stories';
import { filterFields, filterRows, sortRows } from './data-table-model';

interface Person {
  id: string;
  name: string;
  role: string;
  age: number | null;
}

const people: Person[] = [
  { id: 'a', name: 'Anna', role: 'Admin', age: 40 },
  { id: 'b', name: 'Borys', role: 'Viewer', age: null },
  { id: 'c', name: 'Celina', role: 'Viewer', age: 9 },
  { id: 'd', name: 'Dawid', role: 'Admin', age: 100 },
];

const columns: DataTableColumn<Person>[] = [
  { id: 'name', header: 'Name', value: (row) => row.name, sortable: true },
  { id: 'role', header: 'Role', value: (row) => row.role, filter: true },
  { id: 'age', header: 'Age', value: (row) => row.age, sortable: true, searchable: false },
];

function People(props: Partial<DataTableProps<Person>>) {
  return (
    <DataTable
      aria-label="People"
      columns={columns}
      rows={people}
      getRowKey={(row) => row.id}
      {...props}
    />
  );
}

/** The names of the rows on show, in their order. */
const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .filter((row) => !row.closest('[data-exiting]') && !row.hasAttribute('data-exiting'))
    .map((row) => within(row).getAllByRole('cell')[0]!.textContent);

describe('data table model', () => {
  it('sorts numbers by size and leaves the blank ones last, both ways', () => {
    const ids = (direction: 'ascending' | 'descending') =>
      sortRows(people, columns, { column: 'age', direction }).map((row) => row.id);
    expect(ids('ascending')).toEqual(['c', 'a', 'd', 'b']);
    expect(ids('descending')).toEqual(['d', 'a', 'c', 'b']);
  });

  it('searches only searchable columns and combines filters', () => {
    expect(filterRows(people, columns, '40', {})).toEqual([]);
    expect(filterRows(people, columns, ' VIEW ', {}).map((row) => row.id)).toEqual(['b', 'c']);
    expect(filterRows(people, columns, 'cel', { role: ['Admin'] })).toEqual([]);
  });

  it('counts the options of a filter', () => {
    expect(filterFields(people, columns, true)[0]!.options).toEqual([
      { value: 'Admin', label: 'Admin', count: 2 },
      { value: 'Viewer', label: 'Viewer', count: 2 },
    ]);
  });
});

describe('DataTable', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('pages the rows and says which are shown', async () => {
    const onPageChange = vi.fn();
    const user = userEvent.setup();
    render(<People pageSize={3} onPageChange={onPageChange} />);
    expect(names()).toEqual(['Anna', 'Borys', 'Celina']);
    expect(screen.getByText('Showing 1–3 of 4')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);
    await waitFor(() => expect(names()).toEqual(['Dawid']));
  });

  it('goes back to the first page for a new search', async () => {
    const onQueryChange = vi.fn();
    const user = userEvent.setup();
    render(<People pageSize={2} defaultPage={2} onQueryChange={onQueryChange} />);
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'a');
    expect(onQueryChange).toHaveBeenLastCalledWith('a');
    await waitFor(() => expect(names()).toEqual(['Anna', 'Celina']));
  });

  it('sorts from the header', async () => {
    const onSortChange = vi.fn();
    const user = userEvent.setup();
    render(<People onSortChange={onSortChange} />);
    await user.click(screen.getByRole('button', { name: 'Age' }));
    expect(onSortChange).toHaveBeenLastCalledWith({ column: 'age', direction: 'ascending' });
    expect(names()).toEqual(['Celina', 'Anna', 'Dawid', 'Borys']);
  });

  it('keeps a controlled query the parent does not change', async () => {
    const user = userEvent.setup();
    render(<People query="anna" />);
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'x');
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('anna');
    expect(names()).toEqual(['Anna']);
  });

  it('offers to clear a search that finds nothing', async () => {
    const user = userEvent.setup();
    render(<People defaultQuery="zzz" />);
    await user.click(await screen.findByRole('button', { name: 'Clear search and filters' }));
    await waitFor(() => expect(names()).toHaveLength(4));
  });

  it('filters by a chip', async () => {
    const user = userEvent.setup();
    render(<People />);
    await user.click(screen.getByRole('button', { name: /^Role/ }));
    await user.click(await screen.findByRole('menuitemcheckbox', { name: /Viewer/ }));
    await waitFor(() => expect(names()).toEqual(['Borys', 'Celina']));
  });

  it('selects across pages and hands the keys to the bulk actions', async () => {
    const remove = vi.fn();
    const user = userEvent.setup();
    render(
      <People
        selectable
        pageSize={2}
        bulkActions={(keys) => <button onClick={() => remove(keys)}>Remove</button>}
      />,
    );
    await user.click(screen.getByRole('checkbox', { name: 'Select Anna' }));
    await user.click(screen.getByRole('button', { name: 'Select all 4' }));
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(remove).toHaveBeenCalledWith(['a', 'b', 'c', 'd']);
  });

  it('leaves the rows as they come with manual', () => {
    render(<People manual totalRows={40} rows={people.slice(0, 2)} defaultQuery="zzz" />);
    expect(names()).toEqual(['Anna', 'Borys']);
    expect(screen.getByText('Showing 1–2 of 40')).toBeInTheDocument();
  });

  it('shows loading, error with retry, and empty', async () => {
    const retry = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<People loading />);
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    rerender(<People error onRetry={retry} />);
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalled();
    rerender(<People rows={[]} />);
    expect(await screen.findByText('Nothing here yet')).toBeInTheDocument();
    await waitFor(() => expectNoA11yViolations());
  });

  it('presses a row with the keyboard', async () => {
    const onRowClick = vi.fn();
    const user = userEvent.setup();
    render(<People onRowClick={onRowClick} />);
    screen.getAllByRole('row')[1]!.focus();
    await user.keyboard('{Enter}');
    expect(onRowClick).toHaveBeenCalledWith(people[0], expect.anything());
  });

  it('forwards its ref and attributes', () => {
    const ref = createRef<HTMLDivElement>();
    render(<People ref={ref} data-testid="box" className="mine" />);
    expect(screen.getByTestId('box')).toBe(ref.current);
    expect(ref.current).toHaveClass('mine');
  });
});
