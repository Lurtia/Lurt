import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Pagination, PaginationItem } from './pagination';
import { paginationRange } from './pagination-range';

const page = (number: number) => screen.getByRole('button', { name: `Page ${number}` });
const previous = () => screen.getByRole('button', { name: 'Previous page' });
const next = () => screen.getByRole('button', { name: 'Next page' });

describe('paginationRange', () => {
  it.each([
    [1, 12, [1, 2, 3, 'end-gap', 12]],
    [4, 12, [1, 2, 3, 4, 5, 'end-gap', 12]],
    [6, 12, [1, 'start-gap', 5, 6, 7, 'end-gap', 12]],
    [12, 12, [1, 'start-gap', 10, 11, 12]],
    [1, 1, [1]],
    [2, 3, [1, 2, 3]],
    [1, 5, [1, 2, 3, 4, 5]],
  ])('page %i of %i', (current, count, expected) => {
    expect(paginationRange(current, count)).toEqual(expected);
  });

  it('widens with siblingCount', () => {
    expect(paginationRange(10, 20, 2)).toEqual([1, 'start-gap', 8, 9, 10, 11, 12, 'end-gap', 20]);
  });
});

describe('Pagination', () => {
  it('starts on page 1, where Previous is disabled', () => {
    render(<Pagination count={12} />);
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
    expect(page(1)).toHaveAttribute('aria-current', 'page');
    expect(previous()).toHaveAttribute('aria-disabled', 'true');
    expect(next()).toHaveAttribute('aria-disabled', 'false');
  });

  it('moves by number and by arrow', async () => {
    const onPageChange = vi.fn();
    render(<Pagination count={12} onPageChange={onPageChange} />);
    await userEvent.click(page(3));
    await userEvent.click(next());
    await userEvent.click(previous());
    expect(onPageChange.mock.calls).toEqual([[3], [4], [3]]);
    expect(page(3)).toHaveAttribute('aria-current', 'page');
  });

  it('removes numbers that leave the window', async () => {
    render(<Pagination count={12} defaultPage={6} />);
    await userEvent.click(page(7));
    expect(page(8)).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Page 5' })).not.toBeInTheDocument(),
    );
  });

  it('follows a controlled page', async () => {
    const onPageChange = vi.fn();
    const { rerender } = render(<Pagination count={5} page={2} onPageChange={onPageChange} />);
    await userEvent.click(page(4));
    expect(page(2)).toHaveAttribute('aria-current', 'page');
    rerender(<Pagination count={5} page={5} onPageChange={onPageChange} />);
    expect(page(5)).toHaveAttribute('aria-current', 'page');
    expect(next()).toHaveAttribute('aria-disabled', 'true');
  });

  it('keeps focus on an arrow that becomes disabled', async () => {
    render(<Pagination count={2} />);
    await userEvent.click(next());
    expect(next()).toHaveFocus();
    expect(next()).toHaveAttribute('aria-disabled', 'true');
  });

  it('slides the pill to the current item', async () => {
    const { container } = render(<Pagination count={3} />);
    const pill = container.querySelector<HTMLElement>('.motion-indicator')!;
    expect(pill.style.getPropertyValue('--indicator-left')).toBe('calc(1 * 2.5rem)');
    await userEvent.click(page(3));
    expect(pill.style.getPropertyValue('--indicator-left')).toBe('calc(3 * 2.5rem)');
  });

  it('can be disabled as a whole', async () => {
    const onPageChange = vi.fn();
    render(<Pagination count={5} defaultPage={3} disabled onPageChange={onPageChange} />);
    for (const button of screen.getAllByRole('button')) await userEvent.click(button);
    expect(onPageChange).not.toHaveBeenCalled();
  });
});

describe('PaginationItem', () => {
  it('names the arrows and marks the current item', () => {
    render(
      <>
        <PaginationItem type="previous" />
        <PaginationItem current>7</PaginationItem>
      </>,
    );
    expect(previous()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '7' })).toHaveClass('bg-accent', 'text-on-accent');
  });
});
