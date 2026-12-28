import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import { ContextMenu, ContextMenuTrigger } from './context-menu';
import * as stories from './context-menu.stories';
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

  const area = () => screen.getByText('Roadmap.pdf');

  it.each(['{Shift>}{F10}{/Shift}', '{ContextMenu}'])(
    'opens from the keyboard with %s, on the first item, and gives focus back',
    async (keys) => {
      render(<Example />);
      await userEvent.tab();
      expect(area()).toHaveFocus();
      expect(area()).toHaveClass('focus-visible:shadow-focus-accent');
      await userEvent.keyboard(keys);
      await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Open' })).toHaveFocus());
      await userEvent.keyboard('{Escape}');
      await gone();
      await waitFor(() => expect(area()).toHaveFocus());
    },
  );

  it('opens from a focused child, and can be left out of the tab order', async () => {
    render(
      <ContextMenu>
        <ContextMenuTrigger tabIndex={-1}>
          <button>Roadmap.pdf</button>
        </ContextMenuTrigger>
        <MenuContent>
          <MenuItem>Open</MenuItem>
        </MenuContent>
      </ContextMenu>,
    );
    await userEvent.tab();
    expect(screen.getByRole('button')).toHaveFocus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    await screen.findByRole('menu');
  });

  it('leaves the keys to a caller that takes them', async () => {
    const onKeyDown = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <ContextMenu>
        <ContextMenuTrigger onKeyDown={onKeyDown}>Roadmap.pdf</ContextMenuTrigger>
        <MenuContent>
          <MenuItem>Open</MenuItem>
        </MenuContent>
      </ContextMenu>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    expect(onKeyDown).toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('forwards ref, props and handlers on the area and the popup', async () => {
    const ref = createRef<HTMLDivElement>();
    const onContextMenu = vi.fn();
    const onPopupContextMenu = vi.fn();
    render(
      <ContextMenu>
        <ContextMenuTrigger ref={ref} className="own" data-testid="area" onContextMenu={onContextMenu}>
          Roadmap.pdf
        </ContextMenuTrigger>
        <MenuContent onContextMenu={onPopupContextMenu}>
          <MenuItem>Open</MenuItem>
        </MenuContent>
      </ContextMenu>,
    );
    expect(ref.current).toBe(screen.getByTestId('area'));
    expect(ref.current).toHaveClass('own');
    rightClick();
    expect(onContextMenu).toHaveBeenCalledOnce();
    // No browser menu over the menu.
    expect(fireEvent.contextMenu(await screen.findByRole('menu'))).toBe(false);
    expect(onPopupContextMenu).toHaveBeenCalledOnce();
  });

  it('does not open while disabled', async () => {
    render(
      <ContextMenu disabled>
        <ContextMenuTrigger>Roadmap.pdf</ContextMenuTrigger>
        <MenuContent>
          <MenuItem>Open</MenuItem>
        </MenuContent>
      </ContextMenu>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    rightClick();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('reports to a controlled parent and stays put when refused', async () => {
    const onOpenChange = vi.fn();
    render(
      <ContextMenu open={false} onOpenChange={onOpenChange}>
        <ContextMenuTrigger>Roadmap.pdf</ContextMenuTrigger>
        <MenuContent>
          <MenuItem>Open</MenuItem>
        </MenuContent>
      </ContextMenu>,
    );
    rightClick();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('has accessible stories, and is accessible when open', async () => {
    await expectStoriesAccessible(stories);
    render(<Example />);
    rightClick();
    await screen.findByRole('menu');
    await expectNoA11yViolations();
  });
});
