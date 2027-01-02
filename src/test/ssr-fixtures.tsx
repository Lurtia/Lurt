// The smallest real use of every export, rendered on the server and hydrated.
// A component with a new export can add it in `<component>.ssr.tsx` next to it:
//
//     export const fixtures: Fixtures = { NewPart: () => <Parent><NewPart /></Parent> };
import type { ReactNode } from 'react';

import * as Lurt from '../index';

export type Fixtures = Record<string, () => ReactNode>;

const {
  Accordion,
  AccordionItem,
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  BottomNavigation,
  BottomNavigationAction,
  BottomNavigationItem,
  Breadcrumb,
  Breadcrumbs,
  Button,
  Card,
  CardActions,
  CardDescription,
  CardTitle,
  Checkbox,
  ContextMenu,
  ContextMenuTrigger,
  Divider,
  DockedDrawer,
  DockedDrawerItem,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTrigger,
  EmptyState,
  IconButton,
  KeyboardKey,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuHeader,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
  MenuSubmenuTrigger,
  MenuTrigger,
  Modal,
  ModalClose,
  ModalContent,
  ModalTrigger,
  Pagination,
  PaginationItem,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  Presence,
  ProgressBar,
  ProgressCircle,
  Radio,
  RadioGroup,
  Segment,
  SegmentedControl,
  Select,
  Sidebar,
  SidebarAccount,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarNav,
  SidebarSearch,
  SidebarTrigger,
  Skeleton,
  SkeletonContent,
  Spinner,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableEmpty,
  TableFooter,
  TableHead,
  TableHeader,
  TablePerson,
  TableRow,
  TableSelectionBar,
  TableStackedRow,
  TableToolbar,
  Tabs,
  TabsList,
  TabsPanel,
  TextField,
  Textarea,
  ToastProvider,
  Tooltip,
  TooltipProvider,
} = Lurt;

const table = (body: ReactNode) => (
  <Table columns="1fr 1fr" defaultSelectedKeys={['a']} defaultSort={null}>
    <TableHeader>
      <TableHead column="name">Name</TableHead>
      <TableHead>Role</TableHead>
    </TableHeader>
    {body}
  </Table>
);

const row = (
  <TableRow value="a" label="Ada">
    <TableCell>
      <TablePerson name="Ada" description="ada@example.com" />
    </TableCell>
    <TableCell align="end">Admin</TableCell>
  </TableRow>
);

const menu = (content: ReactNode) => (
  <Menu defaultOpen>
    <MenuTrigger>Open</MenuTrigger>
    <MenuContent>{content}</MenuContent>
  </Menu>
);

const sidebar = (content: ReactNode) => (
  <Sidebar defaultValue="home">
    <SidebarNav aria-label="Main">
      <SidebarGroup label="Work">{content}</SidebarGroup>
    </SidebarNav>
  </Sidebar>
);

const tabs = (
  <Tabs defaultValue="one">
    <TabsList>
      <Tab value="one">One</Tab>
      <Tab value="two">Two</Tab>
    </TabsList>
    <TabsPanel value="one">First</TabsPanel>
    <TabsPanel value="two">Second</TabsPanel>
  </Tabs>
);

const options = [
  { value: 'pl', label: 'Poland' },
  { label: 'Nordics', options: [{ value: 'se', label: 'Sweden' }] },
];

function UsesHooks() {
  const { ref, style } = Lurt.useIndicator<HTMLDivElement>();
  const { mounted } = Lurt.usePresence(true);
  return (
    <div ref={ref} style={style}>
      {String(mounted)}
    </div>
  );
}

function UsesSidebar() {
  return <span>{String(Lurt.useSidebar().collapsed)}</span>;
}

function UsesToasts() {
  return <span>{Lurt.useToastManager().toasts.length}</span>;
}

const accordion = () => (
  <Accordion defaultValue={['a']}>
    <AccordionItem value="a" title="Question">
      Answer
    </AccordionItem>
  </Accordion>
);

const avatar = () => <Avatar initials="AL" alt="Ada Lovelace" src="/ada.png" status="online" />;

const tooltip = () => (
  <TooltipProvider>
    <Tooltip label="Save" defaultOpen>
      <button type="button">S</button>
    </Tooltip>
  </TooltipProvider>
);

const drawer = () => (
  <Drawer defaultOpen>
    <DrawerTrigger>Open</DrawerTrigger>
    <DrawerContent title="Filters" actions={<DrawerClose>Done</DrawerClose>}>
      Body
    </DrawerContent>
  </Drawer>
);

const modal = () => (
  <Modal defaultOpen>
    <ModalTrigger>Open</ModalTrigger>
    <ModalContent title="Delete" actions={<ModalClose>Cancel</ModalClose>}>
      Body
    </ModalContent>
  </Modal>
);

