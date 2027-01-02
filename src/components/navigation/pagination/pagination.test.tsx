import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, type ComponentProps } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Pagination, PaginationItem } from './pagination';
import { paginationRange } from './pagination-range';
import * as stories from './pagination.stories';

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
    expect(onPageChange.mock.calls.map(([picked]) => picked)).toEqual([3, 4, 3]);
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

describe('keyboard', () => {
  it('tabs through the items in reading order, past the gap', async () => {
    render(<Pagination count={12} defaultPage={2} />);
    const stops: (string | null)[] = [];
    for (let index = 0; index < 8; index += 1) {
      await userEvent.tab();
      stops.push(document.activeElement!.getAttribute('aria-label'));
    }
    expect(stops).toEqual([
      'Previous page',
      'Page 1',
      'Page 2',
      'Page 3',
      'Page 4',
      'Page 5',
      'Page 12',
      'Next page',
    ]);
  });

  it('pages with Enter and Space', async () => {
    const onPageChange = vi.fn();
    render(<Pagination count={5} onPageChange={onPageChange} />);
    next().focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onPageChange.mock.calls.map(([picked]) => picked)).toEqual([2, 3]);
    expect(next()).toHaveFocus();
  });

  it('keeps focus in the pager when a smaller count removes the focused slot', async () => {
    const { rerender } = render(<Pagination count={12} page={12} />);
    page(12).focus();
    rerender(<Pagination count={3} page={12} />);
    await waitFor(() => expect(page(3)).toHaveFocus());
  });

  it('keeps focus in the pager when a controlled page turns the focused slot into a gap', () => {
    const { rerender } = render(<Pagination count={12} page={1} />);
    page(2).focus();
    rerender(<Pagination count={12} page={12} />);
    expect(page(12)).toHaveFocus();
  });

  it('leaves focus on a number that a new count does not change', () => {
    const { rerender } = render(<Pagination count={12} page={1} />);
    page(3).focus();
    rerender(<Pagination count={30} page={1} />);
    expect(page(3)).toHaveFocus();
  });

  it('leaves focus alone outside the pager', () => {
    const { rerender } = render(
      <>
        <input aria-label="Search" />
        <Pagination count={12} page={1} />
      </>,
    );
    screen.getByRole('textbox').focus();
    rerender(
      <>
        <input aria-label="Search" />
        <Pagination count={3} page={1} />
      </>,
    );
    expect(screen.getByRole('textbox')).toHaveFocus();
  });
});

describe('content', () => {
  it.each([
    ['no pages', 0, 1],
    ['a negative count', -4, 1],
    ['a count that is not a number', Number.NaN, 1],
    ['an endless count', Number.POSITIVE_INFINITY, 1],
    ['a fraction', 3.9, 3],
  ])('copes with %s', (_, count, pages) => {
    render(<Pagination count={count} />);
    expect(screen.getAllByRole('button', { name: /^Page / })).toHaveLength(pages);
  });

  it('copes with a page and siblings that are not whole numbers', () => {
    render(<Pagination count={20} page={7.6} siblingCount={-1} />);
    expect(page(7)).toHaveAttribute('aria-current', 'page');
    expect(screen.getAllByRole('button', { name: /^Page / })).toHaveLength(3);
  });

  it('widens every item alike for long numbers', () => {
    const { container, rerender } = render(<Pagination count={999} />);
    const list = () => container.querySelector('ul')!;
    expect(list().style.getPropertyValue('--pagination-item')).toBe('2.25rem');
    rerender(<Pagination count={25000} />);
    expect(list().style.getPropertyValue('--pagination-item')).toBe('3.3125rem');
  });

  it('adds and removes slots with the count', async () => {
    const { container, rerender } = render(<Pagination count={3} />);
    const slots = () => container.querySelectorAll('[data-slot]');
    rerender(<Pagination count={12} />);
    expect(slots()).toHaveLength(7);
    rerender(<Pagination count={2} />);
    await waitFor(() => expect(slots()).toHaveLength(2));
  });

  it('drops a number once it has faded out', async () => {
    const finish = fades();
    const { container } = render(<Pagination count={12} defaultPage={6} />);
    await userEvent.click(page(7));
    expect(container.querySelectorAll('[data-leaving]')).toHaveLength(3);
    await finish();
    expect(container.querySelector('[data-leaving]')).not.toBeInTheDocument();
    expect(page(7)).toHaveTextContent(/^7$/);
  });

  it('lets a number finish fading when the page changes again', async () => {
    const finish = fades();
    const { container } = render(<Pagination count={12} defaultPage={6} />);
    await userEvent.click(page(7));
    await userEvent.click(page(8));
    const slot = container.querySelectorAll('[data-slot]')[2]!;
    expect(Array.from(slot.children, (label) => label.textContent).sort()).toEqual(['5', '6', '7']);
    // And back again, before it has gone.
    await userEvent.click(previous());
    expect(Array.from(slot.children, (label) => label.textContent).sort()).toEqual(['5', '6', '7']);
    await finish();
    expect(Array.from(slot.children, (label) => label.textContent)).toEqual(['6']);
  });

  it('works in Strict Mode', async () => {
    render(
      <StrictMode>
        <Pagination count={12} defaultPage={6} />
      </StrictMode>,
    );
    await userEvent.click(page(7));
    expect(page(7)).toHaveAttribute('aria-current', 'page');
    expect(page(8)).toHaveTextContent('8');
  });
});

