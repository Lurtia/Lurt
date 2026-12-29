import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Mail } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations } from '../../../test/a11y';
import { Sidebar, SidebarItem, SidebarNav, type SidebarProps } from './sidebar';

const reason = 'Needs a connection';
const hint = () => document.querySelector('[data-unavailable-hint]');

const Nav = ({ children, ...props }: SidebarProps) => (
  <Sidebar aria-label="Workspace" {...props}>
    <SidebarNav>
      <ul>{children}</ul>
    </SidebarNav>
  </Sidebar>
);

describe('an unavailable SidebarItem', () => {
  it('stays in the Tab order, says why and is not selected', async () => {
    const onClick = vi.fn();
    const onValueChange = vi.fn();
    render(
      <Nav onValueChange={onValueChange}>
        <SidebarItem icon={<Mail />} unavailable={reason} onClick={onClick}>
          Inbox
        </SidebarItem>
      </Nav>,
    );
    const item = screen.getByRole('button', { name: 'Inbox' });
    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(item).not.toBeDisabled();
    expect(item).toHaveAccessibleDescription(reason);

    await userEvent.tab();
    expect(item).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(hint()).toHaveTextContent(reason));
    expect(onClick).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(item).not.toHaveAttribute('aria-current');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(hint()).not.toBeInTheDocument());
    await expectNoA11yViolations();
  });

  it('leads nowhere with a href, and keeps the element and its focus', async () => {
    function Offline() {
      const [offline, setOffline] = useState(false);
      return (
        <Nav>
          <SidebarItem href="#mail" unavailable={offline ? reason : undefined}>
            Mail
          </SidebarItem>
          <button type="button" onClick={() => setOffline(!offline)}>
            Toggle connection
          </button>
        </Nav>
      );
    }
    render(<Offline />);
    const link = screen.getByRole('link', { name: 'Mail' });
    link.focus();
    fireEvent.click(screen.getByRole('button', { name: 'Toggle connection' }));
    expect(screen.getByRole('link', { name: 'Mail' })).toBe(link);
    expect(link).toHaveFocus();
    expect(link).not.toHaveAttribute('href');
    expect(link).toHaveAttribute('tabindex', '0');
    expect(link).toHaveAccessibleDescription(reason);

    fireEvent.click(screen.getByRole('button', { name: 'Toggle connection' }));
    expect(link).toHaveAttribute('href', '#mail');
    expect(link).not.toHaveAttribute('aria-disabled');
    expect(link).toHaveAccessibleDescription('');
  });

  it('stops a router link from being followed, by any button', () => {
    render(
      <Nav>
        <SidebarItem render={<a href="#app" />} unavailable={reason}>
          Projects
        </SidebarItem>
      </Nav>,
    );
    const link = screen.getByRole('link', { name: 'Projects' });
    expect(fireEvent.click(link)).toBe(false);
    expect(fireEvent.click(link, { metaKey: true })).toBe(false);
    const middle = new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 });
    expect(fireEvent(link, middle)).toBe(false);
  });

  it('stays the current page, when it is that already', () => {
    render(
      <Nav defaultValue="Inbox">
        <SidebarItem unavailable={reason}>Inbox</SidebarItem>
      </Nav>,
    );
    expect(screen.getByRole('button', { name: 'Inbox' })).toHaveAttribute('aria-current', 'page');
  });

  it('does not open its nested items by itself, nor expand the rail for them', async () => {
    const onOpenChange = vi.fn();
    const onModeChange = vi.fn();
    render(
      <Nav defaultMode="rail" onModeChange={onModeChange}>
        <SidebarItem
          unavailable={reason}
          onOpenChange={onOpenChange}
          items={<SidebarItem>Issues</SidebarItem>}
        >
          Team
        </SidebarItem>
      </Nav>,
    );
    const team = screen.getByRole('button', { name: 'Team' });
    await userEvent.click(team);
    team.focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onModeChange).not.toHaveBeenCalled();
    expect(team).toHaveAttribute('aria-expanded', 'false');
  });

  it('still shows the nested items of a link with its own button', async () => {
    render(
      <Nav>
        <SidebarItem href="#team" unavailable={reason} items={<SidebarItem>Issues</SidebarItem>}>
          Team
        </SidebarItem>
      </Nav>,
    );
    const toggle = screen.getByRole('button', { name: 'Toggle Team' });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('is only disabled when it is both', () => {
    render(
      <Nav>
        <SidebarItem disabled unavailable={reason}>
          Billing
        </SidebarItem>
      </Nav>,
    );
    const item = screen.getByRole('button', { name: 'Billing' });
    expect(item).toBeDisabled();
    expect(item).toHaveAccessibleDescription('');
  });
});
