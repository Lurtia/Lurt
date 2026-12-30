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
  type SidebarMode,
  type SidebarProps,
} from './sidebar';
import { SidebarAction } from './sidebar-action';
import { SidebarContent, SidebarLayout } from './sidebar-layout';
import * as stories from './sidebar.stories';

// Of the definition of done (docs/quality.md), these do not apply: there is no
// popup, so no Escape, focus trap or return to a trigger; nothing is a form
// control, loads or has an error; a navigation list is not a composite widget,
// so Tab moves through it and arrows only open and close branches; the design
// has no swipe;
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

const Tree = ({
  open,
  defaultOpen,
  onOpenChange,
  extra,
  ...props
}: SidebarProps & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  extra?: boolean;
}) => (
  <Sidebar aria-label="Workspace" {...props}>
    <SidebarHeader mark="L" action={<SidebarTrigger />} />
    <SidebarNav>
      <SidebarGroup label="Teams">
        <SidebarItem
          icon={<House />}
          href="#web"
          open={open}
          defaultOpen={defaultOpen}
          onOpenChange={onOpenChange}
          items={
            <>
              <SidebarItem href="#sync">Sync</SidebarItem>
              {extra ? <SidebarItem href="#api">API</SidebarItem> : null}
              <SidebarItem items={<SidebarItem href="#c12">Cycle 12</SidebarItem>}>
                Cycles
              </SidebarItem>
            </>
          }
        >
          Web
        </SidebarItem>
        <SidebarItem icon={<Mail />} items={<SidebarItem value="brand">Brand</SidebarItem>}>
          Design
        </SidebarItem>
      </SidebarGroup>
    </SidebarNav>
  </Sidebar>
);

const link = (name: string) => screen.queryByRole('link', { name });
const button = (name: string) => screen.getByRole('button', { name });

