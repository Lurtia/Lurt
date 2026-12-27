import type { Meta, StoryObj } from '@storybook/react-vite';
import { Calendar, FileText, Folder, House, LogOut, Mail, Settings, Users } from 'lucide-react';

import { IconButton } from '../../forms/button';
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
  type SidebarProps,
} from './sidebar';

const meta = {
  title: 'Navigation/Sidebar',
  component: Sidebar,
  args: { defaultValue: 'Home', defaultCollapsed: false },
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

// Stand-ins for the Badge and Avatar of the data group.
const badge = (
  <span className="flex h-6 min-w-7 items-center justify-center rounded-full bg-neutral-soft px-2.5 text-label-xs text-text">
    3
  </span>
);
const avatar = (
  <span className="grid size-10 place-items-center rounded-full bg-accent-soft text-label-md text-accent">
    AK
  </span>
);

const App = (props: SidebarProps) => (
  <Sidebar aria-label="Workspace" {...props}>
    <SidebarHeader
      mark="L"
      title="Lurt"
      subtitle="Design system"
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
      email="anna@lurt.dev"
      action={
        <IconButton variant="ghost" className="text-text" aria-label="Sign out">
          <LogOut />
        </IconButton>
      }
    />
  </Sidebar>
);

export const Playground: Story = { render: (args) => <App {...args} /> };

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
