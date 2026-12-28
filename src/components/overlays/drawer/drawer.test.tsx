import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';

import { Drawer, DrawerClose, DrawerContent, DrawerTrigger, type DrawerProps } from './drawer';
import * as stories from './drawer.stories';

function Example(props: Partial<DrawerProps>) {
  return (
    <Drawer {...props}>
      <DrawerTrigger>Open</DrawerTrigger>
      <DrawerContent title="Details" footer={<DrawerClose>Cancel</DrawerClose>}>
        31 December
      </DrawerContent>
    </Drawer>
  );
}

const open = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Open' }));
  await screen.findByRole('dialog');
};
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

describe('Drawer', () => {
  it('is a dialog named by its title', async () => {
    render(<Example />);
    await open();
    expect(screen.getByRole('dialog', { name: 'Details' })).toHaveTextContent('31 December');
  });

  it.each(['Close', 'Cancel'])('closes with the %s button and returns focus', async (name) => {
    render(<Example />);
    await open();
    await userEvent.click(screen.getByRole('button', { name }));
    await gone();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus());
  });

  it('closes on Escape and reports it', async () => {
    const onOpenChange = vi.fn();
    render(<Example onOpenChange={onOpenChange} />);
    await open();
    await userEvent.keyboard('{Escape}');
    await gone();
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
  });

  it('can be controlled', () => {
    const { rerender } = render(<Example open={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    rerender(<Example open />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it.each([
    ['right', 'motion-drawer-right', 'rounded-l-2xl', 'right'],
    ['left', 'motion-drawer-left', 'rounded-r-2xl', 'left'],
    ['bottom', 'motion-drawer-bottom', 'rounded-t-2xl', 'down'],
    ['top', 'motion-drawer-top', 'rounded-b-2xl', 'up'],
  ] as const)('slides in from the %s edge', (side, motion, radius, swipe) => {
    render(<Example side={side} open />);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass(motion, radius);
    expect(dialog).toHaveAttribute('data-swipe-direction', swipe);
  });

  it('is rounded all round and travels further when floating', () => {
    render(<Example variant="floating" open />);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('rounded-2xl');
    expect(dialog.style.getPropertyValue('--lurt-drawer-closed')).toBe(
      'translateX(calc(100% + 12px))',
    );
  });

  it('has a handle on sheets only', () => {
    const { unmount } = render(<Example side="bottom" open />);
    expect(screen.getByRole('dialog').querySelector('.bg-neutral-soft')).toBeInTheDocument();
    unmount();
    render(<Example side="right" open />);
    expect(screen.getByRole('dialog').querySelector('.bg-neutral-soft')).not.toBeInTheDocument();
  });

  it('leaves out the close button and the handle when asked to', () => {
    render(
      <Drawer side="bottom" open>
        <DrawerContent
          title="Details"
          closeButton={false}
          handle={false}
          footer={<DrawerClose>Done</DrawerClose>}
        />
      </Drawer>,
    );
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
    expect(screen.getByRole('dialog').querySelector('.bg-neutral-soft')).not.toBeInTheDocument();
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible and described when open', async () => {
    render(
      <Drawer defaultOpen>
        <DrawerContent title="Details" description="About the invoice.">
          31 December
        </DrawerContent>
      </Drawer>,
    );
    const dialog = await screen.findByRole('dialog', { name: 'Details' });
    expect(dialog).toHaveAccessibleDescription('About the invoice.');
    await expectNoA11yViolations();
  });

  it('opens with the keyboard and keeps itself open when uncontrolled', async () => {
    render(
      <StrictMode>
        <Example />
      </StrictMode>,
    );
    screen.getByRole('button', { name: 'Open' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await gone();
    await userEvent.keyboard(' ');
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('stays open while a controlling parent refuses to close it', async () => {
    const onOpenChange = vi.fn();
    render(<Example open onOpenChange={onOpenChange} />);
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onOpenChange).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('dialog')).not.toHaveAttribute('data-closed');
  });

  it('forwards the ref, attributes, classes, styles and handlers', async () => {
    const ref = createRef<HTMLDivElement>();
    const onClick = vi.fn();
    const onClickCapture = vi.fn();
    const onSubmit = vi.fn();
    render(
      <Drawer defaultOpen>
        <DrawerContent
          ref={ref}
          id="invoice"
          data-kind="form"
          aria-label="Invoice"
          aria-labelledby={undefined}
          className="w-90"
          style={{ color: 'red' }}
          onClick={onClick}
          onClickCapture={onClickCapture}
          onSubmitCapture={onSubmit}
          title="Details"
        >
          <form onSubmit={(event) => event.preventDefault()}>
            <button type="submit">Send</button>
          </form>
        </DrawerContent>
      </Drawer>,
    );
    const dialog = screen.getByRole('dialog');
    expect(ref.current).toBe(dialog);
    expect(dialog).toHaveAttribute('id', 'invoice');
    expect(dialog).toHaveAttribute('data-kind', 'form');
    expect(dialog).toHaveClass('w-90', 'bg-surface-raised');
    expect(dialog).not.toHaveClass('w-70');
    expect(dialog.style.color).toBe('red');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onClickCapture).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('takes a translated name for the close button', () => {
    render(
      <Drawer defaultOpen>
        <DrawerContent title="Szczegóły" closeLabel="Zamknij" />
      </Drawer>,
    );
    expect(screen.getByRole('button', { name: 'Zamknij' })).toBeInTheDocument();
  });

  it('copes with no description, content or footer, and with hundreds of items', () => {
    const { unmount } = render(
      <Drawer defaultOpen>
        <DrawerContent title="Empty" />
      </Drawer>,
    );
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-describedby');
    // Unmounting while open leaves nothing behind.
    unmount();
    expect(document.querySelector('[role=dialog]')).not.toBeInTheDocument();

    render(
      <Drawer defaultOpen>
        <DrawerContent title="Many">
          {Array.from({ length: 300 }, (_, index) => (
            <p key={index}>Row {index}</p>
          ))}
        </DrawerContent>
      </Drawer>,
    );
    expect(screen.getByText('Row 299')).toBeInTheDocument();
  });

  it('closes only the drawer on top', async () => {
    render(
      <Drawer defaultOpen>
        <DrawerContent title="Outer">
          <Drawer side="bottom">
            <DrawerTrigger>More</DrawerTrigger>
            <DrawerContent title="Inner" />
          </Drawer>
        </DrawerContent>
      </Drawer>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    await screen.findByRole('dialog', { name: 'Inner' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1));
    expect(screen.getByRole('dialog', { name: 'Outer' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'More' })).toHaveFocus());
  });

  it('moves focus next door when the button that opened it is gone', async () => {
    function List() {
      const [rows, setRows] = useState(['One', 'Two']);
      return (
        <ul>
          {rows.map((row) => (
            <li key={row}>
              <Drawer>
                <DrawerTrigger>{row}</DrawerTrigger>
                <DrawerContent
                  title={row}
                  footer={
                    <DrawerClose onClick={() => setRows(rows.filter((other) => other !== row))}>
                      Delete
                    </DrawerClose>
                  }
                />
              </Drawer>
            </li>
          ))}
        </ul>
      );
    }
    render(<List />);
    await userEvent.click(screen.getByRole('button', { name: 'One' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    await gone();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Two' })).toHaveFocus());
  });

  it('keeps focus inside when the focused item is removed', async () => {
    function Removable() {
      const [there, setThere] = useState(true);
      return (
        <Drawer defaultOpen>
          <DrawerContent title="Files">
            {there ? <button onClick={() => setThere(false)}>Delete</button> : null}
          </DrawerContent>
        </Drawer>
      );
    }
    render(<Removable />);
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true),
    );
  });
  it('keeps a footer and description that leave until they have faded', async () => {
    function Editing() {
      const [editing, setEditing] = useState(true);
      return (
        <Drawer defaultOpen>
          <DrawerContent
            title="Invoice"
            description={editing ? 'Unsaved changes' : undefined}
            footer={
              editing ? <button onClick={() => setEditing(false)}>Save</button> : undefined
            }
          >
            31 December
          </DrawerContent>
        </Drawer>
      );
    }
    render(<Editing />);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAccessibleDescription('Unsaved changes');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByText('Unsaved changes')).not.toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
    // The button that had focus is gone.
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

});