describe('Sidebar with nested items', () => {
  it('opens a link with nested items from a button of its own', async () => {
    const onValueChange = vi.fn();
    render(<Tree onValueChange={onValueChange} />);
    expect(link('Sync')).not.toBeInTheDocument();
    expect(button('Toggle Web')).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(button('Toggle Web'));
    expect(button('Toggle Web')).toHaveAttribute('aria-expanded', 'true');
    expect(link('Sync')).toBeVisible();
    expect(screen.getByRole('list', { name: 'Web' })).toContainElement(link('Sync'));
    // The button beside the link does not select it.
    expect(onValueChange).not.toHaveBeenCalled();

    await userEvent.click(link('Web')!);
    expect(onValueChange).toHaveBeenCalledWith('#web');
    expect(button('Toggle Web')).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens an item without a link by itself, and selects nothing', async () => {
    const onValueChange = vi.fn();
    render(<Tree onValueChange={onValueChange} />);
    await userEvent.click(button('Design'));
    expect(button('Design')).toHaveAttribute('aria-expanded', 'true');
    expect(button('Brand')).toBeVisible();
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(button('Design'));
    expect(button('Design')).toHaveAttribute('aria-expanded', 'false');
  });

  it('works from the keyboard, with arrows to open, close and go up', async () => {
    render(<Tree />);
    link('Web')!.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(link('Sync')).toBeVisible();
    await userEvent.tab();
    expect(button('Toggle Web')).toHaveFocus();
    await userEvent.tab();
    expect(link('Sync')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(link('Web')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(button('Toggle Web')).toHaveAttribute('aria-expanded', 'false');
    button('Design').focus();
    await userEvent.keyboard('{Enter}{ArrowLeft}');
    expect(button('Design')).toHaveAttribute('aria-expanded', 'false');
    await userEvent.keyboard(' ');
    expect(button('Design')).toHaveAttribute('aria-expanded', 'true');
  });

  it('mirrors the arrows right to left', async () => {
    render(
      <div style={{ direction: 'rtl' }}>
        <Tree />
      </div>,
    );
    link('Web')!.style.direction = 'rtl';
    link('Web')!.focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(button('Toggle Web')).toHaveAttribute('aria-expanded', 'true');
  });

  it('nests at any depth', async () => {
    render(<Tree defaultOpen />);
    await userEvent.click(button('Cycles'));
    expect(link('Cycle 12')).toBeVisible();
    expect(screen.getByRole('list', { name: 'Cycles' })).toContainElement(link('Cycle 12'));
  });

  it('marks the branch that hides the current page', async () => {
    render(<Tree defaultValue="#c12" />);
    // Two levels down, both closed.
    expect(link('Web')).toHaveAttribute('aria-current', 'true');
    await userEvent.click(button('Toggle Web'));
    expect(link('Web')).not.toHaveAttribute('aria-current');
    expect(button('Cycles')).toHaveAttribute('aria-current', 'true');
    await userEvent.click(button('Cycles'));
    expect(button('Cycles')).not.toHaveAttribute('aria-current');
    expect(link('Cycle 12')).toHaveAttribute('aria-current', 'page');
  });

  it('keeps aria-current="page" on a current item with nested items', () => {
    render(<Tree defaultValue="#web" />);
    expect(link('Web')).toHaveAttribute('aria-current', 'page');
  });

  it('follows a controlled open, which the parent may refuse to change', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Tree open={false} onOpenChange={onOpenChange} />);
    await userEvent.click(button('Toggle Web'));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(button('Toggle Web')).toHaveAttribute('aria-expanded', 'false');
    rerender(<Tree open onOpenChange={onOpenChange} />);
    expect(link('Sync')).toBeVisible();
    rerender(<Tree open={false} onOpenChange={onOpenChange} />);
    await waitFor(() => expect(link('Sync')).not.toBeInTheDocument());
  });

  it('gives focus to the row when its items close around it', async () => {
    const { rerender } = render(<Tree open />);
    link('Sync')!.focus();
    rerender(<Tree open={false} />);
    expect(link('Web')).toHaveFocus();
  });

  it('passes focus on from a nested item that is removed', async () => {
    const { rerender } = render(<Tree open extra />);
    link('API')!.focus();
    rerender(<Tree open />);
    await waitFor(() => expect(link('API')).not.toBeInTheDocument());
    expect(button('Cycles')).toHaveFocus();
  });

  it('shows no nested items in the rail, and opens the sidebar for them', async () => {
    const onCollapsedChange = vi.fn();
    render(<Tree defaultOpen defaultCollapsed onCollapsedChange={onCollapsedChange} />);
    expect(link('Sync')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Toggle Web' })).not.toBeInTheDocument();
    await userEvent.click(button('Design'));
    expect(onCollapsedChange).toHaveBeenCalledWith(false);
    expect(button('Brand')).toBeVisible();
    // What was open stays open.
    expect(link('Sync')).toBeVisible();
  });

  it('names the nested list after an item with an id of its own', () => {
    render(
      <Sidebar aria-label="Workspace">
        <SidebarNav>
          <SidebarGroup>
            <SidebarItem id="web" defaultOpen items={<SidebarItem>Sync</SidebarItem>}>
              Web
            </SidebarItem>
          </SidebarGroup>
        </SidebarNav>
      </Sidebar>,
    );
    expect(button('Web')).toHaveAttribute('id', 'web');
    expect(screen.getByRole('list', { name: 'Web' })).toBeInTheDocument();
  });

  it('does not open a disabled item', async () => {
    render(
      <Sidebar aria-label="Workspace">
        <SidebarNav>
          <SidebarGroup>
            <SidebarItem icon={<Mail />} disabled items={<SidebarItem>Brand</SidebarItem>}>
              Design
            </SidebarItem>
            <SidebarItem
              icon={<Mail />}
              disabled
              href="#web"
              items={<SidebarItem>Sync</SidebarItem>}
            >
              Web
            </SidebarItem>
          </SidebarGroup>
        </SidebarNav>
      </Sidebar>,
    );
    expect(button('Design')).toBeDisabled();
    expect(button('Design')).toHaveAttribute('aria-expanded', 'false');
    expect(button('Toggle Web')).toBeDisabled();
    await userEvent.click(button('Design'));
    expect(screen.queryByRole('button', { name: 'Brand' })).not.toBeInTheDocument();
  });

  it('is accessible when open', async () => {
    render(<Tree defaultOpen defaultValue="#c12" />);
    await userEvent.click(button('Cycles'));
    await expectNoA11yViolations();
  });
});

const WithActions = ({
  adding = true,
  onAdd,
  ...props
}: SidebarProps & { adding?: boolean; onAdd?: () => void }) => (
  <Sidebar aria-label="Workspace" {...props}>
    <SidebarHeader mark="L" action={<SidebarTrigger />} />
    <SidebarNav>
      <SidebarGroup
        label="Teams"
        action={adding ? <SidebarAction aria-label="Create team">+</SidebarAction> : null}
      >
        <SidebarItem
          icon={<House />}
          href="#web"
          action={
            adding ? (
              <SidebarAction aria-label="Add project" onClick={onAdd}>
                +
              </SidebarAction>
            ) : null
          }
        >
          Web
        </SidebarItem>
        <SidebarItem icon={<Mail />}>Inbox</SidebarItem>
      </SidebarGroup>
    </SidebarNav>
  </Sidebar>
);

describe('Sidebar actions and density', () => {
  it('keeps an action beside its link, and it selects nothing', async () => {
    const onAdd = vi.fn();
    const onValueChange = vi.fn();
    render(<WithActions onAdd={onAdd} onValueChange={onValueChange} />);
    expect(link('Web')).not.toContainElement(button('Add project'));
    await userEvent.click(button('Add project'));
    expect(onAdd).toHaveBeenCalledOnce();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('reaches the actions by Tab, after their row', async () => {
    render(<WithActions />);
    button('Create team').focus();
    await userEvent.tab();
    expect(link('Web')).toHaveFocus();
    await userEvent.tab();
    expect(button('Add project')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.tab();
    expect(button('Inbox')).toHaveFocus();
  });

  it('gives focus to the row when its action goes away', async () => {
    const { rerender } = render(<WithActions />);
    button('Add project').focus();
    rerender(<WithActions adding={false} />);
    expect(link('Web')).toHaveFocus();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Add project' })).not.toBeInTheDocument(),
    );
  });

  it('hides the actions in the rail and passes their focus on', async () => {
    const { rerender } = render(<WithActions collapsed={false} />);
    button('Add project').focus();
    rerender(<WithActions collapsed />);
    expect(link('Web')).toHaveFocus();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Add project' })).not.toBeInTheDocument(),
    );
    rerender(<WithActions collapsed={false} />);
    expect(button('Add project')).toBeInTheDocument();
  });

  it('passes focus from a header action to the first item in the rail', () => {
    const { rerender } = render(<WithActions collapsed={false} />);
    button('Create team').focus();
    rerender(<WithActions collapsed />);
    expect(link('Web')).toHaveFocus();
  });

  it('says which density it has', () => {
    const { rerender } = render(<WithActions />);
    expect(sidebar()).toHaveAttribute('data-density', 'default');
    rerender(<WithActions density="compact" />);
    expect(sidebar()).toHaveAttribute('data-density', 'compact');
    expect(link('Web')).toHaveClass('text-label-sm');
    expect(link('Web')).not.toHaveClass('text-label-md');
  });

  it('is accessible with actions', async () => {
    render(<WithActions density="compact" />);
    await expectNoA11yViolations();
  });
});

describe('Sidebar modes and the docked variant', () => {
  const sidebar = () => screen.getByRole('complementary', { name: 'Workspace', hidden: true });
  const trigger = () => screen.getByRole('button', { name: 'Toggle sidebar' });
  const link = (name: string) => screen.getByRole('link', { name });
  const initialsOf = (name: string) =>
    screen
      .getByRole('button', { name })
      .querySelector('[data-sidebar-initials]')
      ?.getAttribute('data-sidebar-initials');

  const Docked = (props: SidebarProps) => (
    <SidebarLayout>
      <Sidebar aria-label="Workspace" variant="docked" {...props}>
        <SidebarHeader mark="L" title="Lurt" action={<SidebarTrigger />} />
        <SidebarNav>
          <SidebarGroup label="Mobile" mark="Mob">
            <SidebarItem icon="iOS">Apple</SidebarItem>
            <SidebarItem>Android</SidebarItem>
            <SidebarItem>Public API</SidebarItem>
          </SidebarGroup>
          <SidebarGroup label="Platform">
            <SidebarItem
              icon={<House />}
              href="#web"
              defaultOpen
              items={<SidebarItem href="#web/app">App shell</SidebarItem>}
            >
              Web
            </SidebarItem>
            <SidebarItem items={<SidebarItem href="#brand">Brand</SidebarItem>}>Design</SidebarItem>
          </SidebarGroup>
        </SidebarNav>
      </Sidebar>
      <SidebarContent>Board</SidebarContent>
    </SidebarLayout>
  );

  it('starts in its mode and changes it from the trigger', async () => {
    const onModeChange = vi.fn();
    const onCollapsedChange = vi.fn();
    render(
      <Docked
        defaultMode="rail"
        onModeChange={onModeChange}
        onCollapsedChange={onCollapsedChange}
      />,
    );
    expect(sidebar()).toHaveAttribute('data-mode', 'rail');
    expect(sidebar()).toHaveAttribute('data-collapsed');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger());
    expect(sidebar()).toHaveAttribute('data-mode', 'expanded');
    expect(onModeChange).toHaveBeenLastCalledWith('expanded');
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
    await userEvent.click(trigger());
    expect(onModeChange).toHaveBeenLastCalledWith('rail');
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
  });

  it('takes mode over collapsed, and collapsed where there is no mode', () => {
    const { rerender } = render(<Docked collapsed />);
    expect(sidebar()).toHaveAttribute('data-mode', 'rail');
    rerender(<Docked collapsed mode="expanded" />);
    expect(sidebar()).toHaveAttribute('data-mode', 'expanded');
    expect(sidebar()).not.toHaveAttribute('data-collapsed');
  });

  it('is out of reach while hidden, and keeps the layout it had', () => {
    const { rerender } = render(<Docked mode="rail" />);
    rerender(<Docked mode="hidden" />);
    expect(sidebar()).toHaveAttribute('data-mode', 'hidden');
    expect(sidebar()).toHaveAttribute('data-collapsed');
    expect(sidebar()).toHaveProperty('inert', true);
    rerender(<Docked mode="expanded" />);
    expect(sidebar()).toHaveProperty('inert', false);
    rerender(<Docked mode="hidden" />);
    expect(sidebar()).not.toHaveAttribute('data-collapsed');
  });

  it('gives focus to the content when it hides with focus inside', () => {
    const { rerender } = render(<Docked mode="expanded" />);
    link('App shell').focus();
    rerender(<Docked mode="hidden" />);
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('leaves focus alone when it hides without it', () => {
    const { rerender } = render(
      <>
        <button type="button">Outside</button>
        <Docked mode="expanded" />
      </>,
    );
    screen.getByRole('button', { name: 'Outside' }).focus();
    rerender(
      <>
        <button type="button">Outside</button>
        <Docked mode="hidden" />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
  });

  it('gives its mode to useSidebar, which can set it', async () => {
    function Chooser() {
      const { mode, setMode } = useSidebar();
      const next: SidebarMode = mode === 'hidden' ? 'expanded' : 'hidden';
      return (
        <button type="button" onClick={() => setMode(next)}>
          {mode}
        </button>
      );
    }
    const onModeChange = vi.fn();
    render(
      <Sidebar aria-label="Workspace" onModeChange={onModeChange}>
        <Chooser />
      </Sidebar>,
    );
    await userEvent.click(screen.getByText('expanded'));
    expect(onModeChange).toHaveBeenLastCalledWith('hidden');
    expect(sidebar()).toHaveAttribute('data-mode', 'hidden');
  });

  it('keeps open branches open in its rail, and opens one there without leaving it', async () => {
    const onModeChange = vi.fn();
    render(<Docked defaultMode="rail" onModeChange={onModeChange} />);
    expect(link('App shell')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Brand' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Design' }));
    expect(link('Brand')).toBeInTheDocument();
    expect(sidebar()).toHaveAttribute('data-mode', 'rail');
    expect(onModeChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Toggle Web' })).not.toBeInTheDocument();
  });

  it('gives every item with no icon the initials of its label', () => {
    render(<Docked defaultMode="rail" />);
    expect(initialsOf('Android')).toBe('An');
    expect(initialsOf('Public API')).toBe('PA');
    expect(initialsOf('Design')).toBe('De');
    // A mark of its own, and no initials, which would be part of no name anyway.
    expect(screen.getByRole('button', { name: 'Apple' })).toHaveTextContent('iOSApple');
    expect(link('App shell').querySelector('[data-sidebar-initials]')).not.toBeNull();
  });

  it('marks the groups in its rail, with a line where there is no mark', () => {
    render(<Docked defaultMode="rail" />);
    const marks = sidebar().querySelectorAll('[data-sidebar-group-mark]');
    expect(marks).toHaveLength(2);
    expect(marks[0]).toHaveTextContent('Mob');
    expect(marks[1]!.firstElementChild).not.toBeNull();
    expect(screen.getAllByRole('list', { name: 'Platform' })).toHaveLength(1);
  });

  it('is accessible in the rail', async () => {
    render(<Docked defaultMode="rail" />);
    await expectNoA11yViolations();
  });
});

describe('an item with no icon', () => {
  const standIn = (name: string) =>
    screen.getByRole('button', { name }).querySelector('[data-sidebar-stand-in]');
  const Items = (props: SidebarProps) => (
    <Sidebar aria-label="Workspace" {...props}>
      <SidebarNav>
        <SidebarGroup>
          <SidebarItem icon={<House />}>Home</SidebarItem>
          <SidebarItem>Drafts</SidebarItem>
          <SidebarItem icon={false}>Archive</SidebarItem>
        </SidebarGroup>
      </SidebarNav>
    </Sidebar>
  );

  it('gives the room of the icon to its label', () => {
    render(<Items />);
    expect(standIn('Drafts')).toHaveAttribute('data-collapsed');
    expect(standIn('Archive')).toHaveAttribute('data-collapsed');
    expect(standIn('Home')).toBeNull();
  });

  it('shows its initials in the rail', () => {
    render(<Items collapsed />);
    expect(standIn('Drafts')).not.toHaveAttribute('data-collapsed');
    expect(standIn('Drafts')!.querySelector('[data-sidebar-initials]')).toHaveAttribute(
      'data-sidebar-initials',
      'Dr',
    );
    expect(screen.getByRole('button', { name: 'Drafts' })).toHaveTextContent(/^Drafts$/);
  });
});

describe('group headings and dividers', () => {
  const Groups = ({ dividers, ...props }: SidebarProps & { dividers?: boolean }) => (
    <Sidebar aria-label="Workspace" {...props}>
      <SidebarNav dividers={dividers}>
        <SidebarGroup label="Pinned">
          <SidebarItem>Roadmap</SidebarItem>
        </SidebarGroup>
        <SidebarGroup label="Manage" labelVariant="title" labelClassName="text-accent">
          <SidebarItem>Team</SidebarItem>
        </SidebarGroup>
      </SidebarNav>
    </Sidebar>
  );
  const heading = (text: string) => screen.getByText(text);
  const sections = () => document.querySelectorAll('[data-sidebar-section]');

  it('is an overline by default, or a title, and takes classes of its own', () => {
    render(<Groups />);
    expect(heading('Pinned')).toHaveClass('text-overline-sm', 'uppercase', 'text-text-subtle');
    expect(heading('Manage')).toHaveClass('text-body-sm-semibold', 'text-accent');
    expect(heading('Manage')).not.toHaveClass('uppercase', 'text-text');
    // Either way it names its list.
    expect(screen.getByRole('list', { name: 'Manage' })).toBeInTheDocument();
  });

  it('draws lines only when asked', () => {
    const { rerender } = render(<Groups />);
    for (const section of sections()) expect(section).not.toHaveAttribute('data-divided');
    rerender(<Groups dividers />);
    expect(sections()).toHaveLength(2);
    for (const section of sections()) expect(section).toHaveAttribute('data-divided');
  });

  it('leaves the short lines of a docked rail out beside dividers', () => {
    const { rerender } = render(<Groups variant="docked" collapsed />);
    const marks = () => document.querySelectorAll('[data-sidebar-group-mark]');
    expect(marks()).toHaveLength(2);
    rerender(<Groups variant="docked" collapsed dividers />);
    expect(marks()).toHaveLength(0);
  });

  it('is accessible', async () => {
    render(<Groups dividers />);
    await expectNoA11yViolations();
  });
});