describe('API', () => {
  it('takes translated names', () => {
    render(
      <Pagination
        count={3}
        aria-label="Paginierung"
        previousLabel="Zurück"
        nextLabel="Weiter"
        getPageLabel={(number) => `Seite ${number}`}
      />,
    );
    expect(screen.getByRole('navigation', { name: 'Paginierung' })).toBeInTheDocument();
    for (const name of ['Zurück', 'Seite 2', 'Weiter']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
  });

  it('forwards to the nav', () => {
    const ref = createRef<HTMLElement>();
    const onClick = vi.fn();
    render(
      <Pagination
        count={3}
        ref={ref}
        id="pages"
        className="mt-2"
        style={{ order: 2 }}
        data-testid="pager"
        aria-describedby="hint"
        onClick={onClick}
      />,
    );
    const nav = screen.getByRole('navigation');
    expect(ref.current).toBe(nav);
    expect(nav).toHaveAttribute('id', 'pages');
    expect(nav).toHaveAttribute('data-testid', 'pager');
    expect(nav).toHaveAttribute('aria-describedby', 'hint');
    expect(nav).toHaveClass('mt-2', 'w-fit');
    expect(nav).toHaveStyle({ order: 2 });
    // The caller's handler does not replace the pager's.
    fireEvent.click(page(2));
    expect(onClick).toHaveBeenCalledOnce();
    expect(page(2)).toHaveAttribute('aria-current', 'page');
  });

  it('forwards to the item', async () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    render(
      <PaginationItem ref={ref} className="mt-2" data-testid="item" onClick={onClick}>
        3
      </PaginationItem>,
    );
    const button = screen.getByRole('button', { name: '3' });
    await userEvent.click(button);
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute('data-testid', 'item');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('mt-2');
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('stays where the parent keeps it', async () => {
    render(<Pagination count={5} page={2} />);
    await userEvent.click(next());
    expect(page(2)).toHaveAttribute('aria-current', 'page');
  });

  it('keeps disabled items reachable and says they are disabled', async () => {
    render(<Pagination count={5} defaultPage={3} disabled />);
    await userEvent.tab();
    expect(previous()).toHaveFocus();
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAttribute('aria-disabled', 'true');
    }
    expect(page(3)).toHaveAttribute('aria-current', 'page');
  });
});

describe('accessibility', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible while numbers and slots are on their way out', async () => {
    const { rerender } = render(<Pagination count={12} page={6} />);
    rerender(<Pagination count={12} page={7} />);
    await expectNoA11yViolations();
    rerender(<Pagination count={12} page={7} disabled />);
    await expectNoA11yViolations();
  });
});

describe('PaginationItem', () => {
  it('names the arrows and marks the current item', () => {
    render(
      <>
        <PaginationItem variant="previous" />
        <PaginationItem current>7</PaginationItem>
      </>,
    );
    expect(previous()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '7' })).toHaveClass('bg-accent', 'text-on-accent');
  });
});

