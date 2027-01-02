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

import { Avatar } from '../../data/avatar';
import { KeyboardKey } from '../../data/keyboard-key';
import { Button } from '../../forms/button';
import { Modal, ModalContent, ModalTrigger } from '../modal';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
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
          render={<Button variant="secondary" size="md" trailingIcon={<ChevronDown />} />}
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
            <MenuTrigger
              aria-label={`${state} items`}
              nativeButton={false}
              render={<span className="block h-px w-62" />}
            />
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

const avatar = <Avatar size="lg" initials="AK" />;

export const Examples: Story = {
  render: () => (
    <div className="flex h-110 w-max items-start gap-10 rounded-xl bg-surface p-6">
      <Menu>
        <MenuTrigger
          render={<Button variant="secondary" size="md" trailingIcon={<ChevronDown />} />}
        >
          Options
        </MenuTrigger>
        <MenuContent>
          <FileItems />
        </MenuContent>
      </Menu>

      <Menu>
        <MenuTrigger
          aria-label="AK, account"
          className="cursor-pointer rounded-full outline-hidden motion-state focus-visible:shadow-focus-accent"
        >
          {avatar}
        </MenuTrigger>
        <MenuContent align="end" className="w-66">
          <MenuHeader avatar={avatar} title="Anna Kowalska" description="anna@lurt.dev" />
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
    <div className="flex h-96 items-start justify-center pt-4">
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

const folders = Array.from({ length: 40 }, (_, index) => `Folder ${index + 1}`);

/** Long texts are cut to one line, and a long menu scrolls. */
export const LongContent: Story = {
  render: () => (
    <div className="flex h-110 items-start justify-center pt-4">
      <Menu>
        <MenuTrigger render={<Button variant="secondary" size="md" />}>Workspaces</MenuTrigger>
        <MenuContent>
          <MenuHeader
            avatar={avatar}
            title="Anna Maria Kowalska-Wiśniewska of the Northern Office"
            description="anna.maria.kowalska-wisniewska@northern-office.lurt.dev"
          />
          <MenuSeparator />
          <MenuItem icon={<File />} shortcut="⌘⇧N">
            Create a new file from the current selection and open it
          </MenuItem>
          <MenuLinkItem href="#help" icon={<Link />}>
            Donaudampfschifffahrtsgesellschaftskapitänskajüte
          </MenuLinkItem>
          {folders.map((folder) => (
            <MenuItem key={folder}>{folder}</MenuItem>
          ))}
        </MenuContent>
      </Menu>
    </div>
  ),
};

/**
 * Open the menu and scroll its button out of the box: the menu fades away instead
 * of floating over what is around it, and comes back with its button.
 */
export const InScrollArea: Story = {
  render: () => (
    <div className="h-[30rem] p-6">
      <div data-testid="area" className="h-48 w-72 overflow-auto rounded-xl bg-surface">
        <div className="flex h-[480px] items-start justify-center pt-24">
          <Menu modal={false}>
            <MenuTrigger render={<Button variant="secondary" size="md" />}>Options</MenuTrigger>
            <MenuContent>
              <FileItems />
            </MenuContent>
          </Menu>
        </div>
      </div>
    </div>
  ),
};

function Files() {
  const [files, setFiles] = useState(['Roadmap.pdf', 'Budget.xlsx', 'Notes.md']);
  return (
    <ul className="flex w-72 flex-col gap-1">
      {files.map((file) => (
        <li key={file} className="flex items-center justify-between rounded-xl bg-row p-2 pl-4">
          <span className="text-body-md">{file}</span>
          <Menu>
            <MenuTrigger render={<Button variant="secondary" size="sm" />}>
              Edit {file}
            </MenuTrigger>
            <MenuContent>
              <MenuItem
                variant="danger"
                icon={<Trash2 />}
                onClick={() => setFiles((all) => all.filter((other) => other !== file))}
              >
                Delete
              </MenuItem>
            </MenuContent>
          </Menu>
        </li>
      ))}
    </ul>
  );
}

/** Deleting a row from its own menu takes the button with it; focus stays nearby. */
export const RemovesItsButton: Story = {
  render: () => (
    <div className="flex h-72 items-start justify-center">
      <Files />
    </div>
  ),
};

/** A menu in a dialog: Escape closes the menu first, then the dialog. */
export const InDialog: Story = {
  render: () => (
    <div className="flex h-96 items-start justify-center">
      <Modal>
        <ModalTrigger render={<Button variant="secondary" size="md" />}>Edit file</ModalTrigger>
        <ModalContent title="Edit file">
          <Menu>
            <MenuTrigger render={<Button variant="secondary" size="md" />}>Actions</MenuTrigger>
            <MenuContent>
              <FileItems />
            </MenuContent>
          </Menu>
        </ModalContent>
      </Modal>
    </div>
  ),
};

function RecentFiles() {
  const [files, setFiles] = useState(['Roadmap.pdf', 'Budget.xlsx', 'Notes.md']);
  return (
    <>
      {files.map((file) => (
        <MenuItem
          key={file}
          icon={<File />}
          closeOnClick={false}
          onClick={() => setFiles((all) => all.filter((other) => other !== file))}
        >
          {file}
        </MenuItem>
      ))}
    </>
  );
}

/** Choosing an item takes it off the list; focus moves to the next one. */
export const RemovableItems: Story = {
  render: () => (
    <div className="flex h-72 items-start justify-center pt-4">
      <Menu>
        <MenuTrigger render={<Button variant="secondary" size="md" />}>Recent files</MenuTrigger>
        <MenuContent>
          <RecentFiles />
        </MenuContent>
      </Menu>
    </div>
  ),
};

function Drafts() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <MenuCheckboxItem checked={shown} onCheckedChange={setShown}>
        Show drafts
      </MenuCheckboxItem>
      {shown ? (
        <>
          <MenuSeparator />
          <MenuItem icon={<File />}>Plan.md</MenuItem>
          <MenuItem icon={<File />}>Budget.xlsx</MenuItem>
        </>
      ) : null}
      <MenuSeparator />
      <MenuItem icon={<Settings />}>Settings</MenuItem>
    </>
  );
}

