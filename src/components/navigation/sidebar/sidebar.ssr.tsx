import { type Fixtures } from '../../../test/ssr-fixtures';
import { SidebarAction } from './sidebar-action';

export const fixtures: Fixtures = {
  SidebarAction: () => <SidebarAction aria-label="Add project">+</SidebarAction>,
};
