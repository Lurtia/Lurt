import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Table, TableBody, TableHeader, type TableProps } from './table';
import { TableCell, TableHead, TablePerson } from './table-cell';
import { TableRow } from './table-row';

const people = [
  { id: 'anna', name: 'Anna Kowalska', role: 'Admin' },
  { id: 'marek', name: 'Marek Nowak', role: 'Developer' },
  { id: 'julia', name: 'Julia Sikora', role: 'Designer' },
];

function Members({ rows = people, ...props }: TableProps & { rows?: typeof people }) {
  return (
    <Table aria-label="Members" {...props}>
      <TableHeader>
        <TableRow>
          <TableHead>Member</TableHead>
          <TableHead>Role</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((person) => (
          <TableRow key={person.id}>
            <TableCell>
              <TablePerson name={person.name} description={`${person.id}@lurt.dev`} />
            </TableCell>
            <TableCell>{person.role}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const row = (name: string) => screen.getByRole('row', { name: new RegExp(name) });

describe('Table', () => {
  it('has its element in the ref by the time the mount effects of the caller run', () => {
    const seen: (string | null | undefined)[] = [];
    function Caller() {
      const ref = useRef<HTMLDivElement>(null);
      useLayoutEffect(() => void seen.push(ref.current?.dataset.slot), []);
      useEffect(() => void seen.push(ref.current?.dataset.slot), []);
      return <Members ref={ref} />;
    }
    render(<Caller />);
    expect(seen).toEqual(['table', 'table']);

    const callback = vi.fn();
    render(<Members ref={callback} />);
    expect(callback.mock.calls).toEqual([[expect.any(HTMLDivElement)]]);
  });

  it('has the roles of a table', () => {
    render(<Members />);
    expect(screen.getByRole('table', { name: 'Members' })).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader')).toHaveLength(2);
    expect(screen.getAllByRole('row')).toHaveLength(4);
    expect(within(row('Anna')).getAllByRole('cell')).toHaveLength(2);
  });

  it('is tiled by default', () => {
    render(<Members />);
    expect(row('Anna')).toHaveClass('bg-row', 'min-h-17', 'motion-row');
  });

  it('can be simple', () => {
    render(<Members variant="simple" />);
    expect(row('Anna')).toHaveClass('min-h-12');
    expect(row('Anna')).not.toHaveClass('bg-row');
    expect(screen.getAllByRole('row')[0]).toHaveClass('bg-table-header');
  });

  it('has lower rows when compact, and the same header', () => {
    const { rerender } = render(<Members density="compact" />);
    expect(row('Anna')).toHaveClass('min-h-12');
    expect(row('Anna')).not.toHaveClass('min-h-17');
    expect(screen.getAllByRole('row')[0]).toHaveClass('min-h-11');

    rerender(<Members density="compact" variant="simple" />);
    expect(row('Anna')).toHaveClass('min-h-10');
    expect(screen.getAllByRole('row')[0]).toHaveClass('min-h-10');
  });

  it('fades out the lines next to a hovered row in the simple table', () => {
    render(<Members variant="simple" />);
    expect(row('Anna')).toHaveClass(
      'before:motion-tile',
      // The first row has no line to show.
      'first:before:opacity-0',
      'not-data-disabled:hover:before:opacity-0',
      '[@media(hover:hover)]:[[data-slot=table-row]:not([data-disabled]):hover+&]:before:opacity-0',
    );
  });

  it('gives every row the column widths', () => {
    render(<Members columns="300px 1fr" />);
    for (const each of screen.getAllByRole('row')) {
      expect(each).toHaveStyle({ gridTemplateColumns: '300px 1fr' });
    }
  });

  it('removes a row and adds one', async () => {
    const { rerender } = render(<Members />);
    rerender(<Members rows={people.slice(1)} />);
    await waitFor(() => expect(screen.queryByText('Anna Kowalska')).not.toBeInTheDocument());
    rerender(<Members />);
    expect(screen.getAllByRole('row')[1]).toHaveTextContent('Anna Kowalska');
  });

  it('keeps a removed row, out of reach, until it has collapsed', async () => {
    let finish = () => {};
    const animate = vi.fn(() => ({
      finished: new Promise<void>((resolve) => {
        finish = resolve;
      }),
      cancel: vi.fn(),
    }));
    Element.prototype.animate = animate as unknown as Element['animate'];
    try {
      const { rerender } = render(<Members />);
      rerender(<Members rows={people.slice(1)} />);
      const leaving = screen.getByText('Anna Kowalska').closest('[data-slot="table-row"]');
      expect(leaving).toHaveAttribute('data-exiting');
      expect(leaving).toHaveAttribute('aria-hidden', 'true');
      finish();
      await waitFor(() => expect(screen.queryByText('Anna Kowalska')).not.toBeInTheDocument());
    } finally {
      delete (Element.prototype as Partial<Element>).animate;
    }
  });

  it('presses a clickable row, but not through its buttons', async () => {
    const onClick = vi.fn();
    render(
      <Table aria-label="Files">
        <TableBody>
          <TableRow onClick={onClick}>
            <TableCell>Report</TableCell>
            <TableCell>
              <button type="button">More</button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    await userEvent.tab();
    expect(row('Report')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await userEvent.click(screen.getByText('Report'));
    expect(onClick).toHaveBeenCalledTimes(3);
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('does not press a disabled row', async () => {
    const onClick = vi.fn();
    render(
      <Table aria-label="Files">
        <TableBody>
          <TableRow disabled onClick={onClick}>
            <TableCell>Report</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    await userEvent.click(screen.getByText('Report'));
    expect(row('Report')).toHaveAttribute('aria-disabled', 'true');
    expect(row('Report')).not.toHaveAttribute('tabindex');
    expect(onClick).not.toHaveBeenCalled();
  });
});