const popover = () => (
  <Popover defaultOpen>
    <PopoverTrigger>Open</PopoverTrigger>
    <PopoverContent title="Share" arrow>
      <PopoverClose>Close</PopoverClose>
    </PopoverContent>
  </Popover>
);

const radios = () => (
  <RadioGroup aria-label="Plan" defaultValue="free">
    <Radio value="free" label="Free" />
    <Radio value="pro" label="Pro" />
  </RadioGroup>
);

const segments = () => (
  <SegmentedControl aria-label="View" defaultValue="list">
    <Segment value="list">List</Segment>
    <Segment value="grid">Grid</Segment>
  </SegmentedControl>
);

const bottomNavigation = () => (
  <BottomNavigation
    defaultValue="home"
    action={<BottomNavigationAction aria-label="Add">+</BottomNavigationAction>}
  >
    <BottomNavigationItem value="home" icon={<svg />} href="#home">
      Home
    </BottomNavigationItem>
  </BottomNavigation>
);

const breadcrumbs = () => (
  <Breadcrumbs>
    <Breadcrumb href="/">Home</Breadcrumb>
    <Breadcrumb current>Here</Breadcrumb>
  </Breadcrumbs>
);

const card = () => (
  <Card>
    <CardTitle>Title</CardTitle>
    <CardDescription>Text</CardDescription>
    <CardActions>
      <Button>Go</Button>
    </CardActions>
  </Card>
);

