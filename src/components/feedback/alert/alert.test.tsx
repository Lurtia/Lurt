import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { hasFocus } from '../../../lib/has-focus';
import { renderInShadow } from '../../../test/shadow';
import { Alert, type AlertProps } from './alert';
import * as stories from './alert.stories';
import { swapKey } from './swap-key';

const activeTone = (alert: HTMLElement) =>
  alert.querySelector('[data-tone]:not([data-inactive])')?.getAttribute('data-tone');

describe('swapKey', () => {
  const First = (_: { size?: number }) => null;
  const Second = () => null;

  it('changes with plain text, also when JSX splits it', () => {
    expect(swapKey(<>{2} files</>)).toBe(swapKey('2 files'));
    expect(swapKey(<>{3} files</>)).not.toBe(swapKey(<>{2} files</>));
  });

  it('changes when an element is replaced, not when its props or text do', () => {
    expect(swapKey(<First size={1} />)).toBe(swapKey(<First size={2} />));
    expect(swapKey(<First />)).not.toBe(swapKey(<Second />));
    expect(swapKey(<First key="a" />)).not.toBe(swapKey(<First key="b" />));
    expect(swapKey(<b>2 files</b>)).toBe(swapKey(<b>3 files</b>));
    expect(
      swapKey(
        <>
          <First />
        </>,
      ),
    ).not.toBe(
      swapKey(
        <>
          <Second />
        </>,
      ),
    );
  });
});

