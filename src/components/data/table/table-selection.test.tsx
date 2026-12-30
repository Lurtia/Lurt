import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Table, TableBody, TableHeader, type TableProps } from './table';
import { TableCell, TableHead } from './table-cell';
import { TableRow } from './table-row';
import type { TableCheckboxProps } from './table-selection';

const renderCheckbox = ({ checked, indeterminate, onCheckedChange, ...props }: TableCheckboxProps) => (
  <input
    {...props}
    type="checkbox"
    checked={checked}
    data-indeterminate={indeterminate || undefined}
    onChange={(event) => onCheckedChange(event.target.checked)}
  />
);

function Members({ rows = ['Anna', 'Marek', 'Julia'], ...props }: TableProps & { rows?: string[] }) {
  return (
    <Table aria-label="Members" renderCheckbox={renderCheckbox} {...props}>
      <TableHeader>
        <TableRow>
          <TableHead>Member</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((name) => (
          <TableRow key={name} value={name.toLowerCase()} label={name} disabled={name === 'Julia'}>
            <TableCell>{name}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const box = (name: string) => screen.getByRole('checkbox', { name });
const all = () => box('Select all rows');
const row = (name: string) => screen.getByRole('row', { name: new RegExp(`${name}$`) });

describe('Table selection', () => {
  it('has no check column without renderCheckbox', () => {
    render(<Table aria-label="x" />);
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('adds a 56px check column', () => {
    render(<Members columns="1fr" />);
    for (const each of screen.getAllByRole('row')) {
      expect(each.style.gridTemplateColumns).toBe('var(--table-check-width) 1fr');
    }
    expect(screen.getByRole('table').style.getPropertyValue('--table-check-width')).toBe('3.5rem');
  });

  // Counted, not timed: a new map for every row copies all those before it.
  it('takes its rows on without going through all of them for each one', () => {
    const rows = Array.from({ length: 500 }, (_, index) => `Row ${index}`);
    const set = vi.spyOn(Map.prototype, 'set');
    render(<Members rows={rows} />);
    // The registry holds a row's key and whether it is disabled, and a copy of a
    // map sets every entry anew.
    const written = set.mock.calls.filter(
      ([key, value]) => typeof value === 'boolean' && String(key).startsWith('row '),
    ).length;
    set.mockRestore();
    expect(written).toBeGreaterThanOrEqual(rows.length);
    expect(written).toBeLessThan(rows.length * 4);
  });

  it('selects a row', async () => {
    const onSelectedKeysChange = vi.fn();
    render(<Members onSelectedKeysChange={onSelectedKeysChange} />);
    await userEvent.click(box('Select Anna'));
    expect(onSelectedKeysChange).toHaveBeenLastCalledWith(['anna']);
    expect(row('Anna')).toHaveAttribute('aria-selected', 'true');
    expect(row('Anna')).toHaveClass('data-selected:bg-row-selected');
    expect(all()).toHaveAttribute('data-indeterminate');
    await userEvent.click(box('Select Anna'));
    expect(row('Anna')).not.toHaveAttribute('aria-selected');
    expect(all()).not.toHaveAttribute('data-indeterminate');
  });

  it('selects and clears every row that is not disabled', async () => {
    const onSelectedKeysChange = vi.fn();
    render(<Members onSelectedKeysChange={onSelectedKeysChange} />);
    await userEvent.click(all());
    expect(onSelectedKeysChange).toHaveBeenLastCalledWith(['anna', 'marek']);
    expect(all()).toBeChecked();
    expect(box('Select Julia')).toBeDisabled();
    await userEvent.click(all());
    expect(onSelectedKeysChange).toHaveBeenLastCalledWith([]);
  });

  it('keeps what was selected on another page', async () => {
    const onSelectedKeysChange = vi.fn();
    render(<Members defaultSelectedKeys={['piotr']} onSelectedKeysChange={onSelectedKeysChange} />);
    await userEvent.click(all());
    expect(onSelectedKeysChange).toHaveBeenLastCalledWith(['piotr', 'anna', 'marek']);
    await userEvent.click(all());
    expect(onSelectedKeysChange).toHaveBeenLastCalledWith(['piotr']);
  });

  it('follows the rows that are there', async () => {
    const { rerender } = render(<Members selectedKeys={['anna']} />);
    expect(all()).not.toBeChecked();
    rerender(<Members selectedKeys={['anna']} rows={['Anna']} />);
    await waitFor(() => expect(all()).toBeChecked());
  });

  it('works through the keys it is given, drawn or not', async () => {
    const onSelectedKeysChange = vi.fn();
    render(
      <Members
        rows={['Anna']}
        allKeys={['anna', 'marek', 'zofia']}
        defaultSelectedKeys={['piotr', 'anna']}
        onSelectedKeysChange={onSelectedKeysChange}
      />,
    );
    // Every row that is drawn is selected, but not every row there is.
    expect(all()).not.toBeChecked();
    expect(all()).toHaveAttribute('data-indeterminate');
    await userEvent.click(all());
    expect(onSelectedKeysChange).toHaveBeenLastCalledWith(['piotr', 'anna', 'marek', 'zofia']);
    expect(all()).toBeChecked();
    await userEvent.click(all());
    expect(onSelectedKeysChange).toHaveBeenLastCalledWith(['piotr']);
  });

  it('can be controlled', async () => {
    render(<Members selectedKeys={['marek']} />);
    await userEvent.click(box('Select Anna'));
    expect(box('Select Anna')).not.toBeChecked();
    expect(box('Select Marek')).toBeChecked();
  });
});
