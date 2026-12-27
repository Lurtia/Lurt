import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import {
  Modal,
  ModalClose,
  ModalContent,
  ModalTrigger,
  type ModalContentProps,
  type ModalProps,
} from './modal';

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
    render(<Example type="danger" />);
    await open();
    const dialog = screen.getByRole('alertdialog', { name: 'Delete project?' });
    expect(dialog.querySelector('.bg-danger-soft .lucide-trash-2')).toBeInTheDocument();
    await userEvent.click(document.querySelector('.motion-backdrop')!);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await gone('alertdialog');
  });

  it('focuses the first field of a form', async () => {
    render(<Example type="form" content={{ children: <input aria-label="Name" /> }} />);
    await open();
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus());
  });

  it('can be a form itself', async () => {
    const onSubmit = vi.fn();
    render(
      <Example
        type="form"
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
});
