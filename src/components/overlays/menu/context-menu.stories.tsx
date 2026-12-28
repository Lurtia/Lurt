import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Archive,
  ExternalLink,
  FileText,
  Folder,
  Pencil,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { useState } from 'react';

import { ContextMenu, ContextMenuTrigger } from './context-menu';
import {
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
  MenuSubmenuTrigger,
} from './menu';

const meta = {
  title: 'Overlays/Context menu',
  component: ContextMenu,
} satisfies Meta<typeof ContextMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Right click the tile, long press it on touch, or Tab to it and press Shift+F10. */
export const Playground: Story = {
  render: (args) => (
    <div className="h-96">
      <ContextMenu {...args}>
        <ContextMenuTrigger className="flex w-45 flex-col items-center gap-2.5 rounded-xl bg-row p-6 motion-state select-none data-popup-open:bg-row-hover">
          <FileText className="size-10 text-text-muted" />
          <span className="text-label-sm">Roadmap.pdf</span>
          <span className="text-body-xs text-text-muted">Right click</span>
        </ContextMenuTrigger>
        <MenuContent>
          <MenuItem icon={<ExternalLink />}>Open</MenuItem>
          <MenuItem icon={<Pencil />} shortcut="F2">
            Rename
          </MenuItem>
          <MenuSubmenu>
            <MenuSubmenuTrigger icon={<Folder />}>Move to</MenuSubmenuTrigger>
            <MenuContent>
              <MenuRadioGroup defaultValue="projects">
                <MenuRadioItem value="projects" icon={<Folder />}>
                  Projects
                </MenuRadioItem>
                <MenuRadioItem value="archive" icon={<Archive />}>
                  Archive
                </MenuRadioItem>
                <MenuRadioItem value="shared" icon={<Users />}>
                  Shared with me
                </MenuRadioItem>
              </MenuRadioGroup>
            </MenuContent>
          </MenuSubmenu>
          <MenuCheckboxItem icon={<Star />} defaultChecked>
            Favourite
          </MenuCheckboxItem>
          <MenuSeparator />
          <MenuItem variant="danger" icon={<Trash2 />}>
            Delete
          </MenuItem>
        </MenuContent>
      </ContextMenu>
    </div>
  ),
};

function Versions() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <MenuItem icon={<ExternalLink />}>Open</MenuItem>
      <MenuCheckboxItem checked={shown} onCheckedChange={setShown}>
        Show versions
      </MenuCheckboxItem>
      {shown ? (
        <>
          <MenuSeparator />
          <MenuItem icon={<FileText />}>Yesterday</MenuItem>
          <MenuItem icon={<FileText />}>Last week</MenuItem>
        </>
      ) : null}
    </>
  );
}

/** The menu grows and shrinks where it stands. */
export const ChangingItems: Story = {
  render: () => (
    <div className="flex h-96 items-end">
      <ContextMenu>
        <ContextMenuTrigger className="flex h-24 w-90 items-center justify-center rounded-xl bg-row motion-state select-none data-popup-open:bg-row-hover">
          Roadmap.pdf
        </ContextMenuTrigger>
        <MenuContent>
          <Versions />
        </MenuContent>
      </ContextMenu>
    </div>
  ),
};
