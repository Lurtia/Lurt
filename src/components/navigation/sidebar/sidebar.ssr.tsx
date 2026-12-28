import { type Fixtures } from '../../../test/ssr-fixtures';
import { SidebarAction } from './sidebar-action';
import { SidebarContent, SidebarLayout } from './sidebar-layout';

export const fixtures: Fixtures = {
  SidebarAction: () => <SidebarAction aria-label="Add project">+</SidebarAction>,
  SidebarContent: () => <SidebarContent>Board</SidebarContent>,
  SidebarLayout: () => <SidebarLayout>Board</SidebarLayout>,
};
