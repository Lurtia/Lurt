import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { File } from 'lucide-react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuHeader,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
  MenuSubmenuTrigger,
  MenuTrigger,
} from './menu';

function Example({ children }: { children: ReactNode }) {
  return (
    <Menu>
      <MenuTrigger>Options</MenuTrigger>
      <MenuContent>{children}</MenuContent>
    </Menu>
  );
}

const trigger = () => screen.getByRole('button', { name: 'Options' });
const open = async () => {
  await userEvent.click(trigger());
  await screen.findByRole('menu');
};
const gone = () => waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

describe('Menu', () => {
  it('opens from its trigger, runs an item and closes', async () => {
    const onClick = vi.fn();
    render(
      <Example>
        <MenuItem icon={<File />} shortcut="⌘N" onClick={onClick}>
          New file
        </MenuItem>
      </Example>,
    );
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await open();
    expect(screen.getByRole('menu', { name: 'Options' })).toHaveClass('motion-pop', 'w-62');

    const item = screen.getByRole('menuitem', { name: /New file/ });
    expect(item).toHaveClass('h-10', 'motion-state', 'text-body-md', 'text-text');
    expect(item).toHaveTextContent('⌘N');
    await userEvent.click(item);
    expect(onClick).toHaveBeenCalledOnce();
    await gone();
  });

  it('moves with the arrow keys and closes on Escape, returning focus', async () => {
    render(
      <Example>
        <MenuItem>One</MenuItem>
        <MenuSeparator />
        <MenuItem>Two</MenuItem>
      </Example>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus();
    expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveAttribute('data-highlighted');
    expect(screen.getByRole('separator')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await gone();
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('marks danger and ignores clicks on a disabled item', async () => {
    const onClick = vi.fn();
    render(
      <Example>
        <MenuItem variant="danger">Delete</MenuItem>
        <MenuItem disabled onClick={onClick}>
          Download
        </MenuItem>
      </Example>,
    );
    await open();
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveClass('text-danger');
    const disabled = screen.getByRole('menuitem', { name: 'Download' });
    expect(disabled).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(disabled);
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('toggles a checkbox item and keeps the menu open', async () => {
    const onCheckedChange = vi.fn();
    render(
      <Example>
        <MenuCheckboxItem onCheckedChange={onCheckedChange}>Favourite</MenuCheckboxItem>
      </Example>,
    );
    await open();
    const item = screen.getByRole('menuitemcheckbox', { name: 'Favourite' });
    expect(item).toHaveAttribute('aria-checked', 'false');
    expect(item.querySelector('.lucide-check')).not.toBeInTheDocument();

    await userEvent.click(item);
    expect(item).toHaveAttribute('aria-checked', 'true');
    expect(item.querySelector('.lucide-check')).toBeInTheDocument();
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());

    await userEvent.click(item);
    await waitFor(() => expect(item.querySelector('.lucide-check')).not.toBeInTheDocument());
  });

  it('picks one radio item, controlled', async () => {
    const onValueChange = vi.fn();
    render(
      <Example>
        <MenuRadioGroup value="a" onValueChange={onValueChange}>
          <MenuRadioItem value="a">A</MenuRadioItem>
          <MenuRadioItem value="b">B</MenuRadioItem>
        </MenuRadioGroup>
      </Example>,
    );
    await open();
    expect(screen.getByRole('menuitemradio', { name: 'A' })).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'B' }));
    expect(onValueChange).toHaveBeenCalledWith('b', expect.anything());
    expect(screen.getByRole('menuitemradio', { name: 'B' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  it('opens and leaves a submenu with the keyboard', async () => {
    render(
      <Example>
        <MenuSubmenu>
          <MenuSubmenuTrigger>Share</MenuSubmenuTrigger>
          <MenuContent>
            <MenuItem>Copy link</MenuItem>
          </MenuContent>
        </MenuSubmenu>
      </Example>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    const share = screen.getByRole('menuitem', { name: 'Share' });
    await waitFor(() => expect(share).toHaveFocus());
    expect(share.querySelector('.lucide-chevron-right')).toBeInTheDocument();

    await userEvent.keyboard('{ArrowRight}');
    const copy = await screen.findByRole('menuitem', { name: 'Copy link' });
    await waitFor(() => expect(copy).toHaveFocus());
    expect(share).toHaveAttribute('data-popup-open');
    expect(screen.getAllByRole('menu')[1]).toHaveClass('w-58');

    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(copy).not.toBeInTheDocument());
    expect(share).toHaveFocus();
  });

  it('renders a link item and a header', async () => {
    render(
      <Example>
        <MenuHeader avatar={<span>AK</span>} title="Anna" description="anna@lurt.dev" />
        <MenuLinkItem href="/profile">Profile</MenuLinkItem>
      </Example>,
    );
    await open();
    expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveAttribute('href', '/profile');
    expect(screen.getByRole('menu')).toHaveTextContent('anna@lurt.dev');
  });
});
