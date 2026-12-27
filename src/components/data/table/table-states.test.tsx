import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Table, TableBody, TableHeader, type TableBodyProps } from './table';
import { TableCell, TableHead } from './table-cell';
import { TableEmpty } from './table-empty';
import { TableRow } from './table-row';

function Members({ names = ['Anna'], ...props }: TableBodyProps & { names?: string[] }) {
  return (
    <Table aria-label="Members">
      <TableHeader>
        <TableRow>
          <TableHead>Member</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody
        skeleton={
          <TableRow key="1">
            <TableCell>Placeholder</TableCell>
          </TableRow>
        }
        empty={<TableEmpty title="No members found" action={<button>Clear search</button>} />}
        {...props}
      >
        {names.map((name) => (
          <TableRow key={name}>
            <TableCell>{name}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const gone = (text: string) =>
  waitFor(() => expect(screen.queryByText(text)).not.toBeInTheDocument());

describe('Table states', () => {
  it('swaps the rows for placeholders while loading, and back', async () => {
    const { rerender } = render(<Members />);
    const table = screen.getByRole('table');
    expect(table).not.toHaveAttribute('aria-busy');

    rerender(<Members loading />);
    expect(table).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Placeholder')).toBeInTheDocument();
    await gone('Anna');

    rerender(<Members />);
    expect(table).not.toHaveAttribute('aria-busy');
    expect(screen.getByText('Anna')).toBeInTheDocument();
    await gone('Placeholder');
  });

  it('says when there is nothing to show', async () => {
    const { rerender } = render(<Members />);
    expect(screen.queryByText('No members found')).not.toBeInTheDocument();
    rerender(<Members names={[]} />);
    expect(screen.getByText('No members found')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();
    await gone('Anna');
    rerender(<Members />);
    await gone('No members found');
  });

  it('shows an error instead of the rows, without the header', async () => {
    const { rerender } = render(<Members />);
    rerender(<Members error={<TableEmpty tone="danger" title="Couldn't load members" />} />);
    expect(screen.getByText("Couldn't load members")).toBeInTheDocument();
    await gone('Member');
    await gone('Anna');
    rerender(<Members />);
    expect(screen.getByRole('columnheader', { name: 'Member' })).toBeInTheDocument();
  });
});
