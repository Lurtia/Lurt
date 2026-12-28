import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TableContainer, TableFooter, TableToolbar } from './table-container';
import { TableSelectionBar } from './table-selection-bar';

describe('TableContainer', () => {
  it('frames a title, actions and a footer', () => {
    render(
      <TableContainer>
        <TableToolbar title="Members" description="People with access.">
          <button>Invite</button>
        </TableToolbar>
        <TableFooter summary="Showing 4 of 24 members">
          <button>Next</button>
        </TableFooter>
      </TableContainer>,
    );
    expect(screen.getByRole('heading', { name: 'Members' })).toBeInTheDocument();
    expect(screen.getByText('People with access.')).toBeInTheDocument();
    expect(screen.getByText('Showing 4 of 24 members')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
  });
});

describe('TableSelectionBar', () => {
  const bar = (count: number) => (
    <TableSelectionBar count={count}>
      <button>Remove</button>
    </TableSelectionBar>
  );

  it('is closed until something is selected', () => {
    render(bar(0));
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('opens with the count and announces it, then closes', async () => {
    const { rerender } = render(bar(0));
    rerender(bar(2));
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('2 selected on this page');
    rerender(bar(0));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('words the count as you like', () => {
    render(<TableSelectionBar count={3} formatCount={(count) => `${count} files`} />);
    expect(screen.getByRole('status')).toHaveTextContent('3 files');
  });
});