/** Items that come and go fold open and shut, and the menu changes size with them. */
export const ChangingItems: Story = {
  render: () => (
    <div className="flex h-80 items-start justify-center pt-4">
      <Menu>
        <MenuTrigger render={<Button variant="secondary" size="md" />}>Documents</MenuTrigger>
        <MenuContent>
          <Drafts />
        </MenuContent>
      </Menu>
    </div>
  ),
};

const keys = (...caps: string[]) => caps.map((cap) => <KeyboardKey key={cap}>{cap}</KeyboardKey>);

/** A shortcut of several keys, drawn as key caps. */
export const KeyShortcuts: Story = {
  render: () => (
    <div className="flex h-56 items-start justify-center pt-4">
      <Menu>
        <MenuTrigger render={<Button variant="secondary" size="md" />}>Commands</MenuTrigger>
        <MenuContent>
          <MenuItem shortcut={keys('⌘', 'N')}>New project</MenuItem>
          <MenuItem shortcut={keys('⇧', '⌘', 'P')}>Command menu</MenuItem>
        </MenuContent>
      </Menu>
    </div>
  ),
};

function GroupedMenu() {
  const [offline, setOffline] = useState(true);
  const reason = offline ? 'Needs a connection' : undefined;
  return (
    <div className="flex h-160 items-start justify-center gap-3 pt-6">
      <Button variant="ghost" onClick={() => setOffline(!offline)}>
        {offline ? 'Go online' : 'Go offline'}
      </Button>
      <Menu>
        <MenuTrigger render={<Button variant="secondary" size="md" trailingIcon={<ChevronDown />} />}>
          Issue
        </MenuTrigger>
        <MenuContent>
          <MenuGroup label="Edit">
            <MenuItem icon={<Copy />} shortcut="⌘D">
              Duplicate
            </MenuItem>
            <MenuItem icon={<User />} unavailable={reason}>
              Assign
            </MenuItem>
          </MenuGroup>
          <MenuGroup
            label="Share"
            footnote={offline ? 'Links work again once you are online.' : undefined}
          >
            <MenuItem icon={<Link />}>Copy link</MenuItem>
            <MenuItem icon={<Mail />} unavailable={reason}>
              Send by email
            </MenuItem>
            <MenuSubmenu>
              <MenuSubmenuTrigger icon={<Share2 />} unavailable={reason}>
                Publish
              </MenuSubmenuTrigger>
              <MenuContent>
                <MenuItem>To the web</MenuItem>
              </MenuContent>
            </MenuSubmenu>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem variant="danger" icon={<Trash2 />} unavailable={reason}>
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>
    </div>
  );
}

/**
 * Groups with headings, a footnote under one, and items that say why they cannot
 * be used.
 */
export const Groups: Story = { render: () => <GroupedMenu /> };
