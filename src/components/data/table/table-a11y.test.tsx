// Names, announcements, focus, forwarding and edge cases. Contrast, size, motion,
// forced colours, direction, zoom and touch need a browser: table.e2e.ts.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Table, TableBody, TableHeader, type TableBodyProps, type TableProps } from './table';
import { TableCell, TableHead } from './table-cell';
import { TableFooter } from './table-container';
import { TableEmpty } from './table-empty';
import { TableRow } from './table-row';
import type { TableCheckboxProps } from './table-selection';
import { TableSelectionBar } from './table-selection-bar';
import * as stories from './table.stories';

const renderCheckbox = ({
  checked,
  indeterminate: _,
  onCheckedChange,
  ...props
}: TableCheckboxProps) => (
  <input
    {...props}
    type="checkbox"
    checked={checked}
    onChange={(event) => onCheckedChange(event.target.checked)}
  />
);

const all = ['Anna', 'Marek', 'Julia'];

function Members({
  names = all,
  table,
  body,
  check,
}: {
  names?: string[];
  table?: Partial<TableProps>;
  body?: TableBodyProps;
  check?: ReactNode;
}) {
  return (
    <Table aria-label="Members" renderCheckbox={renderCheckbox} {...table}>
      <TableHeader>
        <TableRow {...(check === undefined ? {} : { check })}>
          <TableHead column="name">Member</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody
        skeleton={
          <TableRow key="skeleton">
            <TableCell>Placeholder</TableCell>
          </TableRow>
        }
        empty={<TableEmpty title="No members found" action={<button>Clear search</button>} />}
        {...body}
      >
        {names.map((name) => (
          <TableRow key={name} value={name} label={name}>
            <TableCell>{name}</TableCell>
            <TableCell>
              <button type="button">Edit {name}</button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const error = <TableEmpty tone="danger" title="Couldn't load" description="Try again." />;
const button = (name: string) => screen.getByRole('button', { name });
const box = (name: string) => screen.getByRole('checkbox', { name });
const said = () => screen.getByRole('status');

describe('Table accessibility', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories), 30_000);

  it('is accessible in the states its stories do not show', async () => {
    const { rerender } = render(<Members check={<span />} body={{ loading: true }} />);
    await waitFor(() => expect(screen.queryByText('Anna')).not.toBeInTheDocument());
    await expectNoA11yViolations();
    rerender(<Members body={{ error }} />);
    await waitFor(() => expect(screen.queryByText('Placeholder')).not.toBeInTheDocument());
    await expectNoA11yViolations();
  });

  it('names the check column while its checkbox is not there', () => {
    const { rerender } = render(<Members />);
    const column = () => screen.getAllByRole('columnheader')[0];
    expect(column()).toHaveAccessibleName('Select all rows');
    rerender(<Members check={<span />} />);
    expect(column()).toHaveAccessibleName('Selection');
  });

  it('takes its words from you', () => {
    const table = {
      selectAllLabel: 'Zaznacz wszystkie',
      selectRowLabel: (label: string) => `Zaznacz: ${label}`,
      selectionColumnLabel: 'Zaznaczenie',
      loadingLabel: 'Ładowanie',
    };
    const { rerender } = render(<Members table={table} />);
    expect(box('Zaznacz wszystkie')).toBeInTheDocument();
    expect(box('Zaznacz: Anna')).toBeInTheDocument();
    rerender(<Members table={table} check={<span />} body={{ loading: true }} />);
    expect(screen.getAllByRole('columnheader')[0]).toHaveAccessibleName('Zaznaczenie');
    expect(said()).toHaveTextContent('Ładowanie');
  });

  it('says what took the place of the rows', () => {
    const { rerender } = render(<Members />);
    expect(said()).toBeEmptyDOMElement();
    rerender(<Members body={{ loading: true }} />);
    expect(said()).toHaveTextContent(/^Loading$/);
    rerender(<Members body={{ error }} />);
    expect(said()).toHaveTextContent(/^Couldn't load\. Try again\.$/);
    rerender(<Members names={[]} />);
    expect(said()).toHaveTextContent(/^No members found\.$/);
    rerender(<Members />);
    expect(said()).toBeEmptyDOMElement();
    // The region is outside the table, which holds rows only.
    expect(screen.getByRole('table')).not.toContainElement(said());
  });

  it('reads out a new summary under the table', () => {
    render(<TableFooter summary="Showing 2 of 24" />);
    expect(said()).toHaveTextContent('Showing 2 of 24');
  });

  it('has the summary region before there is a summary, or it is not announced', () => {
    const { rerender } = render(<TableFooter />);
    const region = said();
    expect(region).not.toHaveTextContent(/\S/);
    rerender(<TableFooter summary="Showing 2 of 24" />);
    expect(said()).toBe(region);
    expect(region).toHaveTextContent('Showing 2 of 24');
  });

  it('fades in a summary of elements whose text or numbers change', () => {
    const summary = (count: number) => (
      <TableFooter
        summary={
          <>
            Showing <b>{count}</b>
          </>
        }
      />
    );
    const { rerender } = render(summary(1));
    const first = said().querySelector('b');
    rerender(summary(1));
    expect(said().querySelectorAll('b')).toHaveLength(1);
    expect(said().querySelector('b')).toBe(first);
    rerender(summary(2));
    // The new one; the old one is gone at once where nothing animates.
    expect(said()).toHaveTextContent('Showing 2');
    expect(said().querySelector('b')).not.toBe(first);
  });

  it('keeps the action of an empty state, and its focus, while its texts change', () => {
    const state = (title: string, busy: boolean) => (
      <Members
        names={[]}
        body={{
          empty: (
            <TableEmpty title={title} action={<button aria-busy={busy}>Clear search</button>} />
          ),
        }}
      />
    );
    const { rerender } = render(state('Nothing for a', false));
    button('Clear search').focus();
    rerender(state('Nothing for ab', true));
    expect(button('Clear search')).toHaveFocus();
    expect(said()).toHaveTextContent(/^Nothing for ab\.$/);
  });

  it('keeps the place of a summary, and takes none without one', () => {
    const { rerender } = render(<TableFooter />);
    expect(said()).not.toHaveClass('flex-1');
    rerender(<TableFooter summary="" />);
    expect(said()).toHaveClass('flex-1');
    rerender(<TableFooter />);
    expect(said()).toHaveClass('flex-1');
  });
});

describe('Table focus', () => {
  it('moves to the same control of the next row when a row goes', () => {
    const { rerender } = render(<Members />);
    button('Edit Marek').focus();
    rerender(<Members names={['Anna', 'Julia']} />);
    expect(button('Edit Julia')).toHaveFocus();
    rerender(<Members names={['Anna']} />);
    expect(button('Edit Anna')).toHaveFocus();
  });

  it('keeps to the checkbox when the focus was on one', () => {
    const { rerender } = render(<Members />);
    box('Select Anna').focus();
    rerender(<Members names={['Marek', 'Julia']} />);
    expect(box('Select Marek')).toHaveFocus();
  });

  it('goes to what replaced the last row, and back to the rows', () => {
    const { rerender } = render(<Members names={['Anna']} />);
    button('Edit Anna').focus();
    rerender(<Members names={[]} />);
    expect(button('Clear search')).toHaveFocus();
    rerender(<Members />);
    expect(box('Select Anna')).toHaveFocus();
  });

  it('stays on the table while there is nothing to hold it', () => {
    const { rerender } = render(<Members />);
    button('Edit Anna').focus();
    rerender(<Members body={{ loading: true }} />);
    expect(screen.getByRole('table')).toHaveFocus();
  });

  it('leaves the header as the header folds under an error', () => {
    const { rerender } = render(<Members />);
    button('Member').focus();
    rerender(
      <Members body={{ error: <TableEmpty title="Failed" action={<button>Retry</button>} /> }} />,
    );
    expect(button('Retry')).toHaveFocus();
  });

  it('is left alone when it is somewhere else', () => {
    const page = (names: string[]) => (
      <>
        <input aria-label="Search" />
        <Members names={names} />
      </>
    );
    const { rerender } = render(page(all));
    screen.getByRole('textbox').focus();
    rerender(page([]));
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('passes over a control that does not take it', () => {
    const rows = (names: string[]) => (
      <Table aria-label="x">
        <TableBody>
          {names.map((name) => (
            <TableRow key={name}>
              <TableCell>
                <button type="button">Edit {name}</button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
    const { rerender } = render(rows(all));
    button('Edit Anna').focus();
    // Hidden, as with a button only shown on wider screens: focusing it does nothing.
    button('Edit Marek').focus = () => {};
    rerender(rows(['Marek', 'Julia']));
    expect(button('Edit Julia')).toHaveFocus();
  });

  it('moves it on once a dialog of a removed row drops it', async () => {
    const page = (names: string[], open: boolean) => (
      <>
        <Members names={names} />
        {open ? (
          <div role="dialog" aria-label="Sure?">
            <button type="button">Yes</button>
          </div>
        ) : null}
      </>
    );
    const { rerender } = render(page(all, false));
    button('Edit Marek').focus();
    rerender(page(all, true));
    button('Yes').focus();
    rerender(page(['Anna', 'Julia'], true));
    // Not while the dialog still has it.
    expect(button('Yes')).toHaveFocus();
    rerender(page(['Anna', 'Julia'], false));
    await waitFor(() => expect(button('Edit Julia')).toHaveFocus());
  });

  it('moves on from a check column that is taken away', () => {
    const table = (selecting: boolean, onClick?: () => void) => (
      <Table aria-label="x" {...(selecting ? { renderCheckbox } : {})}>
        <TableBody>
          <TableRow key="a" value="a" label="Anna" {...(onClick ? { onClick } : {})}>
            <TableCell>
              <button type="button">Edit</button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    const { rerender, unmount } = render(table(true));
    box('Select Anna').focus();
    rerender(table(false));
    expect(button('Edit')).toHaveFocus();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    unmount();

    // A row that can be pressed keeps it.
    const clickable = render(table(true, () => {}));
    box('Select Anna').focus();
    clickable.rerender(table(false, () => {}));
    expect(screen.getByRole('row')).toHaveFocus();
  });

  it('moves on from a selection bar that closes', async () => {
    function Bar() {
      const [count, setCount] = useState(1);
      return (
        <>
          <input aria-label="Search" />
          <TableSelectionBar count={count}>
            <button onClick={() => setCount(0)}>Clear</button>
          </TableSelectionBar>
          <button>Next thing</button>
        </>
      );
    }
    render(<Bar />);
    await userEvent.click(button('Clear'));
    expect(button('Next thing')).toHaveFocus();
  });
});

describe('Table forwarding', () => {
  it('gives ref, attributes and handlers to the elements', () => {
    const refs = {
      table: createRef<HTMLDivElement>(),
      header: createRef<HTMLDivElement>(),
      body: createRef<HTMLDivElement>(),
      row: createRef<HTMLDivElement>(),
      cell: createRef<HTMLDivElement>(),
    };
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <Table ref={refs.table} aria-label="x" id="t" data-test="table" aria-busy tabIndex={-1}>
        <TableHeader ref={refs.header} id="h" data-test="header" style={{ color: 'red' }}>
          <TableRow>
            <TableHead>Member</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody ref={refs.body} id="b" onFocus={onFocus} onBlur={onBlur}>
          <TableRow
            key="a"
            ref={refs.row}
            aria-selected="false"
            onClick={() => {}}
            onKeyDown={onKeyDown}
          >
            <TableCell ref={refs.cell} className="mine">
              Anna
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(refs.table.current).toBe(screen.getByRole('table'));
    expect(refs.table.current).toHaveAttribute('id', 't');
    expect(refs.table.current).toHaveAttribute('data-test', 'table');
    expect(refs.table.current).toHaveAttribute('aria-busy', 'true');
    expect(refs.table.current).toHaveAttribute('tabindex', '-1');
    expect(refs.header.current).toHaveAttribute('role', 'rowgroup');
    expect(refs.header.current).toHaveAttribute('id', 'h');
    expect(refs.header.current).toHaveAttribute('data-test', 'header');
    expect(refs.header.current!.style.color).toBe('red');
    expect(refs.body.current).toHaveAttribute('id', 'b');
    expect(refs.row.current).toHaveAttribute('aria-selected', 'false');
    expect(refs.cell.current).toHaveClass('mine');

    act(() => refs.row.current!.focus());
    expect(onFocus).toHaveBeenCalled();
    fireEvent.keyDown(refs.row.current!, { key: 'a' });
    expect(onKeyDown).toHaveBeenCalled();
    act(() => refs.row.current!.blur());
    expect(onBlur).toHaveBeenCalled();
  });

  it('leaves a key the caller has dealt with', () => {
    const onClick = vi.fn();
    render(
      <Table aria-label="x">
        <TableBody>
          <TableRow key="a" onClick={onClick} onKeyDown={(event) => event.preventDefault()}>
            <TableCell>Anna</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    fireEvent.keyDown(screen.getByRole('row'), { key: 'Enter' });
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('Table edge cases', () => {
  it('puts the label of a sorted column where the column is aligned', () => {
    render(
      <Table aria-label="x">
        <TableHeader>
          <TableRow>
            <TableHead column="name">Name</TableHead>
            <TableHead column="seats" align="end">
              Seats
            </TableHead>
          </TableRow>
        </TableHeader>
      </Table>,
    );
    expect(button('Seats')).toHaveClass('justify-end');
    expect(button('Name')).not.toHaveClass('justify-end');
  });

  it('does not press a row through any control in it', async () => {
    const onClick = vi.fn();
    render(
      <Table aria-label="x">
        <TableBody>
          <TableRow key="a" onClick={onClick}>
            <TableCell>
              <span role="switch" aria-checked="false" aria-label="On" />
              <span role="button">Custom</span>
              <span role="menuitemcheckbox" aria-checked="false">
                Menu
              </span>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    for (const role of ['switch', 'button', 'menuitemcheckbox']) {
      await userEvent.click(screen.getByRole(role));
    }
    expect(onClick).not.toHaveBeenCalled();
  });

  it('presses a row that sits inside a label', () => {
    const onClick = vi.fn();
    render(
      <label>
        <Table aria-label="x">
          <TableBody>
            <TableRow key="a" onClick={onClick}>
              <TableCell>Anna</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </label>,
    );
    fireEvent.click(screen.getByText('Anna'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('counts only the rows that stay for "select all"', async () => {
    // A row on its way out is still in the DOM, and must not be selected.
    const finished = new Promise<void>(() => {});
    Element.prototype.animate = (() => ({ finished, cancel() {} })) as unknown as Element['animate'];
    try {
      const onSelectedKeysChange = vi.fn();
      const table = { onSelectedKeysChange };
      const { rerender } = render(<Members table={table} />);
      rerender(<Members table={table} names={['Anna', 'Julia']} />);
      await userEvent.click(box('Select all rows'));
      expect(onSelectedKeysChange).toHaveBeenLastCalledWith(['Anna', 'Julia']);
    } finally {
      delete (Element.prototype as Partial<Element>).animate;
    }
  });

  it('holds up under Strict Mode', async () => {
    const page = (names: string[]) => (
      <StrictMode>
        <Members names={names} />
      </StrictMode>
    );
    const { rerender } = render(page(all));
    rerender(page(['Anna']));
    await waitFor(() => expect(screen.queryByText('Marek')).not.toBeInTheDocument());
    await userEvent.click(box('Select all rows'));
    expect(box('Select Anna')).toBeChecked();
  });

  it('renders empty, one row and hundreds', async () => {
    const { rerender } = render(<Members names={[]} />);
    expect(screen.getByText('No members found')).toBeInTheDocument();
    rerender(<Members names={['']} />);
    await waitFor(() => expect(screen.queryByText('No members found')).not.toBeInTheDocument());
    rerender(<Members names={Array.from({ length: 300 }, (_, index) => `Row ${index}`)} />);
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(301));
  });

  it('keeps a smallest width for its columns, which the caller can change', () => {
    render(
      <Table aria-label="x">
        <TableBody>
          <TableRow key="a">
            <TableCell>One</TableCell>
            <TableCell>Two</TableCell>
          </TableRow>
          <TableRow key="b" style={{ minWidth: 0 }}>
            <TableCell>One</TableCell>
            <TableCell>Two</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    const [floored, own] = screen.getAllByRole('row');
    expect(floored!.getAttribute('style')).toContain('min-width: calc(');
    expect(own!.style.minWidth).toBe('0px');
  });

  it('can be unmounted while a row is leaving', () => {
    const { rerender, unmount } = render(<Members />);
    rerender(<Members names={['Anna']} />);
    expect(() => unmount()).not.toThrow();
  });

  it('renders on the server in the state it opens in', () => {
    const loading = renderToString(<Members body={{ loading: true }} />);
    expect(loading).toContain('aria-busy="true"');
    const failed = renderToString(<Members body={{ error }} />);
    expect(failed).not.toContain('columnheader');
    expect(failed).toContain('Couldn&#x27;t load');
  });
});
