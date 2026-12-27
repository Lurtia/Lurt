import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Tooltip, type TooltipProps } from './tooltip';

function Example(props: Partial<TooltipProps>) {
  return (
    <Tooltip label="Copy the link" delay={0} {...props}>
      <button type="button">Copy</button>
    </Tooltip>
  );
}

describe('Tooltip', () => {
  it('opens on keyboard focus, describes the trigger, and closes on Escape', async () => {
    render(<Example />);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await userEvent.tab();
    const trigger = screen.getByRole('button', { name: 'Copy' });
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Copy the link');
    expect(trigger).toHaveAccessibleDescription('Copy the link');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
    expect(trigger).not.toHaveAttribute('aria-describedby');
  });

  it('opens on hover and closes when the pointer leaves', async () => {
    render(<Example />);
    await userEvent.hover(screen.getByRole('button'));
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();

    await userEvent.unhover(screen.getByRole('button'));
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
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

  it('can be controlled', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Example open={false} onOpenChange={onOpenChange} />);
    await userEvent.tab();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    rerender(<Example open onOpenChange={onOpenChange} />);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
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
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(onClick).toHaveBeenCalledOnce();
  });
});
