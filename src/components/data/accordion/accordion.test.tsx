import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Accordion, AccordionItem, type AccordionProps } from './accordion';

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

describe('Accordion', () => {
  it('opens one section at a time and closes it again', async () => {
    render(<Faq />);
    expect(screen.queryByText('Monthly.')).not.toBeInTheDocument();

    await userEvent.click(trigger('Billing'));
    expect(trigger('Billing')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region', { name: 'Billing' })).toHaveTextContent('Monthly.');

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

  it('works from the keyboard', async () => {
    render(<Faq />);
    await userEvent.tab();
    expect(trigger('Billing')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByText('Monthly.')).toBeInTheDocument();
    await userEvent.tab();
    await userEvent.keyboard(' ');
    expect(screen.getByText('By email.')).toBeInTheDocument();
  });

  it('can be controlled', async () => {
    const onValueChange = vi.fn();
    render(<Faq value={['team']} onValueChange={onValueChange} />);
    expect(screen.getByText('By email.')).toBeInTheDocument();
    await userEvent.click(trigger('Billing'));
    expect(onValueChange).toHaveBeenCalledWith(['billing'], expect.anything());
    expect(screen.queryByText('Monthly.')).not.toBeInTheDocument();
  });

  it('does not open a disabled item', async () => {
    render(<Faq />);
    await userEvent.click(trigger('Export'));
    expect(screen.queryByText('As CSV.')).not.toBeInTheDocument();
  });

  it('collapses its panels with their height', async () => {
    render(<Faq />);
    await userEvent.click(trigger('Billing'));
    expect(screen.getByRole('region')).toHaveClass('motion-collapse');
  });

  it('is tiles by default and can be plain', () => {
    const { container, rerender } = render(<Faq />);
    expect(container.firstChild).toHaveClass('gap-0.5');
    expect(container.querySelector('.lucide-chevron-down')).toBeInTheDocument();
    rerender(<Faq variant="plain" />);
    expect(container.firstChild).toHaveClass('bg-surface-raised', 'shadow-soft-4');
    expect(container.querySelector('.lucide-plus')).toBeInTheDocument();
  });

  it('rounds the outer tiles of a plain card to match it', () => {
    render(<Faq variant="plain" />);
    // Its own item's title only, so a nested accordion keeps small corners.
    expect(trigger('Billing')).toHaveClass(
      '[[data-list-key]:first-child>[data-slot=accordion-header]>&]:rounded-t-[16px]',
      '[[data-list-key]:last-child>[data-slot=accordion-header]>&]:not-data-panel-open:rounded-b-[16px]',
      'motion-tile',
    );
  });

  it('removes an item', async () => {
    const list = (values: string[]) => (
      <Accordion>
        {values.map((value) => (
          <AccordionItem key={value} title={value}>
            {value}
          </AccordionItem>
        ))}
      </Accordion>
    );
    const { rerender } = render(list(['a', 'b']));
    rerender(list(['b']));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'a' })).not.toBeInTheDocument());
    expect(trigger('b')).toBeInTheDocument();
  });
});
