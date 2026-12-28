import type { Popover as BasePopover } from '@base-ui/react/popover';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { Modal, ModalContent } from '../modal';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  type PopoverContentProps,
} from './popover';
import * as stories from './popover.stories';

function Example({
  content,
  ...props
}: BasePopover.Root.Props & { content?: Partial<PopoverContentProps> }) {
  return (
    <Popover {...props}>
      <PopoverTrigger>Open</PopoverTrigger>
      <PopoverContent title="Popover title" description="Short help." {...content}>
        <PopoverClose>Apply</PopoverClose>
      </PopoverContent>
    </Popover>
  );
}

const trigger = () => screen.getByRole('button', { name: 'Open' });
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

describe('Popover', () => {
  it('opens from its trigger and is named and described', async () => {
    render(<Example />);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
    await userEvent.click(trigger());

    const dialog = screen.getByRole('dialog', { name: 'Popover title' });
    expect(dialog).toHaveAccessibleDescription('Short help.');
    expect(dialog).toHaveClass('motion-pop', 'shadow-soft-5');
    expect(dialog).not.toHaveAttribute('aria-modal');
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger()).toHaveAttribute('aria-controls', dialog.id);
    await expectNoA11yViolations();
  });

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it.each(['{Enter}', ' '])('opens with %j and moves focus in', async (key) => {
    render(<Example />);
    trigger().focus();
    await userEvent.keyboard(key);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Apply' })).toHaveFocus());
  });

  it('closes on Escape and returns focus', async () => {
    render(<Example />);
    await userEvent.click(trigger());
    await userEvent.keyboard('{Escape}');
    await gone();
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('closes from its trigger too', async () => {
    render(<Example />);
    await userEvent.click(trigger());
    await userEvent.click(trigger());
    await gone();
  });

  it('closes with a PopoverClose inside and reports it', async () => {
    const onOpenChange = vi.fn();
    render(<Example onOpenChange={onOpenChange} />);
    await userEvent.click(trigger());
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await gone();
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('can start open', () => {
    render(<Example defaultOpen />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('can be controlled', async () => {
    const { rerender } = render(<Example open={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    rerender(<Example open />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    rerender(<Example open={false} />);
    await gone();
  });

  it('stays as it is when the parent refuses a change', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Example open onOpenChange={onOpenChange} />);
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    rerender(<Example open={false} onOpenChange={onOpenChange} />);
    await gone();
    await userEvent.click(trigger());
    expect(onOpenChange).toHaveBeenLastCalledWith(true, expect.anything());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not open from a disabled trigger', async () => {
    render(
      <Popover>
        <PopoverTrigger disabled>Open</PopoverTrigger>
        <PopoverContent title="Popover title" />
      </Popover>,
    );
    await userEvent.click(trigger());
    expect(trigger()).toBeDisabled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('survives being toggled quickly, in Strict Mode', async () => {
    render(
      <StrictMode>
        <Example />
      </StrictMode>,
    );
    await userEvent.dblClick(trigger());
    for (let index = 0; index < 5; index++) fireEvent.click(trigger());
    await waitFor(() => expect(screen.queryAllByRole('dialog')).toHaveLength(1));
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('can be unmounted while it is closing', async () => {
    const { unmount } = render(<Example />);
    await userEvent.click(trigger());
    fireEvent.click(trigger());
    unmount();
    expect(document.querySelector('[role=dialog]')).toBeNull();
  });

  it('keeps focus in the panel when the focused control is removed', async () => {
    function Removable() {
      const [there, setThere] = useState(true);
      return (
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent title="Popover title">
            {there ? <button onClick={() => setThere(false)}>Remove</button> : null}
          </PopoverContent>
        </Popover>
      );
    }
    render(<Removable />);
    await userEvent.click(trigger());
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveFocus());
  });

  it('keeps focus in the panel when the focused control is disabled', async () => {
    function Once() {
      const [sent, setSent] = useState(false);
      return (
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent title="Popover title">
            <button disabled={sent} onClick={() => setSent(true)}>
              Send
            </button>
          </PopoverContent>
        </Popover>
      );
    }
    render(<Once />);
    await userEvent.click(trigger());
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveFocus());
  });

  it('closes alone inside a dialog', async () => {
    render(
      <Modal defaultOpen>
        <ModalContent title="Settings">
          <Example />
        </ModalContent>
      </Modal>,
    );
    await userEvent.click(trigger());
    await screen.findByRole('dialog', { name: 'Popover title' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByText('Short help.')).not.toBeInTheDocument());
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
  });

  it('passes ref, attributes and handlers to the panel', () => {
    const ref = createRef<HTMLDivElement>();
    const onClick = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <Example
        defaultOpen
        content={{
          ref,
          id: 'mine',
          className: 'w-80',
          style: { color: 'red' },
          'aria-describedby': 'elsewhere',
          onClick,
          onKeyDown,
          ...{ 'data-test': 'panel' },
        }}
      />,
    );
    const dialog = screen.getByRole('dialog');
    expect(ref.current).toBe(dialog);
    expect(dialog).toHaveAttribute('id', 'mine');
    expect(dialog).toHaveAttribute('data-test', 'panel');
    expect(dialog).toHaveAttribute('aria-describedby', 'elsewhere');
    expect(dialog).toHaveClass('w-80', 'motion-pop');
    expect(dialog).not.toHaveClass('w-55');
    expect(dialog.style.color).toBe('red');
    fireEvent.click(dialog);
    fireEvent.keyDown(dialog, { key: 'a' });
    expect(onClick).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(trigger()).toHaveAttribute('aria-controls', 'mine');
  });

  it('keeps the handlers of its trigger and close button', async () => {
    const opened = vi.fn();
    const closed = vi.fn();
    render(
      <Popover>
        <PopoverTrigger onClick={opened}>Open</PopoverTrigger>
        <PopoverContent title="Popover title">
          <PopoverClose onClick={closed}>Apply</PopoverClose>
        </PopoverContent>
      </Popover>,
    );
    await userEvent.click(trigger());
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await gone();
    expect(opened).toHaveBeenCalledOnce();
    expect(closed).toHaveBeenCalledOnce();
  });

  it('asks for an anchor when it is not to sit by its trigger', async () => {
    const anchor = vi.fn(() => document.body);
    render(<Example content={{ anchor }} />);
    await userEvent.click(trigger());
    await waitFor(() => expect(anchor).toHaveBeenCalled());
  });

  it.each(['top', 'bottom', 'left', 'right'] as const)('opens on the %s side', (placement) => {
    render(<Example open content={{ placement }} />);
    expect(screen.getByRole('dialog')).toHaveAttribute('data-side', placement);
  });

  it('is compact with an arrow', () => {
    render(<Example open />);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('w-55', 'rounded-xl', 'p-4', 'gap-1');
    expect(dialog.querySelector('svg')).toBeInTheDocument();
  });

  it('is a roomier panel without one', () => {
    render(<Example open content={{ arrow: false }} />);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('w-70', 'rounded-[28px]', 'p-5', 'gap-3');
    expect(dialog.querySelector('svg')).not.toBeInTheDocument();
  });

  it('is never larger than the room on the screen', () => {
    render(<Example open />);
    expect(screen.getByRole('dialog')).toHaveClass(
      'max-h-(--available-height)',
      'max-w-(--available-width)',
      'wrap-anywhere',
    );
  });

  it('is named after its trigger without a title', async () => {
    render(<Example content={{ title: '', description: undefined }} />);
    await userEvent.click(trigger());
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAccessibleName('Open'));
    expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('keeps the name it is given without a title', async () => {
    render(<Example content={{ title: undefined, 'aria-label': 'Filters' }} />);
    await userEvent.click(trigger());
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAccessibleName('Filters'));
    expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-labelledby');
  });

  it('follows a title that comes and goes', async () => {
    const { rerender } = render(<Example open />);
    const dialog = screen.getByRole('dialog');
    rerender(<Example open content={{ title: undefined }} />);
    await waitFor(() => expect(dialog).toHaveAccessibleName('Open'));
    rerender(<Example open content={{ title: 'Back' }} />);
    await waitFor(() => expect(dialog).toHaveAccessibleName('Back'));
  });

  it('is named after the trigger that opened it last', async () => {
    render(
      <Popover>
        <PopoverTrigger>First</PopoverTrigger>
        <PopoverTrigger>Second</PopoverTrigger>
        <PopoverContent />
      </Popover>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'First' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAccessibleName('First'));
    await userEvent.click(screen.getByRole('button', { name: 'Second' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAccessibleName('Second'));
  });

  it('draws a zero, and nothing for an empty string', () => {
    render(<Example open content={{ title: 0, description: '' }} />);
    expect(screen.getByRole('heading')).toHaveTextContent('0');
    expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-describedby');
  });
});
