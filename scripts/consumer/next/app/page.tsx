// A Server Component: no 'use client' here, so the package has to carry its own.
import {
  Accordion,
  AccordionItem,
  Alert,
  Avatar,
  avatarVariants,
  Badge,
  badgeVariants,
  Button,
  buttonVariants,
  Card,
  CardTitle,
  cardVariants,
  Checkbox,
  cn,
  Divider,
  EmptyState,
  IconButton,
  iconButtonVariants,
  KeyboardKey,
  Modal,
  ModalContent,
  ModalTrigger,
  Pagination,
  ProgressBar,
  ProgressCircle,
  Select,
  Skeleton,
  Spinner,
  Switch,
  Tab,
  TableContainer,
  TableFooter,
  TableToolbar,
  Tabs,
  TabsList,
  TabsPanel,
  TextField,
  Textarea,
  ToastProvider,
  Tooltip,
} from '@lurtia/lurt';

export default function Page() {
  return (
    <ToastProvider>
      <main>
        <Button>Save</Button>
        <IconButton aria-label="Add">+</IconButton>
        <a className={cn(buttonVariants({ variant: 'outline' }), 'underline')} href="#docs">
          Docs
        </a>
        <span className={cn(badgeVariants(), cardVariants(), avatarVariants())}>classes</span>
        <span className={iconButtonVariants()}>+</span>
        <Card>
          <CardTitle>Title</CardTitle>
        </Card>
        <Badge>New</Badge>
        <Avatar initials="AL" />
        <Alert title="Saved" closeButton />
        <Accordion>
          <AccordionItem value="a" title="Question">
            Answer
          </AccordionItem>
        </Accordion>
        <Divider />
        <KeyboardKey>K</KeyboardKey>
        <Spinner />
        <Skeleton />
        <EmptyState />
        <ProgressBar aria-label="Upload" value={40} />
        <ProgressCircle aria-label="Upload" value={40} />
        <TextField label="Name" />
        <Textarea label="Bio" />
        <Select label="Country" options={[{ value: 'pl', label: 'Poland' }]} />
        <Checkbox label="Agree" />
        <Switch label="Wi-Fi" />
        <Pagination count={5} />
        <Tabs defaultValue="one">
          <TabsList>
            <Tab value="one">One</Tab>
          </TabsList>
          <TabsPanel value="one">First</TabsPanel>
        </Tabs>
        <TableContainer>
          <TableToolbar title="Members" />
          <TableFooter summary="1 of 1" />
        </TableContainer>
        <Tooltip label="Help">
          <button type="button">?</button>
        </Tooltip>
        <Modal>
          <ModalTrigger>Open dialog</ModalTrigger>
          <ModalContent title="Delete project">Body</ModalContent>
        </Modal>
      </main>
    </ToastProvider>
  );
}