describe('links', () => {
  const href = (number: number) => `/posts?page=${number}`;
  const link = (name: string) => screen.getByRole('link', { name });

  it('gives every page and arrow its address, on the server too', () => {
    const html = renderToString(<Pagination count={12} page={6} getPageHref={href} />);
    for (const number of [1, 5, 6, 7, 12]) expect(html).toContain(`href="/posts?page=${number}"`);
    render(<Pagination count={12} page={6} getPageHref={href} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(link('Page 7')).toHaveAttribute('href', '/posts?page=7');
    expect(link('Page 6')).toHaveAttribute('aria-current', 'page');
    expect(link('Previous page')).toHaveAttribute('href', '/posts?page=5');
    expect(link('Previous page')).toHaveAttribute('rel', 'prev');
    expect(link('Next page')).toHaveAttribute('href', '/posts?page=7');
    expect(link('Next page')).toHaveAttribute('rel', 'next');
  });

  it('gives a disabled arrow and a gap no address', async () => {
    const onPageChange = vi.fn();
    const { container } = render(
      <Pagination count={12} getPageHref={href} onPageChange={onPageChange} />,
    );
    const previousLink = link('Previous page');
    expect(previousLink).not.toHaveAttribute('href');
    expect(previousLink).toHaveAttribute('aria-disabled', 'true');
    await userEvent.tab();
    expect(previousLink).toHaveFocus();
    await userEvent.click(previousLink);
    expect(onPageChange).not.toHaveBeenCalled();
    const gap = container.querySelector('[data-slot][aria-hidden]')!;
    expect(gap.tagName).toBe('A');
    expect(gap).not.toHaveAttribute('href');
  });

  it('picks the page of a plain click and leaves the rest to the browser', () => {
    const picked: [number, boolean][] = [];
    render(
      <Pagination
        count={12}
        getPageHref={href}
        onPageChange={(number, event) => {
          event.preventDefault();
          picked.push([number, event.defaultPrevented]);
        }}
      />,
    );
    for (const modifier of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey']) {
      const click = new MouseEvent('click', { bubbles: true, cancelable: true, [modifier]: true });
      fireEvent(link('Page 3'), click);
      expect(click.defaultPrevented).toBe(false);
    }
    expect(picked).toEqual([]);
    expect(link('Page 1')).toHaveAttribute('aria-current', 'page');
    fireEvent.click(link('Page 3'));
    expect(picked).toEqual([[3, true]]);
    expect(link('Page 3')).toHaveAttribute('aria-current', 'page');
  });

  it('draws them with the link of a router, which keeps them while disabled', () => {
    const states: unknown[] = [];
    const RouterLink = ({ to, ...props }: ComponentProps<'a'> & { to: string }) => {
      // Like a router's link, it cannot do without an address.
      if (!to) throw new Error('no address');
      return <a {...props} data-router="" href={to} />;
    };
    const { container, rerender } = render(
      <Pagination
        count={12}
        page={1}
        getPageHref={href}
        renderLink={(props, state) => {
          states.push(state);
          return <RouterLink {...props} to={props.href!} />;
        }}
      />,
    );
    const slots = () => Array.from(container.querySelectorAll('[data-slot]'));
    expect(container.querySelectorAll('a[data-router]')).toHaveLength(9);
    expect(states).toContainEqual({ page: 2, variant: 'number', current: false, disabled: false });
    expect(states).toContainEqual({ page: 1, variant: 'previous', current: false, disabled: true });
    expect(link('Previous page')).toHaveAttribute('aria-disabled', 'true');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    fireEvent(link('Previous page'), click);
    expect(click.defaultPrevented).toBe(true);
    // A slot that turns from a gap into a number stays the same element.
    const before = slots();
    rerender(
      <Pagination
        count={12}
        page={12}
        getPageHref={href}
        renderLink={(props) => <RouterLink {...props} to={props.href!} />}
      />,
    );
    expect(slots()).toEqual(before);
  });

  it('takes an element for a link', () => {
    render(<Pagination count={3} getPageHref={href} renderLink={<a data-router="" />} />);
    expect(link('Page 2')).toHaveAttribute('data-router');
    expect(link('Page 2')).toHaveAttribute('href', '/posts?page=2');
  });

  it('turns a single item into a link', () => {
    const ref = createRef<HTMLElement>();
    render(
      <PaginationItem ref={ref} href="#three" className="mt-2">
        3
      </PaginationItem>,
    );
    const item = screen.getByRole('link', { name: '3' });
    expect(ref.current).toBe(item);
    expect(item).toHaveAttribute('href', '#three');
    expect(item).toHaveClass('mt-2');
  });

  it('is accessible', async () => {
    render(<Pagination count={12} getPageHref={href} />);
    await expectNoA11yViolations();
  });
});
