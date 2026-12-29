import * as Lurt from '../../../index';
import type { Fixtures } from '../../../test/ssr-fixtures';

const { Menu, MenuContent, MenuGroup, MenuItem } = Lurt;

export const fixtures: Fixtures = {
  MenuGroup: () => (
    <Menu defaultOpen>
      <MenuContent>
        <MenuGroup label="File">
          <MenuItem unavailable="Needs a connection">New</MenuItem>
        </MenuGroup>
      </MenuContent>
    </Menu>
  ),
};
