import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { createToastManager, ToastProvider, type ToastProviderProps } from './toast';
import * as stories from './toast.stories';

afterEach(() => vi.useRealTimers());

function setup(props?: Omit<ToastProviderProps, 'toastManager'>) {
  const manager = createToastManager();
  render(<ToastProvider {...props} toastManager={manager} />);
  return manager;
}

const toasts = () => screen.queryAllByRole('dialog');

const activeTone = (toast: HTMLElement) =>
  toast.querySelector('[data-tone]:not([data-inactive])')?.getAttribute('data-tone');

// Toasts have no open state of their own to control: the manager holds them.
// They take no arrow keys, hold no form value and have no disabled state.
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
    act(() => void manager.add({ title: 'Title', data: { closeButton: false } }));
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
        loading: { title: 'Uploading', data: { closeButton: false } },
        success: { title: 'Uploaded', data: { closeButton: true } },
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

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible with toasts of every priority', async () => {
    const manager = setup({ limit: 2 });
    act(() => {
      manager.add({ title: 'Limited away' });
      manager.add({ title: 'Saved', description: 'All changes are in.', type: 'success' });
      manager.add({ title: 'Could not save', type: 'danger', priority: 'high' });
    });
    await expectNoA11yViolations();
  });

  it('announces politely, and interrupts for a high priority', () => {
    const manager = setup();
    const region = screen.getByRole('region', { name: 'Notifications' });
    expect(region).toHaveAttribute('aria-live', 'polite');
    act(() => void manager.add({ title: 'Saved' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    act(() => void manager.add({ title: 'Could not save', priority: 'high' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save');
    // Once: the card itself is hidden from the polite region until focused.
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('names a toast without a title by its message, or else by the stack', async () => {
    const manager = setup();
    act(() => void manager.add({ description: 'Only a message.' }));
    act(() => void manager.add({ type: 'success', title: '' }));
    expect(screen.getByRole('dialog', { name: 'Only a message.' })).not.toHaveAttribute(
      'aria-describedby',
    );
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('draws a title of 0', () => {
    const manager = setup();
    act(() => void manager.add({ title: 0 }));
    expect(screen.getByRole('dialog', { name: '0' })).toBeInTheDocument();
  });

  it('gains and loses its message with an update', async () => {
    const manager = setup();
    let id = '';
    act(() => void (id = manager.add({ title: 'Title' })));
    const toast = screen.getByRole('dialog');
    act(() => manager.update(id, { description: 'More.' }));
    expect(toast).toHaveAccessibleDescription('More.');
    act(() => manager.update(id, { description: undefined }));
    await waitFor(() => expect(toast).not.toHaveTextContent('More.'));
    expect(toast).not.toHaveAttribute('aria-describedby');
  });

  it('can be translated', () => {
    const manager = setup({ closeLabel: 'Zamknij', 'aria-label': 'Powiadomienia' });
    act(() => void manager.add({ title: 'Tytuł' }));
    act(() => void manager.add({}));
    expect(screen.getByRole('region', { name: 'Powiadomienia' })).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Powiadomienia' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Zamknij' })).toHaveLength(2);
  });

  it('forwards to the viewport without giving up its own handlers', () => {
    const ref = vi.fn();
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    const onMouseEnter = vi.fn();
    const manager = setup({
      ref,
      id: 'stack',
      className: 'custom',
      style: { color: 'red' },
      // A JSX attribute in real use, which an object literal cannot spell.
      ...({ 'data-testid': 'stack' } as object),
      'aria-describedby': 'hint',
      onFocus,
      onKeyDown,
      onMouseEnter,
      timeout: 0,
    });
    const region = screen.getByTestId('stack');
    expect(ref).toHaveBeenCalledWith(region);
    expect(region).toHaveAttribute('id', 'stack');
    expect(region).toHaveAttribute('aria-describedby', 'hint');
    expect(region).toHaveClass('custom', 'fixed');
    expect(region.style.color).toBe('red');
    act(() => void manager.add({ title: 'Title' }));
    act(() => screen.getByRole('dialog').focus());
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'a' });
    fireEvent.mouseEnter(region);
    expect(onFocus).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(onMouseEnter).toHaveBeenCalled();
    expect(region).toHaveAttribute('data-expanded');
  });

  it('keeps Escape from whatever is behind it', async () => {
    const outside = vi.fn();
    document.addEventListener('keydown', outside);
    const manager = setup();
    act(() => void manager.add({ title: 'Title' }));
    act(() => screen.getByRole('dialog').focus());
    await userEvent.keyboard('{Escape}');
    expect(outside).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    expect(outside).toHaveBeenCalled();
    document.removeEventListener('keydown', outside);
  });

  describe('focus', () => {
    function withTrigger() {
      const manager = createToastManager();
      render(
        <>
          <button type="button">Save</button>
          <ToastProvider toastManager={manager} />
        </>,
      );
      act(() => screen.getByRole('button', { name: 'Save' }).focus());
      return manager;
    }
    const trigger = () => screen.getByRole('button', { name: 'Save' });
    const closeOf = (name: string) =>
      screen.getByRole('dialog', { name }).querySelector<HTMLButtonElement>('button')!;

    it('moves to the next toast, then back to where it came from', async () => {
      const manager = withTrigger();
      act(() => {
        manager.add({ title: 'One' });
        manager.add({ title: 'Two' });
      });
      // Tabbed into rather than reached with F6.
      await userEvent.tab();
      await userEvent.tab();
      expect(closeOf('Two')).toHaveFocus();
      await userEvent.keyboard('{Enter}');
      expect(screen.getByRole('dialog', { name: 'One' })).toHaveFocus();
      await userEvent.keyboard('{Escape}');
      expect(trigger()).toHaveFocus();
    });

    it('comes back when the manager closes everything', async () => {
      const manager = withTrigger();
      act(() => {
        manager.add({ title: 'One' });
        manager.add({ title: 'Two' });
      });
      await userEvent.tab();
      act(() => manager.close());
      expect(trigger()).toHaveFocus();
    });

    it('comes back after F6', async () => {
      const manager = withTrigger();
      act(() => void manager.add({ title: 'One' }));
      await userEvent.keyboard('{F6}');
      expect(screen.getByRole('region')).toHaveFocus();
      await userEvent.tab();
      await userEvent.keyboard('{Escape}');
      expect(trigger()).toHaveFocus();
    });

    it('closes the front toast with Escape while the stack itself has focus', async () => {
      const outside = vi.fn();
      const manager = withTrigger();
      act(() => {
        manager.add({ title: 'One' });
        manager.add({ title: 'Two' });
      });
      await userEvent.keyboard('{F6}');
      document.addEventListener('keydown', outside);
      await userEvent.keyboard('{Escape}');
      document.removeEventListener('keydown', outside);
      expect(outside).not.toHaveBeenCalled();
      await waitFor(() => expect(toasts()).toHaveLength(1));
      expect(screen.getByRole('dialog', { name: 'One' })).toHaveFocus();
    });

    it('moves on when new toasts push the focused one over the limit', async () => {
      const manager = withTrigger();
      act(() => void manager.add({ title: 'One' }));
      act(() => screen.getByRole('dialog').focus());
      act(() => {
        manager.add({ title: 'Two' });
        manager.add({ title: 'Three' });
        manager.add({ title: 'Four' });
      });
      expect(screen.getByRole('dialog', { name: 'Four' })).toHaveFocus();
    });

    it('stays on the toast when its focused X is taken away', async () => {
      const manager = withTrigger();
      let id = '';
      act(() => void (id = manager.add({ title: 'One' })));
      act(() => closeOf('One').focus());
      act(() => manager.update(id, { data: { closeButton: false } }));
      expect(screen.getByRole('dialog')).toHaveFocus();
    });
  });

  it('keeps hundreds of toasts to the limit', () => {
    const manager = setup();
    act(() => {
      for (let index = 0; index < 200; index++) manager.add({ title: `Toast ${index}` });
    });
    expect(toasts().filter((toast) => !toast.hasAttribute('data-limited'))).toHaveLength(3);
  });

  it('updates the toast that has the id it is added with again', () => {
    const manager = setup();
    act(() => void manager.add({ id: 'save', title: 'Saving' }));
    act(() => void manager.add({ id: 'save', title: 'Saved' }));
    expect(toasts()).toHaveLength(1);
    expect(screen.getByRole('dialog', { name: 'Saved' })).toBeInTheDocument();
  });

  describe('with an action', () => {
    const undo = () => screen.getByRole('button', { name: 'Undo' });

    it('runs it and closes the toast', async () => {
      const manager = setup();
      const onClick = vi.fn();
      act(
        () =>
          void manager.add({ title: 'Deleted', actionProps: { children: 'Undo', onClick } }),
      );
      await userEvent.click(undo());
      expect(onClick).toHaveBeenCalledOnce();
      await waitFor(() => expect(toasts()).toEqual([]));
    });

    it('keeps the toast when the action says so', async () => {
      const manager = setup();
      act(
        () =>
          void manager.add({
            title: 'Deleted',
            actionProps: { children: 'Undo', onClick: (event) => event.preventDefault() },
          }),
      );
      await userEvent.click(undo());
      expect(toasts()).toHaveLength(1);
    });

    it('is a button that does not submit, reached and pressed with the keyboard', async () => {
      const manager = setup();
      const onClick = vi.fn();
      act(
        () =>
          void manager.add({ title: 'Deleted', actionProps: { children: 'Undo', onClick } }),
      );
      expect(undo()).toHaveAttribute('type', 'button');
      act(() => screen.getByRole('dialog').focus());
      await userEvent.tab();
      expect(undo()).toHaveFocus();
      await userEvent.keyboard('{Enter}');
      expect(onClick).toHaveBeenCalledOnce();
      await waitFor(() => expect(toasts()).toEqual([]));
    });

    it('is added, renamed and taken away by updates', async () => {
      const manager = setup();
      let id = '';
      act(() => void (id = manager.add({ title: 'One' })));
      expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
      act(() => manager.update(id, { actionProps: { children: 'Undo' } }));
      expect(undo()).toBeInTheDocument();
      act(() => manager.update(id, { title: 'Two' }));
      expect(undo()).toBeInTheDocument();
      act(() => manager.update(id, { actionProps: { children: 'Open' } }));
      expect(await screen.findByRole('button', { name: 'Open' })).toBeInTheDocument();
      act(() => undoOrOpen().focus());
      act(() => manager.update(id, { actionProps: undefined }));
      await waitFor(() =>
        expect(screen.queryByRole('button', { name: 'Open' })).not.toBeInTheDocument(),
      );
      expect(screen.getByRole('dialog')).toHaveFocus();
    });

    const undoOrOpen = () => screen.getByRole('button', { name: /Undo|Open/ });

    it('is accessible', async () => {
      const manager = setup();
      act(
        () => void manager.add({ title: 'Deleted', actionProps: { children: 'Undo' } }),
      );
      await expectNoA11yViolations();
    });
  });

  it('adds one toast per call in Strict Mode', async () => {
    const manager = createToastManager();
    const view = render(
      <StrictMode>
        <ToastProvider toastManager={manager} />
      </StrictMode>,
    );
    act(() => void manager.add({ title: 'Title' }));
    expect(toasts()).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(toasts()).toEqual([]));
    act(() => void manager.add({ title: 'Again' }));
    view.unmount();
    expect(toasts()).toEqual([]);
  });
});
