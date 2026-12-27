import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Bell,
  ChevronDown,
  Copy,
  Delete,
  Download,
  File,
  Link,
  LogOut,
  Mail,
  Settings,
  Share2,
  Trash2,
  User,
} from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../forms/button';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuHeader,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
  MenuSubmenuTrigger,
  MenuTrigger,
} from './menu';

const meta = {
  title: 'Overlays/Menu',
  component: MenuContent,
  args: { placement: 'bottom', align: 'start' },
  argTypes: {
    placement: { control: 'inline-radio', options: ['top', 'bottom', 'left', 'right'] },
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    container: { control: false },
  },
} satisfies Meta<typeof MenuContent>;

export default meta;
type Story = StoryObj<typeof meta>;

function FileItems() {
  return (
    <>
      <MenuItem icon={<File />} shortcut="⌘N">
        New file
      </MenuItem>
      <MenuItem icon={<Copy />} shortcut="⌘D">
        Duplicate
      </MenuItem>
      <MenuSubmenu>
        <MenuSubmenuTrigger icon={<Share2 />}>Share</MenuSubmenuTrigger>
        <MenuContent>
          <MenuItem icon={<Link />}>Copy link</MenuItem>
          <MenuItem icon={<Mail />}>Send by email</MenuItem>
        </MenuContent>
      </MenuSubmenu>
      <MenuItem icon={<Download />} disabled>
        Download
      </MenuItem>
      <MenuSeparator />
      <MenuItem variant="danger" icon={<Trash2 />} shortcut={<Delete className="size-3.5" />}>
        Delete
      </MenuItem>
    </>
  );
}

export const Playground: Story = {
  render: (args) => (
    <div className="flex h-96 items-start justify-center pt-24">
      <Menu>
        <MenuTrigger
          render={<Button variant="secondary" size="md" rightIcon={<ChevronDown />} />}
        >
          Options
        </MenuTrigger>
        <MenuContent {...args}>
          <FileItems />
        </MenuContent>
      </Menu>
    </div>
  ),
};

/** The Figma matrix: one open menu for each state. */
function StateColumn({ state }: { state: 'default' | 'hover' | 'disabled' }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const forced = {
    ...(state === 'hover' && { 'data-highlighted': '' }),
    disabled: state === 'disabled',
  };
  return (
    <div className="flex w-66 flex-col gap-2">
      <span className="text-body-xs-semibold text-text-muted capitalize">{state}</span>
      <div ref={setContainer} className="relative h-60">
        {container ? (
          <Menu open modal={false}>
            <MenuTrigger nativeButton={false} render={<span className="block h-px w-62" />} />
            <MenuContent container={container} sideOffset={0} finalFocus={false}>
              <MenuItem icon={<File />} {...forced}>
                Menu item
              </MenuItem>
              <MenuCheckboxItem icon={<File />} checked {...forced}>
                Menu item
              </MenuCheckboxItem>
              <MenuSubmenu>
                <MenuSubmenuTrigger icon={<File />} {...forced}>
                  Menu item
                </MenuSubmenuTrigger>
              </MenuSubmenu>
              <MenuItem variant="danger" icon={<File />} {...forced}>
                Menu item
              </MenuItem>
            </MenuContent>
          </Menu>
        ) : null}
      </div>
    </div>
  );
}

export const AllStates: Story = {
  render: () => (
    <div className="flex w-max gap-6 rounded-xl bg-surface p-6">
      <StateColumn state="default" />
      <StateColumn state="hover" />
      <StateColumn state="disabled" />
    </div>
  ),
};

const initials = (
  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-body-md-semibold text-accent">
    AK
  </span>
);

export const Examples: Story = {
  render: () => (
    <div className="flex h-110 w-max items-start gap-10 rounded-xl bg-surface p-6">
      <Menu>
        <MenuTrigger
          render={<Button variant="secondary" size="md" rightIcon={<ChevronDown />} />}
        >
          Options
        </MenuTrigger>
        <MenuContent>
          <FileItems />
        </MenuContent>
      </Menu>

      <Menu>
        <MenuTrigger
          aria-label="Account"
          className="cursor-pointer rounded-full outline-hidden motion-state focus-visible:shadow-focus-accent"
        >
          {initials}
        </MenuTrigger>
        <MenuContent align="end" className="w-66">
          <MenuHeader avatar={initials} title="Anna Kowalska" description="anna@lurt.dev" />
          <MenuSeparator />
          <MenuItem icon={<User />}>Profile</MenuItem>
          <MenuItem icon={<Settings />} shortcut="⌘,">
            Settings
          </MenuItem>
          <MenuItem icon={<Bell />}>Notifications</MenuItem>
          <MenuSeparator />
          <MenuItem icon={<LogOut />}>Log out</MenuItem>
        </MenuContent>
      </Menu>
    </div>
  ),
};

/** Checkbox items toggle and radio items pick one; the menu stays open. */
export const Selection: Story = {
  render: () => (
    <div className="flex h-96 justify-center pt-4">
      <Menu>
        <MenuTrigger render={<Button variant="secondary" size="md" />}>View</MenuTrigger>
        <MenuContent>
          <MenuCheckboxItem defaultChecked>Show sidebar</MenuCheckboxItem>
          <MenuCheckboxItem>Show hidden files</MenuCheckboxItem>
          <MenuSeparator />
          <MenuRadioGroup defaultValue="name">
            <MenuRadioItem value="name">Sort by name</MenuRadioItem>
            <MenuRadioItem value="date">Sort by date</MenuRadioItem>
            <MenuRadioItem value="size">Sort by size</MenuRadioItem>
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
    </div>
  ),
};
