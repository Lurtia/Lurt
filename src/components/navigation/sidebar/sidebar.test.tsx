import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { House, Mail } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import {
  Sidebar,
  SidebarAccount,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarNav,
  SidebarSearch,
  SidebarTrigger,
  type SidebarProps,
} from './sidebar';

const Example = ({ badge, ...props }: SidebarProps & { badge?: string }) => (
  <Sidebar aria-label="Workspace" defaultValue="Home" {...props}>
    <SidebarHeader mark="L" title="Lurt" action={<SidebarTrigger />} />
    <SidebarSearch />
    <SidebarNav>
      <SidebarGroup label="Workspace">
        <SidebarItem icon={<House />}>Home</SidebarItem>
        <SidebarItem icon={<Mail />} badge={badge}>
          Inbox
        </SidebarItem>
        <SidebarItem icon={<Mail />} href="#files">
          Files
        </SidebarItem>
        <SidebarItem icon={<Mail />} disabled>
          Team
        </SidebarItem>
      </SidebarGroup>
    </SidebarNav>
    <SidebarAccount avatar="AK" name="Anna" action={<button type="button">Sign out</button>} />
  </Sidebar>
);

const item = (name: string) =>
  within(screen.getByRole('navigation', { name: 'Main' })).getByRole(
    name === 'Files' ? 'link' : 'button',
    { name },
  );
const sidebar = () => screen.getByRole('complementary', { name: 'Workspace' });

describe('Sidebar', () => {
  it('names its groups and marks the active item', () => {
    render(<Example />);
    expect(screen.getByRole('list', { name: 'Workspace' })).toBeInTheDocument();
    expect(item('Home')).toHaveAttribute('aria-current', 'page');
    expect(item('Inbox')).not.toHaveAttribute('aria-current');
    expect(item('Files')).toHaveAttribute('href', '#files');
  });

  it('moves the active item on click', async () => {
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await userEvent.click(item('Inbox'));
    await userEvent.click(item('Files'));
    expect(onValueChange.mock.calls).toEqual([['Inbox'], ['#files']]);
    expect(item('Files')).toHaveAttribute('aria-current', 'page');
    expect(item('Home')).not.toHaveAttribute('aria-current');
  });

  it('follows a controlled value', async () => {
    render(<Example value="Home" />);
    await userEvent.click(item('Inbox'));
    expect(item('Home')).toHaveAttribute('aria-current', 'page');
  });

  it('does not activate a disabled item', async () => {
    const onClick = vi.fn();
    const onValueChange = vi.fn();
    render(
      <Sidebar onValueChange={onValueChange}>
        <SidebarNav>
          <SidebarGroup>
            <SidebarItem icon={<House />} href="#team" disabled onClick={onClick}>
              Team
            </SidebarItem>
          </SidebarGroup>
        </SidebarNav>
      </Sidebar>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Team' }));
    expect(onClick).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('collapses to the rail and back, keeping every name', async () => {
    const onCollapsedChange = vi.fn();
    render(<Example onCollapsedChange={onCollapsedChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    expect(sidebar()).toHaveAttribute('data-collapsed');
    expect(item('Inbox')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
    expect(sidebar()).not.toHaveAttribute('data-collapsed');
  });

  it('follows a controlled collapsed state', async () => {
    const onCollapsedChange = vi.fn();
    render(<Example collapsed={false} onCollapsedChange={onCollapsedChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
    expect(sidebar()).not.toHaveAttribute('data-collapsed');
  });

  it('gives each rail item its own hover pill, and none to a disabled one', () => {
    render(<Example defaultCollapsed />);
    expect(item('Inbox')).toHaveAttribute('data-rail-item');
    expect(item('Inbox')).toHaveClass('hover:shadow-float-label');
    expect(item('Inbox').querySelector('.motion-rail-label')).toHaveAttribute('data-collapsed');
    expect(item('Team')).not.toHaveAttribute('data-rail-item');
  });

  it('clips its text rather than truncating it, so no ellipsis shows while it resizes', () => {
    render(<Example />);
    expect(sidebar().querySelector('.truncate, .text-ellipsis')).not.toBeInTheDocument();
    expect(screen.getByText('Inbox')).toHaveClass('overflow-hidden');
  });

  it('shows a badge when there is one', () => {
    const { rerender } = render(<Example />);
    expect(screen.queryByText('3')).not.toBeInTheDocument();
    rerender(<Example badge="3" />);
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('needs a Sidebar around its parts', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<SidebarTrigger />)).toThrow('inside <Sidebar>');
    vi.restoreAllMocks();
  });
});
