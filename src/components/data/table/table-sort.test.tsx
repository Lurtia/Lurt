import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Table, TableBody, TableHeader, type TableProps } from './table';
import { TableCell, TableHead } from './table-cell';
import type { TableSort } from './table-context';
import { TableRow } from './table-row';

const names = ['Marek', 'Anna', 'Julia'];

function Members(props: TableProps) {
  const [sort, setSort] = useState<TableSort | null>(null);
  const sorted = [...names].sort();
  if (sort?.direction === 'descending') sorted.reverse();
  return (
    <Table aria-label="Members" onSortChange={setSort} {...props}>
      <TableHeader>
        <TableRow>
          <TableHead column="name">Member</TableHead>
          <TableHead column="role">Role</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {(sort ? sorted : names).map((name) => (
          <TableRow key={name}>
            <TableCell>{name}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const header = (name: string) => screen.getByRole('columnheader', { name });
const button = (name: string) => screen.getByRole('button', { name });
const cells = () => screen.getAllByRole('cell').map((cell) => cell.textContent);

describe('Table sorting', () => {
  it('only sorts by columns that ask for it', () => {
    render(<Members />);
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(header('Member')).not.toHaveAttribute('aria-sort');
  });

  it('cycles from ascending to descending to none', async () => {
    render(<Members />);
    await userEvent.click(button('Member'));
    expect(header('Member')).toHaveAttribute('aria-sort', 'ascending');
    expect(cells()).toEqual(['Anna', 'Julia', 'Marek']);
    await userEvent.click(button('Member'));
    expect(header('Member')).toHaveAttribute('aria-sort', 'descending');
    expect(cells()).toEqual(['Marek', 'Julia', 'Anna']);
    await userEvent.click(button('Member'));
    expect(header('Member')).not.toHaveAttribute('aria-sort');
    expect(cells()).toEqual(names);
  });

  it('moves to another column', async () => {
    render(<Members />);
    await userEvent.click(button('Member'));
    await userEvent.click(button('Role'));
    expect(header('Member')).not.toHaveAttribute('aria-sort');
    expect(header('Role')).toHaveAttribute('aria-sort', 'ascending');
  });

  it('works from the keyboard', async () => {
    render(<Members />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(header('Member')).toHaveAttribute('aria-sort', 'ascending');
  });

  it('can start sorted and be left uncontrolled', async () => {
    render(
      <Table aria-label="Members" defaultSort={{ column: 'name', direction: 'descending' }}>
        <TableHeader>
          <TableRow>
            <TableHead column="name">Member</TableHead>
          </TableRow>
        </TableHeader>
      </Table>,
    );
    expect(header('Member')).toHaveAttribute('aria-sort', 'descending');
    await userEvent.click(button('Member'));
    expect(header('Member')).not.toHaveAttribute('aria-sort');
  });

  it('can be controlled', async () => {
    const onSortChange = vi.fn();
    render(<Members sort={{ column: 'role', direction: 'ascending' }} onSortChange={onSortChange} />);
    await userEvent.click(button('Member'));
    expect(onSortChange).toHaveBeenCalledWith({ column: 'name', direction: 'ascending' });
    expect(header('Role')).toHaveAttribute('aria-sort', 'ascending');
    expect(header('Member')).not.toHaveAttribute('aria-sort');
  });
});
