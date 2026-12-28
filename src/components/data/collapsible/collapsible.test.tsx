import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
  type CollapsibleProps,
  type CollapsibleVariant,
} from './collapsible';
import * as stories from './collapsible.stories';

// What needs layout is checked in collapsible.e2e.ts: contrast, size, forced
// colours, RTL, zoom, touch, motion and the height of content that changes. The
// component holds no form value and has no items, loading or error state.

const variants: CollapsibleVariant[] = ['inline', 'tile', 'card'];

const trigger = (name = 'Billing') => screen.getByRole('button', { name });
const content = () => screen.queryByText('Europe');

function Billing(props: CollapsibleProps) {
  return (
    <Collapsible title="Billing" {...props}>
      Europe
    </Collapsible>
  );
}

it('has accessible stories', () => expectStoriesAccessible(stories));

describe.each(variants)('with a title, %s', (variant) => {
  it('names the button after the title and says whether it is open', async () => {
    const user = userEvent.setup();
    render(<Billing variant={variant} />);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(content()).not.toBeInTheDocument();

    await user.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(content()).toBeVisible();
    // Set only while there is something to point at.
    const panel = document.getElementById(trigger().getAttribute('aria-controls')!);
    expect(panel).toContainElement(content());
    await expectNoA11yViolations();

    await user.click(trigger());
    await waitFor(() => expect(content()).not.toBeInTheDocument());
  });

  it('cannot be opened while disabled', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Billing variant={variant} disabled onOpenChange={onOpenChange} />);
    expect(trigger()).toBeDisabled();
    await user.click(trigger());
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(content()).not.toBeInTheDocument();
  });
});

describe('keyboard', () => {
  it('opens and closes with Enter and Space', async () => {
    const user = userEvent.setup();
    render(<Billing />);
    await user.tab();
    expect(trigger()).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(content()).toBeVisible();
    await user.keyboard(' ');
    await waitFor(() => expect(content()).not.toBeInTheDocument());
    expect(trigger()).toHaveFocus();
  });
});

describe('state', () => {
  it('starts open with defaultOpen', () => {
    render(<Billing defaultOpen />);
    expect(content()).toBeVisible();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('follows a controlled value, also one the parent refuses to change', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(<Billing open={false} onOpenChange={onOpenChange} />);
    await user.click(trigger());
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    expect(content()).not.toBeInTheDocument();
    rerender(<Billing open onOpenChange={onOpenChange} />);
    expect(content()).toBeVisible();
  });

  it('keeps up with fast repeated toggling in Strict Mode', async () => {
    const user = userEvent.setup();
    render(
      <StrictMode>
        <Billing />
      </StrictMode>,
    );
    await user.tripleClick(trigger());
    await waitFor(() => expect(content()).toBeVisible());
    await user.click(trigger());
    await waitFor(() => expect(content()).not.toBeInTheDocument());
  });

  it('keeps form fields in closed content with keepMounted', async () => {
    const user = userEvent.setup();
    render(
      <form aria-label="Settings">
        <Collapsible title="Billing" keepMounted>
          <input name="email" defaultValue="a@b.co" aria-label="Email" />
        </Collapsible>
      </form>,
    );
    const data = () => new FormData(screen.getByRole<HTMLFormElement>('form'));
    expect(data().get('email')).toBe('a@b.co');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await user.click(trigger());
    await user.clear(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'c@d.co');
    await user.click(trigger());
    await waitFor(() => expect(screen.queryByRole('textbox')).not.toBeInTheDocument());
    expect(data().get('email')).toBe('c@d.co');
  });

  it('can be unmounted while it closes', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Billing defaultOpen />);
    await user.click(trigger());
    expect(unmount).not.toThrow();
  });
});

