import type { Meta, StoryObj } from '@storybook/react-vite';
import { Archive, Copy, Link, Pencil, Trash2 } from 'lucide-react';

import { Button } from '../../forms/button';
import { DatePicker } from '../../forms/date-picker';
import { Select } from '../../forms/select';
import { TextField } from '../../forms/text-field';
import { AlertDialog, AlertDialogContent, AlertDialogTrigger } from '../alert-dialog';
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuSubmenu,
  MenuSubmenuTrigger,
  MenuTrigger,
} from '../menu';
import { CommandPalette } from '../command-palette';
import { Modal, ModalClose, ModalContent, ModalTrigger } from '../modal';
import { Picker } from '../picker';
import { Popover, PopoverContent, PopoverTrigger } from '../popover';
import { SheetOnPhonesProvider } from './sheet-on-phones';

const meta = {
  title: 'Overlays/SheetOnPhones',
  component: SheetOnPhonesProvider,
  args: { enabled: true },
} satisfies Meta<typeof SheetOnPhonesProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

const statuses = ['Backlog', 'Todo', 'In progress', 'In review', 'Done', 'Cancelled'].map(
  (label) => ({ value: label, label }),
);

/**
 * Narrow the window below 640px, or open it on a phone: each of these comes up
 * from the bottom edge. Wider than that, they are popups as usual.
 */
export const Playground: Story = {
  render: (args) => (
    <SheetOnPhonesProvider {...args}>
      <div className="flex min-h-120 flex-wrap items-start gap-2">
        <Menu>
          <MenuTrigger render={<Button variant="secondary" size="md" />}>Menu</MenuTrigger>
          <MenuContent>
            <MenuItem icon={<Pencil />}>Edit</MenuItem>
            <MenuItem icon={<Copy />}>Duplicate</MenuItem>
            <MenuSubmenu>
              <MenuSubmenuTrigger icon={<Link />}>Share</MenuSubmenuTrigger>
              <MenuContent>
                <MenuItem>Copy link</MenuItem>
                <MenuItem>Send by mail</MenuItem>
              </MenuContent>
            </MenuSubmenu>
            <MenuSeparator />
            <MenuItem icon={<Archive />}>Archive</MenuItem>
            <MenuItem icon={<Trash2 />} variant="danger">
              Delete
            </MenuItem>
          </MenuContent>
        </Menu>

        <Picker
          label="Priority"
          options={[
            { value: 'high', label: 'High' },
            { value: 'low', label: 'Low' },
          ]}
          trigger={
            <Button variant="secondary" size="md">
              Picker
            </Button>
          }
        />

        <CommandPalette
          trigger={
            <Button variant="secondary" size="md">
              Commands
            </Button>
          }
          commands={[
            { value: 'new', label: 'New issue' },
            { value: 'search', label: 'Search issues' },
          ]}
        />

        <Popover>
          <PopoverTrigger render={<Button variant="secondary" size="md" />}>Popover</PopoverTrigger>
          <PopoverContent title="Rename" description="The new name shows everywhere.">
            <TextField label="Name" defaultValue="Lurt" />
          </PopoverContent>
        </Popover>

        <Select
          label="Status"
          options={statuses}
          defaultValue="Todo"
          searchable
          className="w-48"
        />

        <Modal>
          <ModalTrigger render={<Button variant="secondary" size="md" />}>Modal</ModalTrigger>
          <ModalContent
            title="New project"
            description="It starts empty."
            actions={
              <ModalClose render={<Button size="md" />}>Create</ModalClose>
            }
          >
            <TextField label="Name" />
          </ModalContent>
        </Modal>

        <AlertDialog>
          <AlertDialogTrigger render={<Button variant="secondary" size="md" />}>
            Alert dialog
          </AlertDialogTrigger>
          <AlertDialogContent
            tone="danger"
            title="Delete this project?"
            description="This cannot be undone."
            confirmLabel="Delete"
          />
        </AlertDialog>

        <DatePicker label="Due date" className="w-48" />
      </div>
    </SheetOnPhonesProvider>
  ),
};
