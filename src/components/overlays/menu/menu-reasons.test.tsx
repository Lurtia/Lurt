import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations } from '../../../test/a11y';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSubmenu,
  MenuSubmenuTrigger,
  MenuTrigger,
} from './menu';

const reason = 'Needs a connection';

function Example({ children }: { children: ReactNode }) {
  return (
    <Menu>
      <MenuTrigger>Options</MenuTrigger>
      <MenuContent>{children}</MenuContent>
    </Menu>
  );
}

const open = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Options' }));
  await screen.findByRole('menu');
};

describe('an unavailable menu item', () => {
  it('is reached with the arrows, says why and does nothing', async () => {
    const onClick = vi.fn();
    render(
      <Example>
        <MenuItem>New file</MenuItem>
        <MenuItem shortcut="⌘D" unavailable={reason} onClick={onClick}>
          Delete
        </MenuItem>
      </Example>,
    );
    await open();
    const item = screen.getByRole('menuitem', { name: /^Delete\s?⌘D$/ });
    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(item).toHaveAccessibleDescription(reason);
    expect(item).toHaveTextContent(reason);

    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await waitFor(() => expect(item).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await userEvent.click(item);
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('keeps focus as the reason comes and goes', async () => {
    const items = (unavailable?: string) => (
      <Example>
        <MenuItem unavailable={unavailable}>Invite</MenuItem>
      </Example>
    );
    const { rerender } = render(items());
    await open();
    const item = screen.getByRole('menuitem', { name: 'Invite' });
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(item).toHaveFocus());
    rerender(items(reason));
    expect(screen.getByRole('menuitem', { name: 'Invite' })).toBe(item);
    expect(item).toHaveFocus();
    expect(item).toHaveAccessibleDescription(reason);
    rerender(items());
    expect(item).not.toHaveAttribute('aria-disabled');
    expect(item).not.toHaveAccessibleDescription();
    await waitFor(() => expect(item).not.toHaveTextContent(reason));
  });

  it('holds back checkboxes, radios and submenus', async () => {
    const onChecked = vi.fn();
    const onValue = vi.fn();
    render(
      <Example>
        <MenuCheckboxItem unavailable={reason} onCheckedChange={onChecked}>
          Archive
        </MenuCheckboxItem>
        <MenuRadioGroup onValueChange={onValue}>
          <MenuRadioItem value="a" unavailable={reason}>
            By name
          </MenuRadioItem>
        </MenuRadioGroup>
        <MenuSubmenu>
          <MenuSubmenuTrigger unavailable={reason}>Share</MenuSubmenuTrigger>
          <MenuContent>
            <MenuItem>Copy link</MenuItem>
          </MenuContent>
        </MenuSubmenu>
      </Example>,
    );
    await open();
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Archive' }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'By name' }));
    const share = screen.getByRole('menuitem', { name: 'Share' });
    expect(share).toHaveAccessibleDescription(reason);
    await userEvent.click(share);
    share.focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(onChecked).not.toHaveBeenCalled();
    expect(onValue).not.toHaveBeenCalled();
    expect(screen.queryByRole('menuitem', { name: 'Copy link' })).not.toBeInTheDocument();
  });

  it('follows no link, and leaves the router out of it', async () => {
    const onClick = vi.fn();
    const RouterLink = (props: object) => <a {...props} href="/router" data-router="" />;
    const link = (unavailable?: string) => (
      <Example>
        <MenuLinkItem
          href="/settings"
          render={<RouterLink />}
          unavailable={unavailable}
          onClick={onClick}
        >
          Settings
        </MenuLinkItem>
      </Example>
    );
    render(link(reason));
    await open();
    const item = screen.getByRole('menuitem', { name: 'Settings' });
    expect(item).not.toHaveAttribute('href');
    expect(item).not.toHaveAttribute('data-router');
    expect(item).toHaveAccessibleDescription(reason);
    await userEvent.click(item);
    item.focus();
    await userEvent.keyboard('{Enter}');
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });
});

describe('MenuGroup', () => {
  it('is named by its heading, which the arrows pass over', async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Example>
        <MenuGroup label="File" ref={ref} className="extra" data-testid="group">
          <MenuItem>New</MenuItem>
        </MenuGroup>
        <MenuGroup label="Team">
          <MenuItem>Invite</MenuItem>
        </MenuGroup>
        <MenuGroup aria-label="Other">
          <MenuItem>Help</MenuItem>
        </MenuGroup>
      </Example>,
    );
    await open();
    expect(screen.getByRole('group', { name: 'File' })).toBe(ref.current);
    expect(ref.current).toHaveClass('extra');
    expect(screen.getByTestId('group')).toBe(ref.current);
    expect(screen.getByRole('group', { name: 'Team' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Other' })).toBeInTheDocument();
    for (const name of ['New', 'Invite', 'Help']) {
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(screen.getByRole('menuitem', { name })).toHaveFocus());
    }
    await expectNoA11yViolations();
  });
});
