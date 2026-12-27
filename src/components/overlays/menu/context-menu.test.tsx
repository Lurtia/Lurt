import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ContextMenu, ContextMenuTrigger } from './context-menu';
import { MenuContent, MenuItem } from './menu';

function Example({ onClick }: { onClick?: () => void }) {
  return (
    <ContextMenu>
      <ContextMenuTrigger>Roadmap.pdf</ContextMenuTrigger>
      <MenuContent>
        <MenuItem onClick={onClick}>Open</MenuItem>
      </MenuContent>
    </ContextMenu>
  );
}

const rightClick = () => fireEvent.contextMenu(screen.getByText('Roadmap.pdf'));
const gone = () => waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

describe('ContextMenu', () => {
  it('opens on a right click only', async () => {
    render(<Example />);
    await userEvent.click(screen.getByText('Roadmap.pdf'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    rightClick();
    expect(await screen.findByRole('menu')).toHaveClass('motion-pop', 'w-62');
  });

  it('runs an item and closes', async () => {
    const onClick = vi.fn();
    render(<Example onClick={onClick} />);
    rightClick();
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Open' }));
    expect(onClick).toHaveBeenCalledOnce();
    await gone();
  });

  it('closes on Escape', async () => {
    render(<Example />);
    rightClick();
    await screen.findByRole('menu');
    await userEvent.keyboard('{Escape}');
    await gone();
  });
});
