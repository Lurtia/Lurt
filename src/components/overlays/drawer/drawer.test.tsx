import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Drawer, DrawerClose, DrawerContent, DrawerTrigger, type DrawerProps } from './drawer';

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
});
