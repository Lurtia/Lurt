import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Checkbox } from '../../forms/checkbox';
import { Select } from '../../forms/select';

import {
  Modal,
  ModalClose,
  ModalContent,
  ModalTrigger,
  type ModalContentProps,
  type ModalProps,
} from './modal';
import * as stories from './modal.stories';

function Example({
  content,
  ...props
}: Partial<ModalProps> & { content?: Partial<ModalContentProps> }) {
  return (
    <Modal {...props}>
      <ModalTrigger>Open</ModalTrigger>
      <ModalContent
        title="Delete project?"
        description="You cannot undo it."
        actions={<ModalClose>Cancel</ModalClose>}
        {...content}
      />
    </Modal>
  );
}

const open = () => userEvent.click(screen.getByRole('button', { name: 'Open' }));
const gone = (role = 'dialog') =>
  waitFor(() => expect(screen.queryByRole(role)).not.toBeInTheDocument());

describe('Modal', () => {
  it('leaves focus alone once the page is gone, as jsdom is after a test', async () => {
    const view = render(<Example />);
    await open();
    view.unmount();
    vi.stubGlobal('MutationObserver', undefined);
    // Past the frame and the timer the dialog left behind.
    await new Promise((resolve) => setTimeout(resolve, 100));
    vi.unstubAllGlobals();
  });

  it('is a dialog named by its title and described by its description', async () => {
    render(<Example />);
    await open();
    const dialog = screen.getByRole('dialog', { name: 'Delete project?' });
    expect(dialog).toHaveAccessibleDescription('You cannot undo it.');
    expect(dialog).toHaveClass('motion-dialog');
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

  it('closes on a press outside', async () => {
    render(<Example />);
    await open();
    await userEvent.click(document.querySelector('.motion-backdrop')!);
    await gone();
  });

  it('is an alert dialog with a mark, and stays on a press outside, when dangerous', async () => {
    render(<Example variant="danger" />);
    await open();
    const dialog = screen.getByRole('alertdialog', { name: 'Delete project?' });
    expect(dialog.querySelector('.bg-danger-soft .lucide-trash-2')).toBeInTheDocument();
    await userEvent.click(document.querySelector('.motion-backdrop')!);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await gone('alertdialog');
  });

  it('focuses the first field of a form', async () => {
    render(<Example variant="form" content={{ children: <input aria-label="Name" /> }} />);
    await open();
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus());
  });

  it('can be a form itself', async () => {
    const onSubmit = vi.fn();
    render(
      <Example
        variant="form"
        content={{
          render: (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                onSubmit();
              }}
            />
          ),
          children: <input aria-label="Name" />,
          actions: <button type="submit">Create</button>,
        }}
      />,
    );
    await open();
    await userEvent.type(screen.getByRole('textbox'), 'Lurt{Enter}');
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it.each(['info', 'confirm', 'danger', 'form'] as const)(
    'is accessible when open, %s',
    async (type) => {
      render(<Example variant={type} defaultOpen content={{ children: <input aria-label="Name" /> }} />);
      await screen.findByRole(type === 'danger' ? 'alertdialog' : 'dialog');
      await expectNoA11yViolations();
    },
  );

  it('hides the page behind it from assistive technology', async () => {
    render(
      <>
        <main>Page</main>
        <Example />
      </>,
    );
    await open();
    expect(screen.queryByRole('main')).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.getByRole('main')).toBeInTheDocument());
  });

  it('starts on the X, the least destructive control', async () => {
    render(<Example variant="danger" />);
    await open();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus());
  });

  it('can be uncontrolled', async () => {
    const onOpenChange = vi.fn();
    render(<Example defaultOpen onOpenChange={onOpenChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await gone();
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
  });

  it('stays as it is when the parent refuses the change', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Example open onOpenChange={onOpenChange} />);
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledOnce();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    rerender(<Example open={false} onOpenChange={onOpenChange} />);
    await gone();
    await open();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not take the second click of a double-click as a press outside', async () => {
    const onOpenChange = vi.fn();
    render(<Example defaultOpen onOpenChange={onOpenChange} />);
    const backdrop = document.querySelector('.motion-backdrop')!;
    fireEvent.pointerDown(backdrop);
    fireEvent.click(backdrop, { detail: 2 });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();

    fireEvent.pointerDown(backdrop);
    fireEvent.click(backdrop, { detail: 1 });
    expect(onOpenChange).toHaveBeenCalledOnce();
  });

  it('does not open from a disabled trigger', async () => {
    render(
      <Modal>
        <ModalTrigger disabled>Open</ModalTrigger>
        <ModalContent title="Title" />
      </Modal>,
    );
    await open();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('forwards the ref and the attributes to the dialog, after its own handlers', async () => {
    const ref = createRef<HTMLDivElement>();
    const handlers = { onClick: vi.fn(), onClickCapture: vi.fn(), onKeyDown: vi.fn() };
    render(
      <Example
        defaultOpen
        content={{
          ref,
          id: 'project',
          className: 'w-80',
          style: { top: 1 },
          'aria-label': 'ignored under the title',
          ...handlers,
          ...{ 'data-testid': 'popup' },
        }}
      />,
    );
    const dialog = screen.getByRole('dialog', { name: 'Delete project?' });
    expect(ref.current).toBe(dialog);
    expect(screen.getByTestId('popup')).toBe(dialog);
    expect(dialog).toHaveAttribute('id', 'project');
    expect(dialog).toHaveClass('w-80', 'motion-dialog');
    expect(dialog).not.toHaveClass('w-105');
    expect(dialog.style.top).toBe('1px');
    await userEvent.click(screen.getByText('You cannot undo it.'));
    await userEvent.keyboard('{Tab}');
    Object.values(handlers).forEach((handler) => expect(handler).toHaveBeenCalled());
  });

  it('leaves the mark out when the icon is null', () => {
    render(<Example variant="danger" defaultOpen content={{ icon: null }} />);
    expect(screen.getByRole('alertdialog').querySelector('.bg-danger-soft')).toBeNull();
  });

  it('forwards the ref and the class of the trigger and of a close button', () => {
    const trigger = createRef<HTMLButtonElement>();
    const close = createRef<HTMLButtonElement>();
    render(
      <Modal defaultOpen>
        <ModalTrigger ref={trigger} className="from-trigger">
          Open
        </ModalTrigger>
        <ModalContent
          title="Title"
          actions={
            <ModalClose ref={close} className="from-close">
              Done
            </ModalClose>
          }
        />
      </Modal>,
    );
    expect(trigger.current).toHaveClass('from-trigger');
    expect(close.current).toBe(screen.getByRole('button', { name: 'Done' }));
    expect(close.current).toHaveClass('from-close');
  });

  it('takes another name for the X', () => {
    render(<Example defaultOpen content={{ closeLabel: 'Zamknij' }} />);
    expect(screen.getByRole('button', { name: 'Zamknij' })).toBeInTheDocument();
  });

  it.each([undefined, '', false, []])('draws nothing for content that is %j', (nothing) => {
    render(
      <Example
        defaultOpen
        content={{ description: nothing, actions: nothing, children: nothing }}
      />,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog).not.toHaveAttribute('aria-describedby');
    expect(dialog.querySelectorAll('.pt-4')).toHaveLength(0);
  });

  it('keeps 0, and hundreds of items', () => {
    const many = Array.from({ length: 300 }, (_, index) => <p key={index}>Item {index}</p>);
    render(<Example defaultOpen content={{ description: 0, children: many }} />);
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription('0');
    expect(screen.getByText('Item 299')).toBeInTheDocument();
  });

  it('follows its content while it is open', async () => {
    const { rerender } = render(<Example defaultOpen />);
    rerender(<Example defaultOpen content={{ title: 'Gone', description: undefined }} />);
    await waitFor(() =>
      expect(screen.queryByText('You cannot undo it.')).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('dialog', { name: 'Gone' })).not.toHaveAttribute('aria-describedby');
    rerender(<Example defaultOpen />);
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription('You cannot undo it.');
  });

  it('skips the hidden inputs of custom controls when it looks for the first field', async () => {
    render(
      <Example
        variant="form"
        content={{
          children: (
            <>
              <Select label="Plan" options={[{ value: 'free', label: 'Free' }]} />
              <input aria-label="Name" />
            </>
          ),
        }}
      />,
    );
    await open();
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Plan' })).toHaveFocus());
  });

  it('takes a checkbox for a field, and leaves a disabled one out', async () => {
    render(
      <Example
        variant="form"
        content={{
          children: (
            <>
              <Checkbox label="Old" disabled />
              <Checkbox label="Agree" />
            </>
          ),
        }}
      />,
    );
    await open();
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Agree' })).toHaveFocus());
  });

  function Deletable() {
    const [rows, setRows] = useState(['Atlas', 'Borealis']);
    const [open, setOpen] = useState(false);
    return (
      <Modal open={open} onOpenChange={setOpen}>
        <ul>
          {rows.map((row) => (
            <li key={row}>
              <ModalTrigger>{row}</ModalTrigger>
            </li>
          ))}
        </ul>
        <ModalContent
          title="Delete?"
          actions={
            <ModalClose onClick={() => setRows((all) => all.slice(1))}>Delete</ModalClose>
          }
        />
      </Modal>
    );
  }

  it('moves focus on when the button that opened it is deleted', async () => {
    render(<Deletable />);
    await userEvent.click(screen.getByRole('button', { name: 'Atlas' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Borealis' })).toHaveFocus());

    // With nothing left to Tab to, the list itself takes it.
    await userEvent.keyboard('{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.getByRole('list')).toHaveFocus());
    await userEvent.tab();
    expect(screen.getByRole('list', { hidden: true })).not.toHaveAttribute('tabindex');
  });

  it('leaves the tabindex of a container that takes focus as it is', async () => {
    function Scroller() {
      const [rows, setRows] = useState(['Atlas']);
      return (
        <Modal>
          <ul tabIndex={0}>
            {rows.map((row) => (
              <li key={row}>
                <ModalTrigger>{row}</ModalTrigger>
              </li>
            ))}
          </ul>
          <ModalContent
            title="Delete?"
            actions={<ModalClose onClick={() => setRows([])}>Delete</ModalClose>}
          />
        </Modal>
      );
    }
    render(<Scroller />);
    await userEvent.click(screen.getByRole('button', { name: 'Atlas' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.getByRole('list')).toHaveFocus());
    await userEvent.tab();
    expect(screen.getByRole('list', { hidden: true })).toHaveAttribute('tabindex', '0');
  });

  it('leaves focus alone when the whole view is gone', async () => {
    const view = render(<Deletable />);
    await userEvent.click(screen.getByRole('button', { name: 'Atlas' }));
    view.unmount();
    view.container.remove();
    render(<button type="button">Elsewhere</button>);
    await new Promise((done) => setTimeout(done, 20));
    expect(document.body).toHaveFocus();
  });

  it('closes the top dialog only when they are nested', async () => {
    render(
      <Example
        defaultOpen
        content={{
          children: (
            <Modal variant="danger">
              <ModalTrigger>Delete</ModalTrigger>
              <ModalContent title="Sure?" />
            </Modal>
          ),
        }}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await userEvent.keyboard('{Escape}');
    await gone('alertdialog');
    expect(screen.getByRole('dialog', { name: 'Delete project?' })).toBeInTheDocument();
  });

  it('works in Strict Mode, and can be unmounted while open', async () => {
    const error = vi.spyOn(console, 'error');
    const { unmount } = render(
      <StrictMode>
        <Example />
      </StrictMode>,
    );
    await open();
    await userEvent.keyboard('{Escape}');
    await gone();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus());
    await open();
    unmount();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
