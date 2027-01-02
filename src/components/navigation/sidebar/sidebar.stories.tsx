import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Calendar,
  Ellipsis,
  FileText,
  Folder,
  House,
  LogOut,
  Mail,
  Plus,
  Settings,
  Users,
} from 'lucide-react';
import { useState } from 'react';

import { Avatar } from '../../data/avatar';
import { Badge } from '../../data/badge';
import { Button, IconButton } from '../../forms/button';
import { Segment, SegmentedControl } from '../segmented-control';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '../../overlays/menu';
import { FigmaMatrix } from '../story-matrix';
import {
  Sidebar,
  SidebarAccount,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarNav,
  SidebarSearch,
  SidebarTrigger,
  type SidebarMode,
  type SidebarProps,
} from './sidebar';
import { SidebarAction } from './sidebar-action';
import { SidebarContent, SidebarLayout } from './sidebar-layout';

const meta = {
  title: 'Navigation/Sidebar',
  component: Sidebar,
  args: { defaultValue: 'Home', defaultCollapsed: false, density: 'default' },
  argTypes: { density: { control: 'inline-radio', options: ['default', 'compact'] } },
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

const badge = <Badge>3</Badge>;
const avatar = <Avatar size="lg" initials="AK" />;

const App = (props: SidebarProps) => (
  <Sidebar aria-label="Workspace" {...props}>
    <SidebarHeader
      mark="L"
      title="Lurt"
      description="Design system"
      action={
        <SidebarTrigger
          render={<IconButton variant="ghost" className="text-text" aria-label="Toggle sidebar" />}
        />
      }
    />
    <SidebarSearch />
    <SidebarNav>
      <SidebarGroup label="Workspace">
        <SidebarItem icon={<House />}>Home</SidebarItem>
        <SidebarItem icon={<Folder />}>Projects</SidebarItem>
        <SidebarItem icon={<Calendar />}>Calendar</SidebarItem>
        <SidebarItem icon={<Mail />} badge={badge}>
          Inbox
        </SidebarItem>
      </SidebarGroup>
      <SidebarGroup label="Manage">
        <SidebarItem icon={<Users />}>Team</SidebarItem>
        <SidebarItem icon={<FileText />}>Files</SidebarItem>
        <SidebarItem icon={<Settings />}>Settings</SidebarItem>
      </SidebarGroup>
    </SidebarNav>
    <SidebarAccount
      avatar={avatar}
      name="Anna Kowalska"
      description="anna@lurt.dev"
      action={
        <IconButton variant="ghost" className="text-text" aria-label="Sign out">
          <LogOut />
        </IconButton>
      }
    />
  </Sidebar>
);

export const Playground: Story = { render: (args) => <App {...args} /> };

/** Rows of 30px, for a dense app. */
export const Compact: Story = {
  args: { density: 'compact' },
  render: (args) => <App {...args} />,
};

/** Hover an item of the rail: only that one grows into a labelled pill. */
export const Rail: Story = {
  args: { defaultCollapsed: true },
  render: (args) => <App {...args} />,
};

export const AllStates: Story = {
  parameters: { pseudo: { hover: ["[data-matrix='hover'] li > *"] } },
  render: () => (
    <FigmaMatrix
      title="Nav item"
      columns={['Default', 'Hover', 'Active', 'Disabled']}
      rows={['expanded', 'collapsed']}
      columnWidth={240}
      render={(row, state) => (
        <Sidebar
          aria-label={`${row} ${state}`}
          collapsed={row === 'collapsed'}
          value={state === 'Active' ? 'Item' : ''}
          className="z-auto w-full bg-transparent p-0 shadow-none"
        >
          <SidebarNav aria-label={`${row} ${state}`}>
            <SidebarGroup className={row === 'collapsed' ? 'w-11' : undefined}>
              <SidebarItem icon={<House />} disabled={state === 'Disabled'}>
                Item
              </SidebarItem>
            </SidebarGroup>
          </SidebarNav>
        </Sidebar>
      )}
    />
  ),
};

export const Examples: Story = {
  render: () => (
    <div className="flex w-max items-start gap-8 rounded-xl bg-surface p-6">
      <App defaultValue="Home" />
      <App defaultValue="Home" defaultCollapsed />
    </div>
  ),
};

function MotionExample(props: SidebarProps) {
  const [unread, setUnread] = useState(true);
  const [extra, setExtra] = useState(false);
  const [signedIn, setSignedIn] = useState(true);
  const [admin, setAdmin] = useState(false);
  const [files, setFiles] = useState(true);
  const [labelled, setLabelled] = useState(true);

  return (
    <div className="flex w-max items-start gap-40">
      <Sidebar aria-label="Workspace" defaultValue="Home" {...props}>
        <SidebarHeader
          mark="L"
          title="Lurt"
          description="Design system"
          action={<SidebarTrigger />}
        />
        <SidebarSearch />
        <SidebarNav>
          <SidebarGroup label="Workspace">
            <SidebarItem data-testid="home" icon={<House />}>
              Home
            </SidebarItem>
            {extra ? (
              <SidebarItem data-testid="projects" icon={<Folder />}>
                Projects
              </SidebarItem>
            ) : null}
            {extra ? (
              <SidebarItem data-testid="calendar" icon={<Calendar />}>
                Calendar
              </SidebarItem>
            ) : null}
            <SidebarItem data-testid="inbox" icon={<Mail />} badge={unread ? badge : null}>
              Inbox
            </SidebarItem>
          </SidebarGroup>
          {files ? (
            <SidebarGroup data-testid="library" label="Library">
              <SidebarItem data-testid="files" icon={<FileText />}>
                Files
              </SidebarItem>
            </SidebarGroup>
          ) : null}
          <SidebarGroup label={labelled ? 'Manage' : undefined}>
            <SidebarItem data-testid="team" icon={<Users />}>
              Team
            </SidebarItem>
            <SidebarItem data-testid="settings" icon={<Settings />}>
              Settings
            </SidebarItem>
          </SidebarGroup>
          {admin ? (
            <SidebarGroup data-testid="admin" label="Admin">
              <SidebarItem data-testid="people" icon={<Users />}>
                People
              </SidebarItem>
              <SidebarItem data-testid="billing" icon={<FileText />}>
                Billing
              </SidebarItem>
            </SidebarGroup>
          ) : null}
        </SidebarNav>
        <SidebarAccount
          avatar={avatar}
          name="Anna Kowalska"
          description="anna@lurt.dev"
          action={
            signedIn ? (
              <IconButton variant="ghost" className="text-text" aria-label="Sign out">
                <LogOut />
              </IconButton>
            ) : null
          }
        />
      </Sidebar>
      <div className="flex flex-col gap-2">
        <Button variant="outline" onClick={() => setExtra((value) => !value)}>
          Toggle items
        </Button>
        <Button variant="outline" onClick={() => setUnread((value) => !value)}>
          Toggle badge
        </Button>
        <Button variant="outline" onClick={() => setSignedIn((value) => !value)}>
          Toggle account action
        </Button>
        <Button variant="outline" onClick={() => setFiles((value) => !value)}>
          Toggle library group
        </Button>
        <Button variant="outline" onClick={() => setAdmin((value) => !value)}>
          Toggle admin group
        </Button>
        <Button variant="outline" onClick={() => setLabelled((value) => !value)}>
          Toggle group label
        </Button>
      </div>
    </div>
  );
}

/** Items, groups, the badge and the account action join and leave; the trigger makes the rail. */
export const Motion: Story = { render: (args) => <MotionExample {...args} /> };

function SectionsExample(props: SidebarProps) {
  const [pinned, setPinned] = useState(true);
  const [dividers, setDividers] = useState(true);

  return (
    <div className="flex w-max items-start gap-40">
      <Sidebar aria-label="Workspace" defaultValue="Home" {...props}>
        <SidebarHeader
          mark="L"
          title="Lurt"
          description="Design system"
          action={<SidebarTrigger />}
        />
        <SidebarNav dividers={dividers}>
          {pinned ? (
            <SidebarGroup data-testid="pinned" label="Pinned">
              <SidebarItem data-testid="roadmap">Roadmap</SidebarItem>
              <SidebarItem>Release notes</SidebarItem>
            </SidebarGroup>
          ) : null}
          <SidebarGroup data-testid="workspace" label="Workspace" labelVariant="title">
            <SidebarItem data-testid="home" icon={<House />}>
              Home
            </SidebarItem>
            <SidebarItem data-testid="drafts">Drafts</SidebarItem>
          </SidebarGroup>
          <SidebarGroup data-testid="manage" label="Manage" labelClassName="text-accent">
            <SidebarItem icon={<Users />}>Team</SidebarItem>
            <SidebarItem icon={<Settings />}>Settings</SidebarItem>
          </SidebarGroup>
        </SidebarNav>
      </Sidebar>
      <div className="flex flex-col gap-2">
        <Button variant="outline" onClick={() => setPinned((value) => !value)}>
          Toggle pinned group
        </Button>
        <Button variant="outline" onClick={() => setDividers((value) => !value)}>
          Toggle dividers
        </Button>
      </div>
    </div>
  );
}

/**
 * Lines between the groups, headings as an overline, as a title and recoloured,
 * and items with no icon.
 */
export const Sections: Story = { render: (args) => <SectionsExample {...args} /> };

/** Text that does not fit is clipped, not truncated, and a rail label stops at 240px. */
export const LongContent: Story = {
  render: (args) => (
    <Sidebar aria-label="Workspace" defaultValue="long" {...args}>
      <SidebarHeader
        mark="L"
        title="A workspace with a very long name indeed"
        description="Design system, research and everything else"
        action={<SidebarTrigger />}
      />
      <SidebarSearch>Search every project, file and person</SidebarSearch>
      <SidebarNav>
        <SidebarGroup label="A group label that is much too long for one line">
          <SidebarItem icon={<House />} value="long" badge={<Badge>1284 unread</Badge>}>
            Quarterly planning, budgets and the roadmap
          </SidebarItem>
          <SidebarItem icon={<Folder />}>Donaudampfschifffahrtsgesellschaftskapitän</SidebarItem>
        </SidebarGroup>
      </SidebarNav>
      <SidebarAccount
        avatar={avatar}
        name="Anna Maria Kowalska-Wiśniewska of the Design Team"
        description="anna.maria.kowalska-wisniewska@example.lurt.dev"
        action={
          <IconButton variant="ghost" className="text-text" aria-label="Sign out">
            <LogOut />
          </IconButton>
        }
      />
    </Sidebar>
  ),
};

function TreeExample(props: SidebarProps) {
  const [extra, setExtra] = useState(false);
  const [marketing, setMarketing] = useState(false);

  return (
    <div className="flex w-max items-start gap-40">
      <Sidebar aria-label="Workspace" {...props}>
        <SidebarHeader
          mark="L"
          title="Lurt"
          description="Design system"
          action={<SidebarTrigger />}
        />
        <SidebarNav>
          <SidebarGroup label="Teams">
            <SidebarItem
              data-testid="web"
              icon={<Users />}
              href="#web"
              defaultOpen
              items={
                <>
                  <SidebarItem data-testid="sync" href="#web/sync">
                    Sync engine
                  </SidebarItem>
                  <SidebarItem data-testid="mobile" href="#web/mobile" badge={badge}>
                    Mobile app
                  </SidebarItem>
                  {extra ? (
                    <SidebarItem data-testid="api" href="#web/api">
                      Public API
                    </SidebarItem>
                  ) : null}
                  <SidebarItem
                    data-testid="cycles"
                    items={
                      <>
                        <SidebarItem data-testid="current" href="#web/cycles/current">
                          Current cycle
                        </SidebarItem>
                        <SidebarItem href="#web/cycles/next">Next cycle</SidebarItem>
                      </>
                    }
                  >
                    Cycles
                  </SidebarItem>
                </>
              }
            >
              Web
            </SidebarItem>
            <SidebarItem
              data-testid="design"
              icon={<Folder />}
              items={
                <>
                  <SidebarItem data-testid="brand" value="brand">
                    Brand
                  </SidebarItem>
                  <SidebarItem value="research">Research</SidebarItem>
                </>
              }
            >
              Design
            </SidebarItem>
            {marketing ? (
              <SidebarItem
                data-testid="marketing"
                icon={<Mail />}
                href="#marketing"
                defaultOpen
                items={<SidebarItem href="#marketing/site">Website</SidebarItem>}
              >
                Marketing
              </SidebarItem>
            ) : null}
            <SidebarItem data-testid="settings" icon={<Settings />}>
              Settings
            </SidebarItem>
          </SidebarGroup>
        </SidebarNav>
      </Sidebar>
      <div className="flex flex-col gap-2">
        <Button variant="outline" onClick={() => setExtra((value) => !value)}>
          Toggle nested item
        </Button>
        <Button variant="outline" onClick={() => setMarketing((value) => !value)}>
          Toggle nested team
        </Button>
      </div>
    </div>
  );
}

/**
 * Items nested under items, at any depth. A closed branch with the current page
 * in it takes the pill, and so does the rail.
 */
export const Tree: Story = {
  args: { defaultValue: '#web/sync' },
  render: (args) => <TreeExample {...args} />,
};

const options = (name: string) => (
  <Menu>
    <MenuTrigger render={<SidebarAction aria-label={`Options of ${name}`} />}>
      <Ellipsis />
    </MenuTrigger>
    <MenuContent>
      <MenuItem>Rename</MenuItem>
      <MenuItem>Leave</MenuItem>
    </MenuContent>
  </Menu>
);

const add = (label: string) => (
  <SidebarAction aria-label={label}>
    <Plus />
  </SidebarAction>
);

function DenseExample(props: SidebarProps) {
  const [creating, setCreating] = useState(true);
  const [dense, setDense] = useState(true);

  return (
    <div className="flex w-max items-start gap-40">
      <Sidebar
        aria-label="Workspace"
        defaultValue="#web/sync"
        {...props}
        density={dense ? 'compact' : 'default'}
      >
        <SidebarHeader mark="L" title="Lurt" action={<SidebarTrigger />} />
        <SidebarSearch />
        <SidebarNav>
          <SidebarGroup>
            <SidebarItem icon={<Mail />} badge={badge}>
              Inbox
            </SidebarItem>
            <SidebarItem data-testid="mine" icon={<FileText />}>
              My issues
            </SidebarItem>
          </SidebarGroup>
          <SidebarGroup
            data-testid="teams"
            label="Teams"
            action={creating ? add('Create team') : null}
          >
            <SidebarItem
              data-testid="web"
              icon={<Users />}
              href="#web"
              defaultOpen
              action={
                <>
                  {creating ? add('Create project in Web') : null}
                  {options('Web')}
                </>
              }
              items={
                <>
                  <SidebarItem data-testid="sync" href="#web/sync" action={options('Sync engine')}>
                    Sync engine
                  </SidebarItem>
                  <SidebarItem
                    data-testid="mobile"
                    href="#web/mobile"
                    badge={badge}
                    action={options('Mobile app')}
                    actionVisibility="hover"
                  >
                    Mobile app
                  </SidebarItem>
                </>
              }
            >
              Web
            </SidebarItem>
            <SidebarItem
              data-testid="design"
              icon={<Folder />}
              action={options('Design')}
              actionVisibility="hover"
              items={<SidebarItem value="brand">Brand</SidebarItem>}
            >
              Design
            </SidebarItem>
            <SidebarItem
              data-testid="files"
              icon={<Settings />}
              action={creating ? add('Add a file') : null}
            >
              Files with a name that is much too long
            </SidebarItem>
          </SidebarGroup>
        </SidebarNav>
      </Sidebar>
      <div className="flex flex-col gap-2">
        <Button variant="outline" onClick={() => setCreating((value) => !value)}>
          Toggle create actions
        </Button>
        <Button variant="outline" onClick={() => setDense((value) => !value)}>
          Toggle density
        </Button>
      </div>
    </div>
  );
}

/**
 * The compact density, with buttons and menus at the end of rows and of a group
 * header. An action with `actionVisibility="hover"` comes out under the pointer.
 */
export const CompactWithActions: Story = { render: (args) => <DenseExample {...args} /> };

/** With a set height that is too short for the items, they scroll and the rest stays. */
export const Scrolling: Story = {
  render: (args) => (
    <div className="flex h-110 w-max items-start gap-40">
      <App {...args} className="h-full" />
    </div>
  ),
};

/** Only what has no default: a mark, an empty group and a name. */
export const Empty: Story = {
  render: (args) => (
    <Sidebar aria-label="Workspace" {...args}>
      <SidebarHeader mark="L" />
      <SidebarNav>
        <SidebarGroup>{[]}</SidebarGroup>
      </SidebarNav>
      <SidebarAccount avatar={avatar} name="Anna Kowalska" />
    </Sidebar>
  ),
};

function DockedExample({ defaultMode = 'expanded', ...props }: SidebarProps) {
  const [mode, setMode] = useState<SidebarMode>(defaultMode);

  return (
    <SidebarLayout className="h-160 w-240 rounded-xl">
      <Sidebar
        aria-label="Workspace"
        defaultValue="Inbox"
        {...props}
        variant="docked"
        mode={mode}
        onModeChange={setMode}
      >
        <SidebarHeader mark="L" title="Lurt" action={<SidebarTrigger />} />
        <SidebarNav>
          <SidebarGroup>
            <SidebarItem data-testid="inbox" icon={<Mail />} badge={badge}>
              Inbox
            </SidebarItem>
            <SidebarItem data-testid="mine" icon={<FileText />}>
              My issues
            </SidebarItem>
          </SidebarGroup>
          <SidebarGroup data-testid="mobile" label="Mobile" mark="Mob">
            <SidebarItem data-testid="android" icon="And">
              Android
            </SidebarItem>
            <SidebarItem data-testid="ios" icon="iOS">
              iOS
            </SidebarItem>
          </SidebarGroup>
          <SidebarGroup data-testid="platform" label="Platform">
            <SidebarItem
              data-testid="web"
              icon={<Users />}
              href="#web"
              defaultOpen
              action={add('New issue in Web')}
              items={
                <>
                  <SidebarItem data-testid="app" href="#web/app">
                    App shell
                  </SidebarItem>
                  <SidebarItem data-testid="sync" href="#web/sync" icon="Syn">
                    Sync engine
                  </SidebarItem>
                </>
              }
            >
              Web
            </SidebarItem>
            <SidebarItem data-testid="api">Public API</SidebarItem>
          </SidebarGroup>
        </SidebarNav>
        <SidebarAccount avatar={avatar} name="Anna Kowalska" description="anna@lurt.dev" />
      </Sidebar>
      <SidebarContent>
        <div className="flex flex-col gap-5 p-6">
          <SegmentedControl
            aria-label="Sidebar"
            value={mode}
            onValueChange={(next) => setMode(next as SidebarMode)}
            className="self-start"
          >
            <Segment value="expanded">Always shown</Segment>
            <Segment value="rail">Icons only</Segment>
            <Segment value="hidden">Hidden</Segment>
          </SegmentedControl>
          <div className="grid grid-cols-3 gap-3">
            <div className="h-28 rounded-lg bg-row" />
            <div className="h-28 rounded-lg bg-row" />
            <div className="h-28 rounded-lg bg-row" />
          </div>
          <div className="h-72 rounded-lg bg-row" />
        </div>
      </SidebarContent>
    </SidebarLayout>
  );
}

/**
 * Part of the page, with the app in a card beside it. The reader chooses the
 * mode: always shown, icons only or hidden. In the rail, groups keep a mark or a
 * line, and open branches stay open.
 */
export const Docked: Story = { render: (args) => <DockedExample {...args} /> };

function OfflineExample(props: SidebarProps) {
  const [offline, setOffline] = useState(true);
  const reason = offline ? 'Needs a connection' : undefined;
  return (
    <div className="flex min-h-105 items-start gap-6">
      <Sidebar {...props} aria-label="Workspace" defaultValue="#issues">
        <SidebarHeader mark="L" title="Lurt" action={<SidebarTrigger />} />
        <SidebarNav>
          <SidebarGroup label="Workspace">
            <SidebarItem icon={<House />} href="#issues">
              Issues
            </SidebarItem>
            <SidebarItem icon={<Mail />} href="#inbox" unavailable={reason}>
              Inbox
            </SidebarItem>
            <SidebarItem icon={<Folder />} unavailable={reason}>
              Projects
            </SidebarItem>
          </SidebarGroup>
        </SidebarNav>
      </Sidebar>
      <Button variant="ghost" onClick={() => setOffline(!offline)}>
        {offline ? 'Go online' : 'Go offline'}
      </Button>
    </div>
  );
}

/** Items that need a connection: in the Tab order, and they say why. */
export const Unavailable: Story = { render: (args) => <OfflineExample {...args} /> };
