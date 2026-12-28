import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { House, Mail } from 'lucide-react';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectNoA11yViolations, expectStoriesAccessible } from '../../../test/a11y';
import {
  Sidebar,
  SidebarAccount,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarNav,
  SidebarSearch,
  SidebarTrigger,
  useSidebar,
  type SidebarProps,
} from './sidebar';
import * as stories from './sidebar.stories';

// Of the definition of done (docs/quality.md), these do not apply: there is no
// popup, so no Escape, focus trap or return to a trigger; nothing is a form
// control, loads or has an error; a navigation list is not a composite widget,
// so Tab moves through it and there are no arrow keys; the design has no swipe;
// and a badge that changes is not announced, as it is part of its item's name.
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
const trigger = () => screen.getByRole('button', { name: 'Toggle sidebar' });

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
    await userEvent.click(trigger());
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    expect(sidebar()).toHaveAttribute('data-collapsed');
    expect(item('Inbox')).toBeInTheDocument();

    await userEvent.click(trigger());
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
    expect(sidebar()).not.toHaveAttribute('data-collapsed');
  });

  it('follows a controlled collapsed state', async () => {
    const onCollapsedChange = vi.fn();
    render(<Example collapsed={false} onCollapsedChange={onCollapsedChange} />);
    await userEvent.click(trigger());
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

  it('has accessible stories', () => expectStoriesAccessible(stories));

  it('is accessible as a rail with a badge and a disabled current item', async () => {
    render(<Example defaultCollapsed defaultValue="Team" badge="3" />);
    await expectNoA11yViolations();
  });

  it('says whether the sidebar is expanded, and what the trigger controls', async () => {
    render(<Example id="side" />);
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger()).toHaveAttribute('aria-controls', 'side');
    expect(sidebar()).toHaveAttribute('id', 'side');
    await userEvent.click(trigger());
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('takes translated names', () => {
    render(
      <Sidebar aria-label="Obszar">
        <SidebarHeader mark="L" action={<SidebarTrigger aria-label="Zwiń panel" />} />
        <SidebarSearch>Szukaj</SidebarSearch>
        <SidebarNav aria-label="Główne">{null}</SidebarNav>
      </Sidebar>,
    );
    expect(screen.getByRole('button', { name: 'Zwiń panel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Szukaj' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Główne' })).toBeInTheDocument();
  });

  it('works from the keyboard, in reading order, skipping disabled items', async () => {
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    const order = [
      trigger(),
      screen.getByRole('button', { name: 'Search' }),
      item('Home'),
      item('Inbox'),
      item('Files'),
      screen.getByRole('button', { name: 'Sign out' }),
    ];
    for (const control of order) {
      await userEvent.tab();
      expect(control).toHaveFocus();
    }
    item('Inbox').focus();
    await userEvent.keyboard('{Enter}');
    item('Files').focus();
    await userEvent.keyboard('{Enter}');
    expect(onValueChange.mock.calls).toEqual([['Inbox'], ['#files']]);
    trigger().focus();
    await userEvent.keyboard(' ');
    expect(sidebar()).toHaveAttribute('data-collapsed');
  });

  it('asks for a change only when there is one', async () => {
    const onValueChange = vi.fn();
    const onCollapsedChange = vi.fn();
    const Same = () => {
      const { setCollapsed } = useSidebar();
      return <button onClick={() => setCollapsed(false)}>Expand</button>;
    };
    render(
      <Sidebar
        defaultValue="Home"
        onValueChange={onValueChange}
        onCollapsedChange={onCollapsedChange}
      >
        <Same />
        <SidebarNav>
          <SidebarGroup>
            <SidebarItem icon={<House />}>Home</SidebarItem>
          </SidebarGroup>
        </SidebarNav>
      </Sidebar>,
    );
    await userEvent.dblClick(screen.getByRole('button', { name: 'Home' }));
    await userEvent.click(screen.getByRole('button', { name: 'Expand' }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onCollapsedChange).not.toHaveBeenCalled();
  });

  it('forwards refs, attributes and handlers to the elements', async () => {
    const refs = {
      aside: createRef<HTMLElement>(),
      header: createRef<HTMLDivElement>(),
      trigger: createRef<HTMLButtonElement>(),
      search: createRef<HTMLButtonElement>(),
      nav: createRef<HTMLElement>(),
      group: createRef<HTMLDivElement>(),
      item: createRef<HTMLAnchorElement>(),
      account: createRef<HTMLDivElement>(),
    };
    const clicks = vi.fn();
    const extra = (name: string) => ({
      'data-testid': name,
      className: name,
      onClick: clicks,
    });
    render(
      <Sidebar ref={refs.aside} {...extra('aside')} style={{ order: 1 }}>
        <SidebarHeader
          ref={refs.header}
          {...extra('header')}
          mark="L"
          action={<SidebarTrigger ref={refs.trigger} {...extra('trigger')} />}
        />
        <SidebarSearch ref={refs.search} {...extra('search')} />
        <SidebarNav ref={refs.nav} {...extra('nav')}>
          <SidebarGroup ref={refs.group} {...extra('group')}>
            <SidebarItem ref={refs.item} {...extra('item')} icon={<House />} href="#a">
              Home
            </SidebarItem>
          </SidebarGroup>
        </SidebarNav>
        <SidebarAccount ref={refs.account} {...extra('account')} avatar="AK" name="Anna" />
      </Sidebar>,
    );
    for (const [name, ref] of Object.entries(refs)) {
      expect(ref.current, name).toBe(screen.getByTestId(name));
      expect(ref.current, name).toHaveClass(name);
    }
    expect(refs.aside.current).toHaveStyle({ order: '1' });

    // The component's own handlers still run.
    await userEvent.click(screen.getByTestId('item'));
    expect(screen.getByTestId('item')).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByTestId('trigger'));
    expect(screen.getByTestId('aside')).toHaveAttribute('data-collapsed');
    expect(clicks).toHaveBeenCalled();
  });

  it('leaves no type on a search that is a link', () => {
    render(
      <Sidebar>
        <SidebarSearch render={<a href="#search" />} />
      </Sidebar>,
    );
    expect(screen.getByRole('link', { name: 'Search' })).not.toHaveAttribute('type');
  });

  it('renders no empty lines for the parts that are left out', () => {
    render(
      <Sidebar aria-label="Workspace">
        <SidebarHeader mark="L" />
        <SidebarNav>
          <SidebarGroup label="">{[]}</SidebarGroup>
        </SidebarNav>
        <SidebarAccount avatar="AK" name="Anna" />
      </Sidebar>,
    );
    expect(sidebar().querySelector('.text-body-xs')).not.toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    expect(screen.getByRole('list')).not.toHaveAttribute('aria-labelledby');
  });

  it('keeps a pill under the active item once it is measured', () => {
    render(<Example />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toHaveAttribute('data-sidebar-pill');
    expect(nav.querySelector('.motion-indicator')).not.toHaveAttribute('data-hidden');
  });

  it('hides the pill when nothing is active', () => {
    render(<Example value="" />);
    expect(
      screen.getByRole('navigation', { name: 'Main' }).querySelector('.motion-indicator'),
    ).toHaveAttribute('data-hidden');
  });

  describe('items that come and go', () => {
    const List = ({ names }: { names: string[] }) => (
      <StrictMode>
        <Sidebar aria-label="Workspace">
          <SidebarNav>
            <SidebarGroup>
              {names.map((name) => (
                <SidebarItem key={name} icon={<House />}>
                  {name}
                </SidebarItem>
              ))}
            </SidebarGroup>
          </SidebarNav>
        </Sidebar>
      </StrictMode>
    );
    const names = () => screen.queryAllByRole('listitem').map((li) => li.textContent);

    it('adds and removes them', async () => {
      const { rerender } = render(<List names={['One', 'Two', 'Three']} />);
      rerender(<List names={['One', 'Three', 'Four']} />);
      await waitFor(() => expect(names()).toEqual(['One', 'Three', 'Four']));
      rerender(<List names={[]} />);
      await waitFor(() => expect(names()).toEqual([]));
      rerender(<List names={['One']} />);
      expect(names()).toEqual(['One']);
    });

    it('passes focus on from a removed item, never to the page', async () => {
      const { rerender } = render(<List names={['One', 'Two', 'Three']} />);
      const button = (name: string) => screen.getByRole('button', { name });
      button('Two').focus();
      rerender(<List names={['One', 'Three']} />);
      expect(button('Three')).toHaveFocus();
      rerender(<List names={['One']} />);
      expect(button('One')).toHaveFocus();
    });
  });

  describe('groups that come and go', () => {
    const Admin = ({ allowed }: { allowed: boolean }) =>
      allowed ? (
        <SidebarGroup label="Admin">
          <SidebarItem icon={<House />}>People</SidebarItem>
        </SidebarGroup>
      ) : null;
    const Groups = ({ extra, label = 'Manage' }: { extra: boolean; label?: string }) => (
      <StrictMode>
        <Sidebar aria-label="Workspace">
          <SidebarNav>
            <SidebarGroup label="Workspace">
              <SidebarItem icon={<House />}>Home</SidebarItem>
            </SidebarGroup>
            {extra ? (
              <SidebarGroup label="Library">
                <SidebarItem icon={<House />}>Files</SidebarItem>
              </SidebarGroup>
            ) : null}
            <SidebarGroup label={label}>
              <SidebarItem icon={<House />}>Team</SidebarItem>
            </SidebarGroup>
            <Admin allowed={extra} />
          </SidebarNav>
        </Sidebar>
      </StrictMode>
    );
    const items = () => screen.queryAllByRole('listitem').map((li) => li.textContent);
    const lists = () =>
      screen.queryAllByRole('list').map((list) => list.getAttribute('aria-labelledby') !== null);

    it('adds and removes them, also through a component of the caller', async () => {
      const { rerender } = render(<Groups extra={false} />);
      expect(items()).toEqual(['Home', 'Team']);
      rerender(<Groups extra />);
      expect(items()).toEqual(['Home', 'Files', 'Team', 'People']);
      rerender(<Groups extra={false} />);
      await waitFor(() => expect(items()).toEqual(['Home', 'Team']));
      expect(screen.queryByText('Library')).not.toBeInTheDocument();
    });

    it('passes focus on from a removed group', () => {
      const { rerender } = render(<Groups extra />);
      screen.getByRole('button', { name: 'Files' }).focus();
      rerender(<Groups extra={false} />);
      expect(screen.getByRole('button', { name: 'Team' })).toHaveFocus();
    });

    it('takes a label away and gives it back', async () => {
      const { rerender } = render(<Groups extra={false} />);
      rerender(<Groups extra={false} label="" />);
      await waitFor(() => expect(screen.queryByText('Manage')).not.toBeInTheDocument());
      expect(lists()).toEqual([true, false]);
      rerender(<Groups extra={false} />);
      expect(screen.getByRole('list', { name: 'Manage' })).toBeInTheDocument();
    });
  });

  it('passes focus on from the account action that is taken away', () => {
    const Account = ({ signedIn }: { signedIn: boolean }) => (
      <Sidebar>
        <SidebarSearch />
        <SidebarAccount
          avatar="AK"
          name="Anna"
          action={signedIn ? <button type="button">Sign out</button> : null}
        />
      </Sidebar>
    );
    const { rerender } = render(<Account signedIn />);
    screen.getByRole('button', { name: 'Sign out' }).focus();
    rerender(<Account signedIn={false} />);
    expect(screen.getByRole('button', { name: 'Search' })).toHaveFocus();
  });

  it('stays on this page when a link is opened in another tab', () => {
    const onValueChange = vi.fn();
    render(
      <Sidebar onValueChange={onValueChange}>
        <SidebarNav>
          <SidebarGroup>
            <SidebarItem icon={<House />} href="#a">
              Files
            </SidebarItem>
            <SidebarItem icon={<House />} href="#b" target="_blank">
              Help
            </SidebarItem>
          </SidebarGroup>
        </SidebarNav>
      </Sidebar>,
    );
    for (const modifier of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey']) {
      fireEvent.click(screen.getByRole('link', { name: 'Files' }), {
        [modifier]: true,
      });
    }
    fireEvent.click(screen.getByRole('link', { name: 'Help' }));
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('link', { name: 'Files' }));
    expect(onValueChange).toHaveBeenCalledWith('#a');
  });

  it('passes focus on from the account action that the rail hides', () => {
    const { rerender } = render(<Example collapsed={false} />);
    screen.getByRole('button', { name: 'Sign out' }).focus();
    rerender(<Example collapsed />);
    expect(item('Files')).toHaveFocus();
  });

  it('holds hundreds of items', () => {
    render(
      <Sidebar>
        <SidebarNav>
          <SidebarGroup>
            {Array.from({ length: 300 }, (_, index) => (
              <SidebarItem key={index} icon={<House />}>{`Item ${index}`}</SidebarItem>
            ))}
          </SidebarGroup>
        </SidebarNav>
      </Sidebar>,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(300);
  });

  it('needs a Sidebar around its parts', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<SidebarTrigger />)).toThrow('inside <Sidebar>');
    vi.restoreAllMocks();
  });
});
