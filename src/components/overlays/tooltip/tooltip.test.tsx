import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Modal, ModalContent, ModalTrigger } from '../modal';
import { Tooltip, type TooltipProps } from './tooltip';
import * as stories from './tooltip.stories';

function Example(props: Partial<TooltipProps>) {
  return (
    <Tooltip label="Copy the link" delay={0} {...props}>
      <button type="button">Copy</button>
    </Tooltip>
  );
}

const trigger = () => screen.getByRole('button', { name: 'Copy' });
const tooltip = () => screen.queryByRole('tooltip');
const gone = () => waitFor(() => expect(tooltip()).not.toBeInTheDocument());

describe('Tooltip', () => {
  afterEach(() => {
    delete (HTMLElement.prototype as Partial<HTMLElement>).getAnimations;
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible when open', async () => {
    render(<Example defaultOpen />);
    await screen.findByRole('tooltip');
    await expectNoA11yViolations();
  });

  it('opens on keyboard focus, describes the trigger, and closes on Escape', async () => {
    render(<Example />);
    expect(tooltip()).not.toBeInTheDocument();

    await userEvent.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Copy the link');
    expect(trigger()).toHaveAccessibleDescription('Copy the link');
    expect(trigger()).toHaveAccessibleName('Copy');
    expect(trigger()).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    await gone();
    expect(trigger()).not.toHaveAttribute('aria-describedby');
    expect(trigger()).toHaveFocus();
  });

  it('closes when focus moves on', async () => {
    render(<Example />);
    await userEvent.tab();
    await screen.findByRole('tooltip');
    await userEvent.tab();
    await gone();
  });

  it('opens on hover and closes when the pointer leaves', async () => {
    render(<Example />);
    await userEvent.hover(trigger());
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();

    await userEvent.unhover(trigger());
    await gone();
  });

  it('keeps the description the trigger already has', async () => {
    render(
      <>
        <p id="hint">Public link</p>
        <Tooltip label="Copy the link">
          <button type="button" aria-describedby="hint">
            Copy
          </button>
        </Tooltip>
      </>,
    );
    expect(trigger()).toHaveAccessibleDescription('Public link');
    await userEvent.tab();
    await screen.findByRole('tooltip');
    expect(trigger()).toHaveAccessibleDescription('Public link Copy the link');
  });

  it('describes a trigger whose own description is undefined', async () => {
    render(
      <Tooltip label="Copy the link">
        <button type="button" aria-describedby={undefined}>
          Copy
        </button>
      </Tooltip>,
    );
    await userEvent.tab();
    await screen.findByRole('tooltip');
    expect(trigger()).toHaveAccessibleDescription('Copy the link');
  });

  it('keeps the ref and the handlers of the trigger', async () => {
    const ref = createRef<HTMLButtonElement>();
    const onFocus = vi.fn();
    const onClick = vi.fn();
    render(
      <Tooltip label="Copy the link">
        <button type="button" id="own" ref={ref} onFocus={onFocus} onClick={onClick}>
          Copy
        </button>
      </Tooltip>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(ref.current).toBe(trigger());
    expect(trigger()).toHaveAttribute('id', 'own');
    expect(onFocus).toHaveBeenCalledOnce();
    expect(onClick).toHaveBeenCalledOnce();
    await gone();
  });

  it('forwards the ref and attributes to the bubble', async () => {
    const ref = createRef<HTMLDivElement>();
    const onClick = vi.fn();
    render(
      <Example
        open
        ref={ref}
        id="tip"
        className="max-w-none"
        style={{ opacity: 0.5 }}
        data-kind="hint"
        aria-label="Hint"
        onClick={onClick}
      />,
    );
    const bubble = screen.getByRole('tooltip');
    expect(ref.current).toBe(bubble);
    expect(bubble).toHaveAttribute('id', 'tip');
    expect(bubble).toHaveClass('max-w-none', 'motion-pop');
    expect(bubble).not.toHaveClass('max-w-64');
    expect(bubble).toHaveStyle({ opacity: '0.5' });
    expect(bubble).toHaveAttribute('data-kind', 'hint');
    expect(bubble).toHaveAttribute('aria-label', 'Hint');
    expect(trigger()).toHaveAttribute('aria-describedby', 'tip');
    await userEvent.click(bubble);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it.each([
    ['inverse', 'bg-text', 'text-surface'],
    ['accent', 'bg-accent', 'text-on-accent'],
  ] as const)('styles the %s variant and animates', (variant, fill, text) => {
    render(<Example variant={variant} open />);
    expect(screen.getByRole('tooltip')).toHaveClass(fill, text, 'motion-pop', 'text-label-sm');
  });

  it.each(['top', 'bottom', 'left', 'right'] as const)('opens on the %s side', (placement) => {
    render(<Example placement={placement} open />);
    expect(screen.getByRole('tooltip')).toHaveAttribute('data-side', placement);
  });

  it('can start open', async () => {
    render(<Example defaultOpen />);
    expect(tooltip()).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await gone();
  });

  it('can be controlled, and stays as the parent says', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Example open={false} onOpenChange={onOpenChange} />);
    await userEvent.tab();
    expect(onOpenChange).toHaveBeenLastCalledWith(true, expect.anything());
    expect(tooltip()).not.toBeInTheDocument();

    rerender(<Example open onOpenChange={onOpenChange} />);
    expect(tooltip()).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
    expect(tooltip()).toBeInTheDocument();
  });

  it('stays closed when the change is cancelled', async () => {
    render(<Example onOpenChange={(_, details) => details.cancel()} />);
    await userEvent.tab();
    expect(tooltip()).not.toBeInTheDocument();
  });

  it('does not open while disabled, and the trigger still works', async () => {
    const onClick = vi.fn();
    render(
      <Tooltip label="Hidden" delay={0} disabled>
        <button type="button" onClick={onClick}>
          Copy
        </button>
      </Tooltip>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(tooltip()).not.toBeInTheDocument();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('does not point at a bubble it keeps from opening', async () => {
    render(<Example open disabled />);
    await gone();
    expect(trigger()).not.toHaveAttribute('aria-describedby');
  });

  it.each(['', null, undefined, false])('does not open with the label %o', async (label) => {
    const onOpenChange = vi.fn();
    render(<Example label={label} onOpenChange={onOpenChange} />);
    await userEvent.tab();
    await userEvent.hover(trigger());
    expect(tooltip()).not.toBeInTheDocument();
    expect(trigger()).not.toHaveAttribute('aria-describedby');
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('shows a label of zero', () => {
    render(<Example label={0} open />);
    expect(screen.getByRole('tooltip')).toHaveTextContent('0');
  });

  it('closes when its text goes, and does not come back by itself', async () => {
    const { rerender } = render(<Example />);
    await userEvent.hover(trigger());
    await screen.findByRole('tooltip');

    rerender(<Example label="" />);
    await gone();
    rerender(<Example />);
    expect(tooltip()).not.toBeInTheDocument();
  });

  it('keeps its text while it leaves', async () => {
    // An exit that never ends, so the closing bubble can be looked at.
    HTMLElement.prototype.getAnimations = () =>
      [{ finished: new Promise(() => {}), playState: 'running' }] as unknown as Animation[];
    const { rerender } = render(<Example label="Copy" open />);
    rerender(<Example label="Copied" open={false} />);
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(screen.getByRole('tooltip')).toHaveTextContent(/^Copy$/);

    rerender(<Example label="Copied" open />);
    expect(screen.getByRole('tooltip')).toHaveTextContent(/^Copied$/);
  });

  it('closes on Escape before anything around it hears the key', async () => {
    const onKeyDown = vi.fn();
    render(
      <div onKeyDown={onKeyDown}>
        <input aria-label="Name" />
        <Example />
      </div>,
    );
    await userEvent.click(screen.getByRole('textbox'));
    await userEvent.hover(trigger());
    await screen.findByRole('tooltip');

    await userEvent.keyboard('{Escape}');
    await gone();
    expect(onKeyDown).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it('leaves Escape alone when the parent holds it open', async () => {
    const onKeyDown = vi.fn();
    render(
      <div onKeyDown={onKeyDown}>
        <input aria-label="Name" />
        <Example open />
      </div>,
    );
    await userEvent.click(screen.getByRole('textbox'));
    await userEvent.hover(trigger());
    await userEvent.keyboard('{Escape}');
    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it('works on the trigger of a dialog', async () => {
    render(
      <Modal>
        <Tooltip label="Opens the settings">
          <ModalTrigger render={<button type="button">Copy</button>} />
        </Tooltip>
        <ModalContent title="Settings">Body</ModalContent>
      </Modal>,
    );
    await userEvent.tab();
    await screen.findByRole('tooltip');
    expect(trigger()).toHaveAccessibleDescription('Opens the settings');

    await userEvent.keyboard('{Enter}');
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await gone();
  });

  it('goes away with its trigger', async () => {
    const { rerender } = render(<Example />);
    await userEvent.tab();
    await screen.findByRole('tooltip');
    rerender(<p>Deleted</p>);
    await gone();
  });

  it('works in Strict Mode', async () => {
    render(
      <StrictMode>
        <Example />
      </StrictMode>,
    );
    await userEvent.tab();
    await screen.findByRole('tooltip');
    await userEvent.keyboard('{Escape}');
    await gone();
  });
});
