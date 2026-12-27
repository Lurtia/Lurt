import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Table, TableBody } from './table';
import { TableStackedRow } from './table-stacked-row';

describe('TableStackedRow', () => {
  it('puts a person, actions and a second line in one cell', () => {
    render(
      <Table aria-label="Members">
        <TableBody>
          <TableStackedRow
            name="Anna Kowalska"
            description="anna@lurt.dev"
            actions={<button>More</button>}
          >
            Admin
          </TableStackedRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole('cell')).toHaveTextContent('Anna Kowalskaanna@lurt.devMoreAdmin');
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('can be selected', async () => {
    render(
      <Table
        aria-label="Members"
        renderCheckbox={({ onCheckedChange, indeterminate: _, ...props }) => (
          <input
            {...props}
            type="checkbox"
            onChange={(event) => onCheckedChange(event.target.checked)}
          />
        )}
      >
        <TableBody>
          <TableStackedRow value="anna" name="Anna Kowalska">
            Admin
          </TableStackedRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getAllByRole('cell')).toHaveLength(1);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Anna Kowalska' }));
    expect(screen.getByRole('row')).toHaveAttribute('aria-selected', 'true');
  });
});
