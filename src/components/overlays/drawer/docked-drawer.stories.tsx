import type { Meta, StoryObj } from '@storybook/react-vite';
import { Bell, Folder, House, PanelLeft, Settings, Users } from 'lucide-react';
import { useState } from 'react';

import { Avatar } from '../../data/avatar';
import { Button, IconButton } from '../../forms/button';
import { DockedDrawer, DockedDrawerItem, type DockedDrawerMode } from './docked-drawer';

const avatar = <Avatar size="lg" initials="AK" />;

const pages = [
  ['Home', House],
  ['Projects', Folder],
  ['Team', Users],
  ['Alerts', Bell],
  ['Settings', Settings],
] as const;

function Example({ mode, className }: { mode?: DockedDrawerMode; className?: string }) {
  const [page, setPage] = useState('Home');
  return (
    <DockedDrawer
      aria-label="Main"
      mode={mode}
      className={className}
      brand={{ mark: 'L', name: 'Lurt' }}
      account={{ avatar, name: 'Anna Kowalska', description: 'anna@lurt.dev' }}
    >
      {pages.map(([label, Icon]) => (
        <DockedDrawerItem
          key={label}
          icon={<Icon />}
          current={page === label}
          onClick={() => setPage(label)}
        >
          {label}
        </DockedDrawerItem>
      ))}
    </DockedDrawer>
  );
}

const meta = {
  title: 'Overlays/Docked drawer',
  component: DockedDrawer,
  // Every story brings its own items.
  args: { children: null },
  argTypes: { mode: { control: 'inline-radio', options: ['expanded', 'rail'] } },
} satisfies Meta<typeof DockedDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** In the rail, hover or focus an item to see its label. */
export const Playground: Story = {
  args: { mode: 'rail' },
  render: ({ mode }) => (
    <div className="h-130">
      <Example mode={mode} />
    </div>
  ),
};

/** The three Figma modes; "Rail hover" is forced on the second item. */
export const AllStates: Story = {
  parameters: { pseudo: { hover: ['[data-hovered] li:nth-child(2) > button'] } },
  render: () => (
    <div className="flex h-142 w-max items-start gap-8 rounded-xl bg-surface p-6">
      <div className="h-130">
        <Example mode="expanded" />
      </div>
      <div className="h-130">
        <Example mode="rail" />
      </div>
      <div data-hovered className="h-130 w-40">
        <Example mode="rail" />
      </div>
    </div>
  ),
};

/** The button switches between the two modes. */
export const Toggle: Story = {
  render: function Render() {
    const [mode, setMode] = useState<DockedDrawerMode>('expanded');
    return (
      <div className="flex h-130 w-full gap-4">
        <Example mode={mode} />
        <div>
          <IconButton
            variant="secondary"
            size="md"
            aria-label="Toggle navigation"
            aria-pressed={mode === 'rail'}
            onClick={() => setMode(mode === 'rail' ? 'expanded' : 'rail')}
          >
            <PanelLeft />
          </IconButton>
        </div>
      </div>
    );
  },
};

/** Items and the account that arrive or leave later fold in and out. */
export const ChangingItems: Story = {
  args: { mode: 'expanded' },
  render: function Render({ mode }) {
    const [admin, setAdmin] = useState(false);
    const [signedIn, setSignedIn] = useState(false);
    return (
      <div className="flex h-130 gap-4">
        <DockedDrawer
          aria-label="Main"
          mode={mode}
          brand={{ mark: 'L', name: 'Lurt' }}
          account={signedIn ? { avatar, name: 'Anna Kowalska' } : undefined}
        >
          <DockedDrawerItem icon={<House />} current>
            Home
          </DockedDrawerItem>
          {admin ? <DockedDrawerItem icon={<Users />}>Team</DockedDrawerItem> : null}
          <DockedDrawerItem icon={<Settings />}>Settings</DockedDrawerItem>
        </DockedDrawer>
        <div className="flex flex-col items-start gap-2">
          <Button variant="secondary" onClick={() => setAdmin(!admin)}>
            Toggle team
          </Button>
          <Button variant="secondary" onClick={() => setSignedIn(!signedIn)}>
            Toggle account
          </Button>
        </div>
      </div>
    );
  },
};

/** Links, a disabled one, a label longer than the drawer and no account. */
export const Links: Story = {
  args: { mode: 'rail' },
  render: ({ mode }) => (
    <div className="h-130">
      <DockedDrawer aria-label="Documentation" mode={mode} brand={{ mark: 'L', name: 'Lurt' }}>
        <DockedDrawerItem icon={<House />} current render={<a href="#home" />}>
          Home
        </DockedDrawerItem>
        <DockedDrawerItem icon={<Folder />} render={<a href="#projects" />}>
          Projects and everything that was ever filed under them
        </DockedDrawerItem>
        <DockedDrawerItem icon={<Users />} disabled render={<a href="#team" />}>
          Team
        </DockedDrawerItem>
        <DockedDrawerItem icon={<Bell />} disabled>
          Alerts
        </DockedDrawerItem>
      </DockedDrawer>
    </div>
  ),
};
