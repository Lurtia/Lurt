import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Pagination, PaginationItem } from './pagination';
import { paginationRange } from './pagination-range';

const page = (number: number) => screen.getByRole('button', { name: `Page ${number}` });
const previous = () => screen.getByRole('button', { name: 'Previous page' });
const next = () => screen.getByRole('button', { name: 'Next page' });

/** jsdom has no transitions: this stands in for fades that end when told to. */
function fades() {
  const ends: (() => void)[] = [];
  let running = true;
  Element.prototype.getAnimations = () =>
    running
      ? [{ finished: new Promise<void>((resolve) => ends.push(resolve)) } as unknown as Animation]
      : [];
  return async () => {
    running = false;
    await act(async () => ends.forEach((end) => end()));
  };
}

afterEach(() => {
  delete (Element.prototype as Partial<Element>).getAnimations;
});

describe('paginationRange', () => {
  it.each([
    [1, 12, [1, 2, 3, 4, 5, 'end-gap', 12]],
    [4, 12, [1, 2, 3, 4, 5, 'end-gap', 12]],
    [5, 12, [1, 'start-gap', 4, 5, 6, 'end-gap', 12]],
    [8, 12, [1, 'start-gap', 7, 8, 9, 'end-gap', 12]],
    [9, 12, [1, 'start-gap', 8, 9, 10, 11, 12]],
    [12, 12, [1, 'start-gap', 8, 9, 10, 11, 12]],
    [1, 1, [1]],
    [2, 3, [1, 2, 3]],
    [4, 7, [1, 2, 3, 4, 5, 6, 7]],
    [5, 8, [1, 'start-gap', 4, 5, 6, 7, 8]],
  ])('page %i of %i', (current, count, expected) => {
    expect(paginationRange(current, count)).toEqual(expected);
  });

  it.each([0, 1, 2])('keeps its number of slots on every page, siblingCount %i', (siblings) => {
    for (let count = 1; count <= 20; count += 1) {
      for (let current = 1; current <= count; current += 1) {
        const items = paginationRange(current, count, siblings);
        expect(items).toHaveLength(Math.min(count, 2 * siblings + 5));
        expect(items).toContain(current);
        // A gap never stands for a single page.
        items.forEach((item, index) => {
          if (typeof item !== 'number') {
            expect(Number(items[index + 1]) - Number(items[index - 1])).toBeGreaterThan(2);
          }
        });
      }
    }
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

  it('keeps the same slots while the numbers step through them', async () => {
    const { container } = render(<Pagination count={12} defaultPage={6} />);
    const slots = () => Array.from(container.querySelectorAll('[data-slot]'));
    const before = slots();
    expect(before).toHaveLength(7);
    for (const target of [7, 8, 9, 12, 1]) {
      await userEvent.click(page(target));
      expect(slots()).toEqual(before);
    }
  });

  it('shows the number that steps out to no one', async () => {
    fades();
    const { container } = render(<Pagination count={12} defaultPage={6} />);
    expect(container.querySelector('[data-leaving]')).not.toBeInTheDocument();
    await userEvent.click(page(7));
    const leaving = Array.from(container.querySelectorAll('[data-leaving]'));
    expect(leaving.map((label) => label.textContent)).toEqual(['5', '6', '7']);
    for (const label of leaving) expect(label).toHaveAttribute('aria-hidden', 'true');
  });

  it('moves focus along with the current page', async () => {
    render(<Pagination count={12} defaultPage={6} />);
    page(7).focus();
    await userEvent.keyboard('{Enter}');
    expect(page(7)).toHaveFocus();
    expect(page(7)).toHaveAttribute('aria-current', 'page');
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
    const pill = container.querySelector<HTMLElement>('.motion-page-pill')!;
    expect(pill.style.getPropertyValue('--pagination-at')).toBe('1');
    await userEvent.click(page(3));
    expect(pill.style.getPropertyValue('--pagination-at')).toBe('3');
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
