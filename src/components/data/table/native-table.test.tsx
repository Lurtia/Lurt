import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations } from '../../../test/a11y';
import { NativeTable, NativeTableBody, NativeTableHead } from './native-table';

function Table({ names }: { names: string[] }) {
  return (
    <NativeTable aria-label="Members">
      <thead>
        <tr>
          <NativeTableHead>Name</NativeTableHead>
        </tr>
      </thead>
      <NativeTableBody>
        {names.map((name) => (
          <tr key={name}>
            <td>{name}</td>
          </tr>
        ))}
      </NativeTableBody>
    </NativeTable>
  );
}

const cells = () => screen.queryAllByRole('cell').map((cell) => cell.textContent);

describe('NativeTable', () => {
  it('is a real table, named by its label', () => {
    render(<Table names={['Anna', 'Marek']} />);
    const table = screen.getByRole('table', { name: 'Members' });
    expect(table.tagName).toBe('TABLE');
    expect(table).toHaveAttribute('data-variant', 'tiled');
    expect(table).toHaveAttribute('data-density', 'default');
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('scope', 'col');
    expect(cells()).toEqual(['Anna', 'Marek']);
  });

  it('forwards to the table and merges the class', () => {
    const ref = createRef<HTMLTableElement>();
    render(
      <NativeTable ref={ref} id="t" className="table-fixed" variant="simple" density="compact">
        <caption>Members</caption>
      </NativeTable>,
    );
    expect(ref.current).toBe(screen.getByRole('table', { name: 'Members' }));
    expect(ref.current).toHaveClass('native-table', 'table-fixed');
    expect(ref.current).toHaveAttribute('id', 't');
    expect(ref.current).toHaveAttribute('data-variant', 'simple');
    expect(ref.current).toHaveAttribute('data-density', 'compact');
  });

  it('forwards the ref of the body', () => {
    const ref = createRef<HTMLTableSectionElement>();
    render(
      <NativeTable aria-label="Members">
        <NativeTableBody ref={ref} data-testid="body" />
      </NativeTable>,
    );
    expect(ref.current).toBe(screen.getByTestId('body'));
  });

  it('adds, sorts and removes rows', () => {
    const { rerender } = render(<Table names={['Anna', 'Marek']} />);
    rerender(<Table names={['Marek', 'Julia', 'Anna']} />);
    expect(cells()).toEqual(['Marek', 'Julia', 'Anna']);
    // Without animations a removed row is gone at once.
    rerender(<Table names={['Julia']} />);
    expect(cells()).toEqual(['Julia']);
    rerender(<Table names={[]} />);
    expect(cells()).toEqual([]);
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<Table names={['Anna']} />);
    await expectNoA11yViolations(container);
  });
});

describe('NativeTableHead', () => {
  const head = (props: React.ComponentProps<typeof NativeTableHead>) =>
    render(
      <table>
        <thead>
          <tr>
            <NativeTableHead {...props}>Points</NativeTableHead>
          </tr>
        </thead>
      </table>,
    );

  it('is a plain header without onSort', () => {
    head({});
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader')).not.toHaveAttribute('aria-sort');
  });

  it('is a sort button with onSort, by pointer and by keyboard', async () => {
    const user = userEvent.setup();
    const onSort = vi.fn();
    head({ onSort, sortDirection: false });
    await user.click(screen.getByRole('button', { name: 'Points' }));
    await user.keyboard('{Enter}');
    expect(onSort).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('columnheader')).not.toHaveAttribute('aria-sort');
  });

  it('says how the column is sorted', () => {
    head({ onSort: () => {}, sortDirection: 'descending', align: 'end' });
    expect(screen.getByRole('columnheader')).toHaveAttribute('aria-sort', 'descending');
    expect(screen.getByRole('columnheader')).toHaveClass('text-end');
  });
});
