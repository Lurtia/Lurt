import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createToastManager, ToastProvider, type ToastProviderProps } from './toast';

afterEach(() => vi.useRealTimers());

function setup(props?: Omit<ToastProviderProps, 'toastManager'>) {
  const manager = createToastManager();
  render(<ToastProvider {...props} toastManager={manager} />);
  return manager;
}

const toasts = () => screen.queryAllByRole('dialog');

const activeTone = (toast: HTMLElement) =>
  toast.querySelector('[data-tone]:not([data-inactive])')?.getAttribute('data-tone');

describe('Toast', () => {
  it('shows a toast with its title and message', () => {
    const manager = setup();
    act(() => void manager.add({ title: 'Project created', description: 'Lurt is ready.' }));
    expect(
      screen.getByRole('dialog', { name: 'Project created', description: 'Lurt is ready.' }),
    ).toBeInTheDocument();
  });

  it.each([
    [undefined, 'neutral'],
    ['success', 'success'],
    ['warning', 'warning'],
    ['danger', 'danger'],
    ['error', 'danger'],
    ['info', 'info'],
    ['loading', 'loading'],
  ])('shows type %s with the %s icon', (type, tone) => {
    const manager = setup();
    act(() => void manager.add({ type, title: 'Title' }));
    expect(activeTone(screen.getByRole('dialog'))).toBe(tone);
  });

  it('stacks the newest first and keeps no more than the limit usable', () => {
    const manager = setup({ limit: 2 });
    act(() => {
      manager.add({ title: 'One' });
      manager.add({ title: 'Two' });
      manager.add({ title: 'Three' });
    });
    const [newest, middle, oldest] = screen.getAllByRole('dialog', { hidden: true });
    expect(newest).toHaveTextContent('Three');
    expect(middle).toHaveTextContent('Two');
    expect(oldest).toHaveTextContent('One');
    expect(oldest).toHaveAttribute('data-limited');
  });

  it('is removed by its close button', async () => {
    const manager = setup();
    act(() => void manager.add({ title: 'Title' }));
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(toasts()).toEqual([]));
  });

  it('is closed with Escape once focused', async () => {
    const manager = setup();
    act(() => void manager.add({ title: 'Title' }));
    act(() => screen.getByRole('dialog').focus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(toasts()).toEqual([]));
  });

  it('can be left without a close button', () => {
    const manager = setup();
    act(() => void manager.add({ title: 'Title', data: { close: false } }));
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  });

  it('closes by itself after its timeout', () => {
    vi.useFakeTimers();
    const manager = setup({ timeout: 1000 });
    act(() => void manager.add({ title: 'Title' }));
    act(() => vi.advanceTimersByTime(999));
    expect(toasts()).toHaveLength(1);
    act(() => vi.advanceTimersByTime(1));
    expect(toasts()).toEqual([]);
  });

  it('follows a promise from loading to success', async () => {
    const manager = setup();
    let resolve = () => {};
    act(() => {
      void manager.promise(new Promise<void>((done) => (resolve = done)), {
        loading: { title: 'Uploading', data: { close: false } },
        success: { title: 'Uploaded', data: { close: true } },
        error: 'Failed',
      });
    });
    const toast = screen.getByRole('dialog');
    expect(activeTone(toast)).toBe('loading');
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();

    await act(async () => resolve());
    await waitFor(() => expect(toast).not.toHaveTextContent('Uploading'));
    expect(toast).toHaveTextContent('Uploaded');
    expect(activeTone(toast)).toBe('success');
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });
});
