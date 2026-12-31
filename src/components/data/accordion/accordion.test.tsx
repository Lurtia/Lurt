import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { hasFocus } from '../../../lib/has-focus';
import { renderInShadow } from '../../../test/shadow';
import { Accordion, AccordionItem, type AccordionProps } from './accordion';
import * as stories from './accordion.stories';

// What needs layout is checked in accordion.e2e.ts: contrast, size, forced
// colours, RTL, zoom, touch, motion and the height of an answer that changes. The
// accordion holds no form value and has no loading or error state.

function Faq(props: AccordionProps<string>) {
  return (
    <Accordion {...props}>
      <AccordionItem key="billing" value="billing" title="Billing">
        Monthly.
      </AccordionItem>
      <AccordionItem key="team" value="team" title="Team">
        By email.
      </AccordionItem>
      <AccordionItem key="export" value="export" title="Export" disabled>
        As CSV.
      </AccordionItem>
    </Accordion>
  );
}

const trigger = (name: string) => screen.getByRole('button', { name });
const questions = (values: string[]) => (
  <Accordion>
    {values.map((value) => (
      <AccordionItem key={value} title={value}>
        {value} answer
      </AccordionItem>
    ))}
  </Accordion>
);

describe('Accordion', () => {
  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('puts each title in a heading and names the open answer by it', async () => {
    render(<Faq />);
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3);
    expect(trigger('Billing')).toHaveAttribute('aria-expanded', 'false');
    expect(trigger('Billing')).not.toHaveAttribute('aria-controls');

    await userEvent.click(trigger('Billing'));
    const region = screen.getByRole('region', { name: 'Billing' });
    expect(trigger('Billing')).toHaveAttribute('aria-expanded', 'true');
    expect(trigger('Billing')).toHaveAttribute('aria-controls', region.id);
    await expectNoA11yViolations();
  });

  it('takes the heading level of the page', () => {
    render(<Faq headingLevel={2} />);
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(3);
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
  });

  it('opens one section at a time and closes it again', async () => {
    render(<Faq />);
    expect(screen.queryByText('Monthly.')).not.toBeInTheDocument();

    await userEvent.click(trigger('Billing'));
    await userEvent.click(trigger('Team'));
    expect(trigger('Billing')).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => expect(screen.queryByText('Monthly.')).not.toBeInTheDocument());

    await userEvent.click(trigger('Team'));
    await waitFor(() => expect(screen.queryByText('By email.')).not.toBeInTheDocument());
  });

  it('keeps several open with multiple', async () => {
    render(<Faq multiple />);
    await userEvent.click(trigger('Billing'));
    await userEvent.click(trigger('Team'));
    expect(screen.getByText('Monthly.')).toBeInTheDocument();
    expect(screen.getByText('By email.')).toBeInTheDocument();
  });

  it('works from the keyboard, one Tab stop per title', async () => {
    render(<Faq />);
    await userEvent.tab();
    expect(trigger('Billing')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByText('Monthly.')).toBeInTheDocument();
    await userEvent.tab();
    expect(trigger('Team')).toHaveFocus();
    await userEvent.keyboard(' ');
    expect(screen.getByText('By email.')).toBeInTheDocument();
    // The disabled one is passed over.
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  it('starts from defaultValue', () => {
    render(<Faq defaultValue={['team']} />);
    expect(screen.getByText('By email.')).toBeInTheDocument();
  });

  it('stays put when a controlled value is refused', async () => {
    const onValueChange = vi.fn();
    render(<Faq value={['team']} onValueChange={onValueChange} />);
    await userEvent.click(trigger('Billing'));
    expect(onValueChange).toHaveBeenCalledWith(['billing'], expect.anything());
    expect(screen.queryByText('Monthly.')).not.toBeInTheDocument();
    expect(screen.getByText('By email.')).toBeInTheDocument();
  });

  it('does not open a disabled item', async () => {
    render(<Faq />);
    await userEvent.click(trigger('Export'));
    expect(screen.queryByText('As CSV.')).not.toBeInTheDocument();
    expect(trigger('Export')).toBeDisabled();
  });

  it('greys an open answer when the whole accordion is disabled', async () => {
    render(<Faq disabled defaultValue={['billing']} />);
    expect(trigger('Billing')).toBeDisabled();
    const region = screen.getByRole('region');
    expect(region).toHaveAttribute('data-disabled');
    expect(region).toHaveAttribute('aria-disabled', 'true');
    expect(region).toHaveClass('data-disabled:text-disabled-text');
    await expectNoA11yViolations();
  });

  it('passes ref, attributes and handlers through, keeping its own', async () => {
    const list = createRef<HTMLDivElement>();
    const item = vi.fn();
    const onClick = vi.fn();
    const onKeyDown = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Accordion
        ref={list}
        className="w-90"
        style={{ margin: 4 }}
        id="faq"
        data-testid="list"
        aria-label="Questions"
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        <AccordionItem
          key="a"
          ref={item}
          className="mt-4"
          data-testid="item"
          onOpenChange={onOpenChange}
          title="A"
        >
          Answer
        </AccordionItem>
      </Accordion>,
    );
    const root = screen.getByTestId('list');
    expect(list.current).toBe(root);
    expect(root).toHaveClass('w-90', 'relative');
    expect(root).toHaveStyle({ margin: '4px' });
    expect(root).toHaveAttribute('id', 'faq');
    expect(root).toHaveAttribute('aria-label', 'Questions');
    expect(item).toHaveBeenCalledWith(screen.getByTestId('item'));
    expect(screen.getByTestId('item')).toHaveClass('mt-4', 'relative');

    await userEvent.click(trigger('A'));
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it('is tiles by default and can be plain', () => {
    const { container, rerender } = render(<Faq />);
    expect(container.firstChild).toHaveClass('gap-0.5');
    expect(container.querySelector('.lucide-chevron-down')).toBeInTheDocument();
    rerender(<Faq variant="plain" />);
    expect(container.firstChild).toHaveClass('bg-surface-raised', 'shadow-soft-4');
    expect(container.querySelector('.lucide-plus')).toBeInTheDocument();
  });

  it('lays nothing out for a list without items or an item without an answer', async () => {
    const { container, unmount } = render(<Accordion>{[]}</Accordion>);
    expect(container.firstChild).toBeEmptyDOMElement();
    unmount();

    render(
      <Accordion defaultValue={['a']}>
        <AccordionItem key="a" value="a" title="A" />
      </Accordion>,
    );
    expect(screen.getByRole('region').firstChild).toHaveClass('empty:hidden');
    expect(screen.getByRole('region').firstChild).toBeEmptyDOMElement();
    await expectNoA11yViolations();
  });

  it('takes hundreds of items', async () => {
    render(questions(Array.from({ length: 300 }, (_, index) => `q${index}`)));
    await userEvent.click(trigger('q299'));
    expect(screen.getByText('q299 answer')).toBeInTheDocument();
  });

  it('nests without the two sharing state', async () => {
    render(
      <Accordion>
        <AccordionItem key="outer" value="a" title="Outer">
          <Accordion headingLevel={4}>
            <AccordionItem key="inner" value="a" title="Inner">
              Deep.
            </AccordionItem>
          </Accordion>
        </AccordionItem>
      </Accordion>,
    );
    await userEvent.click(trigger('Outer'));
    await userEvent.click(trigger('Inner'));
    expect(screen.getByText('Deep.')).toBeInTheDocument();
    expect(trigger('Outer')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('heading', { level: 4, name: 'Inner' })).toBeInTheDocument();
  });

  it('moves focus to the title when a focused answer is closed from outside', async () => {
    function Example() {
      const [value, setValue] = useState<unknown[]>(['a']);
      return (
        <Accordion value={value} onValueChange={setValue}>
          <AccordionItem key="a" value="a" title="A">
            <button type="button" onClick={() => setValue([])}>
              Done
            </button>
          </AccordionItem>
        </Accordion>
      );
    }
    render(<Example />);
    await userEvent.click(trigger('Done'));
    expect(trigger('A')).toHaveFocus();
  });

  it('leaves a closed answer findable by the page search', async () => {
    render(<Faq hiddenUntilFound />);
    const answer = screen.getByText('Monthly.').parentElement!;
    expect(answer).toHaveAttribute('hidden', 'until-found');
    expect(answer).not.toHaveAttribute('inert');
    await userEvent.click(trigger('Billing'));
    await userEvent.click(trigger('Billing'));
    await waitFor(() => expect(answer).toHaveAttribute('hidden', 'until-found'));
    expect(answer).not.toHaveAttribute('inert');
  });

  it('removes an item', async () => {
    const { rerender } = render(questions(['a', 'b']));
    rerender(questions(['b']));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'a' })).not.toBeInTheDocument());
    expect(trigger('b')).toBeInTheDocument();
  });

  it('hands the focus of a removed item to the next one, else the one before', async () => {
    const { rerender } = render(questions(['a', 'b', 'c']));
    trigger('b').focus();
    rerender(questions(['a', 'c']));
    expect(trigger('c')).toHaveFocus();
    rerender(questions(['a']));
    expect(trigger('a')).toHaveFocus();
  });

  it('keeps focus on the list when the last item goes', async () => {
    const { container, rerender } = render(questions(['a']));
    trigger('a').focus();
    rerender(questions([]));
    expect(container.firstChild).toHaveFocus();
    (container.firstChild as HTMLElement).blur();
    expect(container.firstChild).not.toHaveAttribute('tabindex');
  });

  it('leaves focus alone when another item is removed', () => {
    const { rerender } = render(questions(['a', 'b']));
    trigger('b').focus();
    rerender(questions(['b']));
    expect(trigger('b')).toHaveFocus();
  });

  it('takes each item of a fragment on its own', () => {
    const grouped = (values: string[]) => (
      <Accordion>
        <AccordionItem key="first" title="first">
          Answer
        </AccordionItem>
        <>
          {values.map((value) => (
            <AccordionItem key={value} title={value}>
              Answer
            </AccordionItem>
          ))}
        </>
      </Accordion>
    );
    const { container, rerender } = render(grouped(['a', 'b']));
    const keys = () =>
      [...(container.firstChild as Element).children].map((item) =>
        item.getAttribute('data-list-key'),
      );
    expect(new Set(keys()).size).toBe(3);
    trigger('a').focus();
    rerender(grouped(['b']));
    expect(trigger('b')).toHaveFocus();
  });

  it('survives Strict Mode, fast toggling and unmounting on the way', async () => {
    const error = vi.spyOn(console, 'error');
    const { unmount } = render(
      <StrictMode>
        <Faq />
      </StrictMode>,
    );
    for (let press = 0; press < 5; press++) await userEvent.click(trigger('Billing'));
    expect(trigger('Billing')).toHaveAttribute('aria-expanded', 'true');
    await userEvent.dblClick(trigger('Team'));
    expect(trigger('Team')).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger('Billing'));
    unmount();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe('Accordion in a shadow root', () => {
  it('hands the focus of a removed item to the next one there too', () => {
    const view = renderInShadow(questions(['a', 'b', 'c']));
    view.getByRole('button', { name: 'b' }).focus();
    view.rerender(questions(['a', 'c']));
    expect(hasFocus(view.getByRole('button', { name: 'c' }))).toBe(true);
  });

  it('moves focus to the title when the focused answer closes there', () => {
    const faq = (open: string[]) => (
      <Accordion value={open}>
        <AccordionItem value="a" title="A">
          <input aria-label="Note" />
        </AccordionItem>
      </Accordion>
    );
    const view = renderInShadow(faq(['a']));
    view.getByRole('textbox', { name: 'Note' }).focus();
    view.rerender(faq([]));
    expect(hasFocus(view.getByRole('button', { name: 'A' }))).toBe(true);
  });
});