describe('composed', () => {
  function Details({ disabled }: { disabled?: boolean }) {
    const [open, setOpen] = useState(true);
    return (
      <>
        <button type="button" onClick={() => setOpen(false)}>
          Close from outside
        </button>
        <Collapsible open={open} onOpenChange={setOpen} disabled={disabled} data-testid="root">
          <CollapsibleTrigger>Details</CollapsibleTrigger>
          <CollapsiblePanel>
            <button type="button" onClick={() => setOpen(false)}>
              Got it
            </button>
          </CollapsiblePanel>
        </Collapsible>
      </>
    );
  }

  it('hands focus to the trigger when content closes around it', async () => {
    const user = userEvent.setup();
    render(<Details />);
    await user.click(screen.getByRole('button', { name: 'Got it' }));
    expect(trigger('Details')).toHaveFocus();
  });

  it('keeps focus on the component when its trigger is disabled', async () => {
    const user = userEvent.setup();
    render(<Details disabled />);
    await user.click(screen.getByRole('button', { name: 'Got it' }));
    expect(screen.getByTestId('root')).toHaveFocus();
    await user.tab();
    expect(screen.getByTestId('root')).not.toHaveAttribute('tabindex');
  });

  it('leaves focus alone when it is elsewhere', async () => {
    const user = userEvent.setup();
    render(<Details />);
    const outside = screen.getByRole('button', { name: 'Close from outside' });
    await user.click(outside);
    expect(outside).toHaveFocus();
  });

  it('returns focus to its own trigger, not to a nested one', async () => {
    const user = userEvent.setup();
    function Nested() {
      const [open, setOpen] = useState(true);
      return (
        <Collapsible open={open} onOpenChange={setOpen}>
          {/* The trigger after its content, as with "show less". */}
          <CollapsiblePanel>
            <Collapsible>
              <CollapsibleTrigger>Inner</CollapsibleTrigger>
            </Collapsible>
            <button type="button" onClick={() => setOpen(false)}>
              Got it
            </button>
          </CollapsiblePanel>
          <CollapsibleTrigger>Outer</CollapsibleTrigger>
        </Collapsible>
      );
    }
    render(<Nested />);
    await user.click(screen.getByRole('button', { name: 'Got it' }));
    expect(trigger('Outer')).toHaveFocus();
  });

  it('replaces its button with the one passed to render', async () => {
    const user = userEvent.setup();
    render(
      <Collapsible>
        <CollapsibleTrigger render={<button type="button" className="mine" aria-label="More" />}>
          <span>+</span>
        </CollapsibleTrigger>
        <CollapsiblePanel>Europe</CollapsiblePanel>
      </Collapsible>,
    );
    const button = trigger('More');
    expect(button).toHaveClass('mine');
    expect(button).not.toHaveClass('outline-hidden');
    expect(button).toHaveTextContent('+');
    expect(button.querySelector('svg')).toBeNull();
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(content()).toBeVisible();
  });

  it('keeps the content of the element passed to render', () => {
    render(
      <Collapsible>
        <CollapsibleTrigger render={<button type="button">More</button>} />
      </Collapsible>,
    );
    expect(trigger('More')).toBeInTheDocument();
  });
});

describe('forwarding', () => {
  it('passes ref, class, style, data and handlers to each element', async () => {
    const user = userEvent.setup();
    const root = createRef<HTMLDivElement>();
    const button = createRef<HTMLButtonElement>();
    const panel = createRef<HTMLDivElement>();
    const onClick = vi.fn();
    render(
      <Collapsible ref={root} className="my-root" id="root" data-x="1" style={{ order: 1 }}>
        <CollapsibleTrigger ref={button} className="my-button" data-x="2" onClick={onClick}>
          Details
        </CollapsibleTrigger>
        <CollapsiblePanel ref={panel} className="my-content" id="panel" data-x="3">
          Europe
        </CollapsiblePanel>
      </Collapsible>,
    );
    expect(root.current).toHaveClass('my-root');
    expect(root.current).toHaveAttribute('id', 'root');
    expect(root.current).toHaveAttribute('data-x', '1');
    expect(root.current?.style.order).toBe('1');
    expect(button.current).toHaveClass('my-button');
    expect(button.current).toHaveAttribute('data-x', '2');

    await user.click(trigger('Details'));
    expect(onClick).toHaveBeenCalledOnce();
    expect(trigger('Details')).toHaveAttribute('aria-controls', 'panel');
    expect(panel.current).toHaveAttribute('data-x', '3');
    // The class goes inside, where padding opens and closes with the content.
    expect(screen.getByText('Europe')).toHaveClass('my-content');
  });
});

describe('content', () => {
  it('has a header without any content under it', async () => {
    const user = userEvent.setup();
    render(<Collapsible title="Billing" />);
    await user.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    await expectNoA11yViolations();
  });

  it('has no header without a title', () => {
    render(<Collapsible title={false}>Europe</Collapsible>);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(content()).toBeVisible();
  });
});
