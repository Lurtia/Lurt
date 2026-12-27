import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Alert } from './alert';

const activeTone = (alert: HTMLElement) =>
  alert.querySelector('[data-tone]:not([data-inactive])')?.getAttribute('data-tone');

describe('Alert', () => {
  it('shows its title, message and action', () => {
    render(<Alert title="Saved" message="All good." action={<button>Undo</button>} />);
    const alert = screen.getByRole('status');
    expect(alert).toHaveTextContent('Saved');
    expect(alert).toHaveTextContent('All good.');
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
  });

  it.each([
    ['info', 'status'],
    ['success', 'status'],
    ['warning', 'alert'],
    ['danger', 'alert'],
  ] as const)('announces %s with role %s and its icon', (tone, role) => {
    render(<Alert tone={tone} title="Title" />);
    expect(activeTone(screen.getByRole(role))).toBe(tone);
  });

  it('is tinted by default and floats as a card', () => {
    const { rerender } = render(<Alert tone="success" title="Title" />);
    expect(screen.getByRole('status')).toHaveClass('bg-alert-success');
    rerender(<Alert tone="success" variant="card" title="Title" />);
    expect(screen.getByRole('status')).toHaveClass('bg-surface-raised', 'shadow-soft-4');
  });

  it('closes itself when dismissed', async () => {
    const onOpenChange = vi.fn();
    render(<Alert title="Title" onOpenChange={onOpenChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('is dismissed with the keyboard', async () => {
    render(<Alert title="Title" />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
  });

  it('stays open when controlled until the owner closes it', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Alert open title="Title" onOpenChange={onOpenChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole('status')).toBeInTheDocument();

    rerender(<Alert open={false} title="Title" />);
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
  });

  it('comes back when opened again', async () => {
    function Owner() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          <Alert open={open} title="Title" />
        </>
      );
    }
    render(<Owner />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('can be left without a dismiss button', () => {
    render(<Alert title="Title" dismiss={false} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('passes props and className to the card', () => {
    render(<Alert title="Title" id="trial" className="rounded-md" />);
    const alert = screen.getByRole('status');
    expect(alert).toHaveAttribute('id', 'trial');
    expect(alert).toHaveClass('rounded-md');
    expect(alert).not.toHaveClass('rounded-[28px]');
  });
});