describe('Alert', () => {
  it('shows its title, message and action', () => {
    render(<Alert title="Saved" description="All good." action={<button>Undo</button>} />);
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

  describe('announces a polite alert when it appears', () => {
    const said = () =>
      [...document.querySelectorAll('[data-alert-announcement]')].map((node) => node.textContent);

    afterEach(() => {
      vi.useRealTimers();
      document.querySelectorAll('[data-alert-announcement]').forEach((node) => node.remove());
    });

    it.each(['info', 'success'] as const)('from a region that was empty, for %s', (tone) => {
      vi.useFakeTimers();
      render(
        <Alert tone={tone} title="Saved" description="All good." action={<button>Undo</button>} />,
      );
      act(() => vi.advanceTimersByTime(0));
      expect(said()).toEqual(['']);
      act(() => vi.advanceTimersByTime(100));
      expect(said()).toEqual(['Saved All good.']);
      act(() => vi.advanceTimersByTime(5000));
      expect(said()).toEqual([]);
    });

    it('each time it opens, also in Strict Mode', () => {
      vi.useFakeTimers();
      const alert = (open: boolean) => (
        <StrictMode>
          <Alert title="Saved" open={open} appear={false} />
        </StrictMode>
      );
      const { rerender } = render(alert(false));
      act(() => vi.advanceTimersByTime(200));
      expect(said()).toEqual([]);
      rerender(alert(true));
      act(() => vi.advanceTimersByTime(200));
      expect(said()).toEqual(['Saved']);
    });

    it('not one that is out of sight of a screen reader', () => {
      vi.useFakeTimers();
      render(
        <>
          <div inert>
            <Alert title="Inert" />
          </div>
          <div aria-hidden>
            <Alert title="Hidden" />
          </div>
        </>,
      );
      act(() => vi.advanceTimersByTime(200));
      expect(said()).toEqual([]);
    });

    it('not one that is there from the start, nor an urgent one', () => {
      vi.useFakeTimers();
      render(
        <>
          <Alert title="Standing" appear={false} />
          <Alert title="Urgent" tone="danger" />
          <Alert title="Mine" role="note" />
        </>,
      );
      act(() => vi.advanceTimersByTime(200));
      expect(said()).toEqual([]);
    });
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
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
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
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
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
    render(<Alert title="Title" closeButton={false} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('passes props and className to the card', () => {
    render(<Alert title="Title" id="trial" className="rounded-md" />);
    const alert = screen.getByRole('status');
    expect(alert).toHaveAttribute('id', 'trial');
    expect(alert).toHaveClass('rounded-md');
    expect(alert).not.toHaveClass('rounded-[28px]');
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible with custom content and a translated close button', async () => {
    render(
      <Alert
        tone="danger"
        variant="card"
        title="Błąd"
        description={<a href="#help">Pomoc</a>}
        icon={<svg />}
        closeLabel="Zamknij"
      />,
    );
    expect(screen.getByRole('button', { name: 'Zamknij' })).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('forwards ref, style, data and aria attributes and keeps the caller handlers', async () => {
    const ref = createRef<HTMLDivElement>();
    const onClick = vi.fn();
    const onFocus = vi.fn();
    render(
      <Alert
        title="Title"
        ref={ref}
        style={{ marginTop: 4 }}
        data-testid="card"
        aria-describedby="help"
        onClick={onClick}
        onFocus={onFocus}
      />,
    );
    const card = screen.getByTestId('card');
    expect(ref.current).toBe(card);
    expect(card).toHaveStyle({ marginTop: '4px' });
    expect(card).toHaveAttribute('aria-describedby', 'help');

    await userEvent.tab();
    expect(onFocus).toHaveBeenCalled();
    await userEvent.click(card);
    expect(onClick).toHaveBeenCalled();
  });

  it('takes another role from its owner', () => {
    render(<Alert title="Title" role="note" />);
    expect(screen.getByRole('note')).toBeInTheDocument();
  });

  it('draws 0 as content and leaves empty strings out', () => {
    const { rerender } = render(<Alert title="Errors" description={0} action="" />);
    expect(screen.getByRole('status')).toHaveTextContent('Errors0');
    rerender(<Alert title="Errors" description="" action={false} />);
    expect(screen.getByRole('status')).not.toHaveTextContent('0');
  });

  it('keeps one copy of the text when it changes', async () => {
    const { rerender } = render(<Alert title="Uploading" description="Three left." />);
    rerender(<Alert title="Done" tone="success" description="All there." />);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/^DoneAll there\.$/));
    rerender(<Alert title="Done" tone="success" />);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/^Done$/));
  });

  it('keeps focus on the action when the text around it changes', async () => {
    const action = <button type="button">Retry</button>;
    const { rerender } = render(<Alert title="Failed" description="Once." action={action} />);
    await userEvent.tab();
    rerender(<Alert title="Failed again" description="Twice." action={action} />);
    expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();
  });

  it('returns focus to where it came from when dismissed', async () => {
    render(
      <>
        <button type="button">Before</button>
        <Alert title="Title" />
        <button type="button">After</button>
      </>,
    );
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
  });

  it.each([
    ['the next control', ['Before', 'After'], 'After'],
    ['the previous control', ['Before'], 'Before'],
  ])('moves focus to %s when it did not come from anywhere', async (_, names, expected) => {
    render(
      <>
        <button type="button">{names[0]}</button>
        <Alert title="Title" />
        {names[1] ? <button type="button">{names[1]}</button> : null}
      </>,
    );
    act(() => screen.getByRole('button', { name: 'Close' }).focus());
    await userEvent.keyboard(' ');
    expect(screen.getByRole('button', { name: expected })).toHaveFocus();
  });

  it('leaves focus on its container when the page has nothing else', async () => {
    render(
      <section data-testid="page">
        <Alert title="Title" />
      </section>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    const page = screen.getByTestId('page');
    expect(page).toHaveFocus();
    act(() => page.blur());
    expect(page).not.toHaveAttribute('tabindex');
  });

  it('keeps focus inside the dialog that holds it', async () => {
    render(
      <>
        <div role="dialog" aria-label="Settings">
          <button type="button">Save</button>
          <Alert title="Title" />
        </div>
        <button type="button">Outside</button>
      </>,
    );
    act(() => screen.getByRole('button', { name: 'Close' }).focus());
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
  });

  it('moves focus out when the owner closes it from its action', async () => {
    function Owner() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <Alert
            open={open}
            title="Title"
            action={
              <button type="button" onClick={() => setOpen(false)}>
                Undo
              </button>
            }
          />
          <button type="button">After</button>
        </>
      );
    }
    render(<Owner />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('moves focus on when the focused action is taken away', async () => {
    const { rerender } = render(<Alert title="Title" action={<button>Undo</button>} />);
    await userEvent.tab();
    rerender(<Alert title="Title" />);
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it.each([
    ['action', { action: <button type="button">Retry</button> }, { action: <a href="#a">Why</a> }],
    ['link in the description', { description: <a href="#a">Why</a> }, { description: 'Fixed.' }],
    ['link in a removed description', { description: <a href="#a">Why</a> }, {}],
  ])('holds focus when the focused %s is replaced', async (_, before, after) => {
    const { rerender } = render(<Alert title="Title" {...before} />);
    await userEvent.tab();
    rerender(<Alert title="Title" {...after} />);
    const card = screen.getByRole('status');
    expect(card).toHaveFocus();
    await userEvent.tab();
    expect(card).not.toHaveAttribute('tabindex');
  });

  it('keeps the action and its focus while only its props change', async () => {
    const view = (label: string, busy: boolean) => (
      <Alert
        title="Title"
        action={
          <>
            <button type="button" aria-busy={busy}>
              {label}
            </button>
          </>
        }
      />
    );
    const { rerender } = render(view('Retry', false));
    await userEvent.tab();
    const button = screen.getByRole('button', { name: 'Retry' });
    rerender(view('Retrying', true));
    expect(button).toHaveFocus();
    expect(button).toHaveTextContent('Retrying');
  });

  it('leaves focus alone when it is elsewhere', () => {
    const { rerender } = render(
      <>
        <input aria-label="Name" />
        <Alert open title="Title" />
      </>,
    );
    act(() => screen.getByRole('textbox').focus());
    rerender(
      <>
        <input aria-label="Name" />
        <Alert open={false} title="Title" />
      </>,
    );
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('works in Strict Mode, toggled faster than it can animate', async () => {
    const view = (props: Partial<AlertProps>) => (
      <StrictMode>
        <Alert title="Title" {...props} />
      </StrictMode>
    );
    const { rerender } = render(view({ open: true }));
    for (let index = 0; index < 3; index++) {
      rerender(view({ open: false }));
      rerender(view({ open: true }));
    }
    expect(screen.getByRole('status')).toBeInTheDocument();
    rerender(view({ open: false }));
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
  });

  it('animates in when it mounts in the browser', () => {
    const { container } = render(<Alert title="Title" />);
    expect(container.firstElementChild).toHaveAttribute('data-starting-style');
  });

  it('stays visible when it was rendered on the server', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const element = <Alert title="Title" />;
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(element);
    expect(container.innerHTML).not.toContain('data-starting-style');

    const root = await act(async () => hydrateRoot(container, element));
    expect(container.firstElementChild).not.toHaveAttribute('data-starting-style');
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });
});

describe('Alert in a shadow root', () => {
  it('returns focus to where it came from when dismissed', async () => {
    const view = renderInShadow(
      <>
        <button type="button">Before</button>
        <Alert title="Title" />
        <button type="button">After</button>
      </>,
    );
    const before = view.getByRole('button', { name: 'Before' });
    act(() => before.focus());
    act(() => view.getByRole('button', { name: 'Close' }).focus());
    await userEvent.keyboard('{Enter}');
    expect(hasFocus(before)).toBe(true);
  });

  it('holds the focus of an action that is replaced', () => {
    const view = renderInShadow(
      <Alert title="Failed" action={<button type="button">Retry</button>} />,
    );
    view.getByRole('button', { name: 'Retry' }).focus();
    view.rerender(<Alert title="Failed" action={<a href="#log">Open the log</a>} />);
    expect(hasFocus(view.getByRole('status'))).toBe(true);
  });
});
