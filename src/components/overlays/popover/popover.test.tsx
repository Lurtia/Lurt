import type { Popover as BasePopover } from '@base-ui/react/popover';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  type PopoverContentProps,
} from './popover';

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
    await userEvent.click(trigger());

    const dialog = screen.getByRole('dialog', { name: 'Popover title' });
    expect(dialog).toHaveAccessibleDescription('Short help.');
    expect(dialog).toHaveClass('motion-pop', 'shadow-soft-5');
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes on Escape and returns focus', async () => {
    render(<Example />);
    await userEvent.click(trigger());
    await userEvent.keyboard('{Escape}');
    await gone();
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('closes with a PopoverClose inside and reports it', async () => {
    const onOpenChange = vi.fn();
    render(<Example onOpenChange={onOpenChange} />);
    await userEvent.click(trigger());
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await gone();
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
  });

  it('can be controlled', () => {
    const { rerender } = render(<Example open={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    rerender(<Example open />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it.each(['top', 'bottom', 'left', 'right'] as const)('opens on the %s side', (placement) => {
    render(<Example open content={{ placement }} />);
    expect(screen.getByRole('dialog')).toHaveAttribute('data-side', placement);
  });

  it('is compact with an arrow', () => {
    render(<Example open />);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('w-55', 'rounded-xl', 'p-4');
    expect(dialog.querySelector('svg')).toBeInTheDocument();
  });

  it('is a roomier panel without one', () => {
    render(<Example open content={{ arrow: false }} />);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('w-70', 'rounded-[28px]', 'p-5');
    expect(dialog.querySelector('svg')).not.toBeInTheDocument();
  });
});