export const fixtures: Fixtures = {
  Accordion: accordion,
  AccordionItem: accordion,
  Alert: () => <Alert title="Saved" description="All good." closeButton />,
  Avatar: avatar,
  AvatarGroup: () => <AvatarGroup>{avatar()}</AvatarGroup>,
  Badge: () => <Badge dot>New</Badge>,
  BottomNavigation: bottomNavigation,
  BottomNavigationAction: bottomNavigation,
  BottomNavigationItem: bottomNavigation,
  Breadcrumb: breadcrumbs,
  Breadcrumbs: breadcrumbs,
  Button: () => <Button loading>Save</Button>,
  Card: card,
  CardActions: card,
  CardDescription: card,
  CardTitle: card,
  Checkbox: () => <Checkbox defaultChecked label="Agree" description="To the terms." />,
  ContextMenu: () => (
    <ContextMenu>
      <ContextMenuTrigger>Right-click</ContextMenuTrigger>
      <MenuContent>
        <MenuItem>Copy</MenuItem>
      </MenuContent>
    </ContextMenu>
  ),
  ContextMenuTrigger: () => (
    <ContextMenu>
      <ContextMenuTrigger>Right-click</ContextMenuTrigger>
    </ContextMenu>
  ),
  Divider: () => <Divider variant="label">or</Divider>,
  DockedDrawer: () => (
    <DockedDrawer aria-label="Main" mode="rail">
      <DockedDrawerItem icon={<svg />} current>
        Home
      </DockedDrawerItem>
    </DockedDrawer>
  ),
  DockedDrawerItem: () => <DockedDrawerItem icon={<svg />}>Home</DockedDrawerItem>,
  Drawer: drawer,
  DrawerClose: drawer,
  DrawerContent: drawer,
  DrawerTrigger: drawer,
  EmptyState: () => <EmptyState variant="error" />,
  IconButton: () => <IconButton aria-label="Add">+</IconButton>,
  KeyboardKey: () => <KeyboardKey>K</KeyboardKey>,
  Menu: () => menu(<MenuItem>Copy</MenuItem>),
  MenuCheckboxItem: () => menu(<MenuCheckboxItem>Grid</MenuCheckboxItem>),
  MenuContent: () => menu(null),
  MenuHeader: () => menu(<MenuHeader title="Ada" description="ada@example.com" />),
  MenuItem: () => menu(<MenuItem shortcut="C">Copy</MenuItem>),
  MenuLinkItem: () => menu(<MenuLinkItem href="#docs">Docs</MenuLinkItem>),
  MenuRadioGroup: () =>
    menu(
      <MenuRadioGroup defaultValue="a">
        <MenuRadioItem value="a">A</MenuRadioItem>
      </MenuRadioGroup>,
    ),
  MenuRadioItem: () =>
    menu(
      <MenuRadioGroup>
        <MenuRadioItem value="a">A</MenuRadioItem>
      </MenuRadioGroup>,
    ),
  MenuSeparator: () => <MenuSeparator />,
  MenuSubmenu: () =>
    menu(
      <MenuSubmenu>
        <MenuSubmenuTrigger>More</MenuSubmenuTrigger>
      </MenuSubmenu>,
    ),
  MenuSubmenuTrigger: () =>
    menu(
      <MenuSubmenu defaultOpen>
        <MenuSubmenuTrigger>More</MenuSubmenuTrigger>
        <MenuContent>
          <MenuItem>Deep</MenuItem>
        </MenuContent>
      </MenuSubmenu>,
    ),
  MenuTrigger: () => menu(null),
  Modal: modal,
  ModalClose: modal,
  ModalContent: modal,
  ModalTrigger: modal,
  Pagination: () => <Pagination count={20} defaultPage={7} />,
  PaginationItem: () => <PaginationItem current>1</PaginationItem>,
  Popover: popover,
  PopoverClose: popover,
  PopoverContent: popover,
  PopoverTrigger: popover,
  Presence: () => (
    <Presence present appear>
      <div className="motion-fade">Here</div>
    </Presence>
  ),
  ProgressBar: () => <ProgressBar aria-label="Upload" value={40} />,
  ProgressCircle: () => <ProgressCircle aria-label="Upload" value={40} caption="used" />,
  Radio: radios,
  RadioGroup: radios,
  Segment: segments,
  SegmentedControl: segments,
  Select: () => <Select label="Country" options={options} defaultValue="pl" searchable />,
  Sidebar: () => sidebar(null),
  SidebarAccount: () => sidebar(<SidebarAccount avatar={avatar()} name="Ada" />),
  SidebarGroup: () => sidebar(null),
  SidebarHeader: () => sidebar(<SidebarHeader mark="L" title="Lurt" />),
  SidebarItem: () =>
    sidebar(
      <SidebarItem icon={<svg />} value="home" badge="3">
        Home
      </SidebarItem>,
    ),
  SidebarNav: () => sidebar(null),
  SidebarSearch: () => sidebar(<SidebarSearch>Search</SidebarSearch>),
  SidebarTrigger: () => sidebar(<SidebarTrigger />),
  Skeleton: () => <Skeleton shape="title" />,
  SkeletonContent: () => (
    <SkeletonContent loading skeleton={<Skeleton />}>
      Content
    </SkeletonContent>
  ),
  Spinner: () => <Spinner />,
  Switch: () => <Switch defaultChecked label="Wi-Fi" />,
  Tab: () => tabs,
  Table: () => table(<TableBody>{row}</TableBody>),
  TableBody: () => table(<TableBody loading skeleton={<Skeleton />} />),
  TableCell: () => table(<TableBody>{row}</TableBody>),
  TableContainer: () => (
    <TableContainer>{table(<TableBody>{row}</TableBody>)}</TableContainer>
  ),
  TableEmpty: () => table(<TableBody empty={<TableEmpty title="Nothing" />} />),
  TableFooter: () => <TableFooter summary="1–10 of 20" />,
  TableHead: () => table(null),
  TableHeader: () => table(null),
  TablePerson: () => <TablePerson name="Ada" />,
  TableRow: () => table(<TableBody>{row}</TableBody>),
  TableSelectionBar: () => <TableSelectionBar count={2} />,
  TableStackedRow: () => (
    <Table>
      <TableBody>
        <TableStackedRow value="a" name="Ada" />
      </TableBody>
    </Table>
  ),
  TableToolbar: () => <TableToolbar title="Members" />,
  Tabs: () => tabs,
  TabsList: () => tabs,
  TabsPanel: () => tabs,
  TextField: () => <TextField label="Name" helper="As on your passport." />,
  Textarea: () => <Textarea label="Bio" error="Too long." defaultValue="Hi" />,
  ToastProvider: () => <ToastProvider>App</ToastProvider>,
  Tooltip: tooltip,
  TooltipProvider: tooltip,

  // Not components: each is used the way it would be during a render.
  avatarVariants: () => <span className={Lurt.avatarVariants({ size: 'md' })} />,
  badgeVariants: () => <span className={Lurt.badgeVariants({ tone: 'info' })} />,
  buttonVariants: () => <a className={Lurt.buttonVariants({ size: 'md' })} href="#x" />,
  cardVariants: () => <div className={Lurt.cardVariants({ variant: 'soft' })} />,
  iconButtonVariants: () => <a className={Lurt.iconButtonVariants({ size: 'lg' })} href="#x" />,
  CSPProvider: () => (
    <Lurt.CSPProvider nonce="nonce" disableStyleElements>
      <div />
    </Lurt.CSPProvider>
  ),
  DirectionProvider: () => (
    <Lurt.DirectionProvider direction="rtl">
      <div />
    </Lurt.DirectionProvider>
  ),
  cn: () => <div className={Lurt.cn('p-2', 'p-4')} />,
  createToastManager: () => (
    <ToastProvider toastManager={Lurt.createToastManager()}>App</ToastProvider>
  ),
  useIndicator: () => <UsesHooks />,
  usePresence: () => <UsesHooks />,
  useSidebar: () => sidebar(<UsesSidebar />),
  useToastManager: () => (
    <ToastProvider>
      <UsesToasts />
    </ToastProvider>
  ),
};

/** The shared fixtures and those that live next to components. */
export const allFixtures: Fixtures = Object.assign(
  {},
  fixtures,
  ...Object.values(
    import.meta.glob<Fixtures>('../components/**/*.ssr.tsx', { eager: true, import: 'fixtures' }),
  ),
);
