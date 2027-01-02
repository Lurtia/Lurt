import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Archive,
  File,
  FileText,
  Folder,
  Image,
  Moon,
  Plus,
  Upload,
  User,
  UserPlus,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Button } from '../../forms/button';
import { TextField } from '../../forms/text-field';
import { Modal, ModalClose, ModalContent, ModalTrigger } from '../modal';
import {
  CommandPalette,
  type CommandPaletteCommands,
  type CommandPaletteProps,
  type CommandPaletteStep,
} from './command-palette';

const invite = { value: 'invite', label: 'Invite people', icon: <UserPlus /> };

const actions = [
  { value: 'new', label: 'New project', icon: <Plus />, shortcut: '⌘N', keywords: ['create'] },
  { value: 'upload', label: 'Upload file', icon: <Upload />, shortcut: '⌘U' },
  { value: 'dark', label: 'Toggle dark mode', icon: <Moon />, shortcut: '⌘D', keywords: ['theme'] },
];

/** As the palette is drawn before anything is typed. */
const commands: CommandPaletteCommands = [
  {
    label: 'Recent',
    commands: [{ value: 'design', label: 'Design system', icon: <Folder /> }, invite],
  },
  { label: 'Actions', commands: actions },
];

const found: CommandPaletteCommands = [
  {
    label: 'Projects',
    commands: [
      { value: 'roadmap', label: 'Roadmap 2027', icon: <Folder /> },
      { value: 'road-trip', label: 'Road trip budget', icon: <Folder /> },
    ],
  },
  {
    label: 'Files',
    commands: [
      { value: 'pdf', label: 'Roadmap.pdf', icon: <FileText /> },
      { value: 'cover', label: 'roadshow-cover.png', icon: <Image /> },
    ],
  },
];

const everything: CommandPaletteCommands = [...commands, ...found];

const many: CommandPaletteCommands = Array.from({ length: 6 }, (_, group) => ({
  label: `Folder ${group + 1}`,
  commands: Array.from({ length: 50 }, (_, index) => ({
    value: `file-${group}-${index}`,
    label: `File ${group * 50 + index + 1}`,
    icon: <File />,
  })),
}));

const meta = {
  title: 'Overlays/Command palette',
  component: CommandPalette,
  // Most stories open it at once, which a docs page would do all together.
  tags: ['!autodocs'],
  args: {
    commands,
    label: 'Command palette',
    placeholder: 'Type a command or search…',
    loading: false,
    hotkey: 'mod+k',
  },
  argTypes: {
    label: { control: 'text' },
    placeholder: { control: 'text' },
    loading: { control: 'boolean' },
    hotkey: { control: 'text' },
    query: { control: false },
    open: { control: false },
    defaultOpen: { control: 'boolean' },
    defaultQuery: { control: 'text' },
  },
} satisfies Meta<typeof CommandPalette>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A page to open it over, which says what was run. */
function Page({ children, ...props }: CommandPaletteProps & { children?: ReactNode }) {
  const [ran, setRan] = useState<string[]>([]);
  return (
    <div className="flex min-h-90 flex-col items-start gap-4">
      <CommandPalette
        trigger={<Button size="md">Search</Button>}
        {...props}
        onSelect={(command) => {
          setRan((list) => [...list, command.label]);
          props.onSelect?.(command);
        }}
      />
      <TextField aria-label="Note" placeholder="Press ⌘K from here" />
      <p data-testid="ran" data-count={ran.length} className="text-body-sm text-text-muted">
        {ran.length ? `Ran: ${ran.at(-1)}` : 'Press ⌘K or Ctrl+K.'}
      </p>
      {children}
    </div>
  );
}

/** ⌘K or Ctrl+K, or the button. */
export const Playground: Story = {
  args: { commands: everything },
  render: (args) => <Page {...args} />,
};

/** The Figma "Default" state. */
export const Default: Story = {
  args: { defaultOpen: true },
  render: (args) => <Page {...args} />,
};

/** The Figma "Search" state. */
export const Search: Story = {
  args: { commands: found, defaultOpen: true, defaultQuery: 'road' },
  render: (args) => <Page {...args} />,
};

/** The Figma "No results" state. */
export const NoResults: Story = {
  args: { defaultOpen: true, defaultQuery: 'zzz' },
  render: (args) => <Page {...args} />,
};

/** The Figma "Loading" state: the last results stay while the next are on the way. */
export const Loading: Story = {
  args: { commands: found, defaultOpen: true, defaultQuery: 'road', loading: true },
  render: (args) => <Page {...args} />,
};

/** Results from a server, which takes a moment over each search. */
export const ServerSearch: Story = {
  args: { commands: found },
  render: function Render(args) {
    const [query, setQuery] = useState('');
    const [answer, setAnswer] = useState({ query: '', commands: found });
    const loading = query !== answer.query;

    useEffect(() => {
      if (!loading) return;
      const timer = setTimeout(() => {
        const text = query.trim().toLowerCase();
        setAnswer({
          query,
          commands: found
            .map((group) =>
              'commands' in group
                ? {
                    ...group,
                    commands: group.commands.filter((command) =>
                      command.label.toLowerCase().includes(text),
                    ),
                  }
                : group,
            )
            .filter((group) => !('commands' in group) || group.commands.length > 0),
        });
      }, 800);
      return () => clearTimeout(timer);
    }, [query, loading]);

    return (
      <Page
        {...args}
        commands={answer.commands}
        loading={loading}
        filter={null}
        query={query}
        onQueryChange={setQuery}
      />
    );
  },
};

/** "Recent" is there until something is typed: the app decides what to pass. */
export const RecentWhileEmpty: Story = {
  render: function Render(args) {
    const [query, setQuery] = useState('');
    return (
      <Page
        {...args}
        query={query}
        onQueryChange={setQuery}
        commands={query.trim() ? everything.slice(1) : commands}
      />
    );
  },
};

/** Three hundred commands: the list scrolls, the search field and the footer stay. */
export const LongList: Story = {
  args: { commands: many },
  render: (args) => <Page {...args} />,
};

/** Long words, a long heading, a disabled command and one found by a keyword. */
export const LongContent: Story = {
  args: {
    defaultOpen: true,
    commands: [
      {
        label:
          'A heading that says a great deal more than a heading usually has any need to say here',
        commands: [
          {
            value: 'long',
            label:
              'Move every file of the quarterly planning folder into the archive and tell the team',
            icon: <Folder />,
            shortcut: '⇧⌘M',
          },
          {
            value: 'word',
            label: 'Donaudampfschifffahrtsgesellschaftskapitaensmuetzenhalterung',
            icon: <File />,
          },
          { value: 'off', label: 'Delete workspace', shortcut: '⌘⌫', disabled: true },
          { value: 'bare', label: 'No icon and no shortcut', keywords: ['plain'] },
        ],
      },
    ],
  },
  render: (args) => <Page {...args} />,
};

/** Commands that open a dialog, keep the palette open, or change the list. */
export const Behaviours: Story = {
  render: function Render(args) {
    const [creating, setCreating] = useState(false);
    const [pinned, setPinned] = useState<string[]>([]);
    return (
      <Page
        {...args}
        commands={[
          {
            value: 'new',
            label: 'New project',
            icon: <Plus />,
            onSelect: () => setCreating(true),
          },
          {
            value: 'pin',
            label: 'Pin this page',
            icon: <File />,
            closeOnSelect: false,
            onSelect: () => setPinned((list) => [...list, `Pinned page ${list.length + 1}`]),
          },
          ...pinned.map((label) => ({ value: label, label, icon: <Folder /> })),
        ]}
      >
        <Modal open={creating} onOpenChange={setCreating} variant="form">
          <ModalContent
            title="New project"
            actions={<ModalClose render={<Button size="md" />}>Create</ModalClose>}
          >
            <TextField size="md" label="Name" />
          </ModalContent>
        </Modal>
      </Page>
    );
  },
};

/** Inside a modal: Escape closes the palette only, and ⌘K leaves the modal be. */
export const InModal: Story = {
  render: (args) => (
    <Modal>
      <ModalTrigger render={<Button variant="secondary" size="md" />}>Open a modal</ModalTrigger>
      <ModalContent title="Settings">
        <TextField size="md" label="Name" />
        <CommandPalette
          {...args}
          hotkey={false}
          trigger={<Button size="md">Search from the modal</Button>}
        />
      </ModalContent>
    </Modal>
  ),
};

const people = [
  { value: 'anna', label: 'Anna Kowalska', description: 'anna@example.com', icon: <User /> },
  { value: 'jan', label: 'Jan Nowak', description: 'jan@example.com', icon: <User /> },
  {
    value: 'piotr',
    label: 'Piotr Zieliński',
    unavailable: 'Not a member of this team',
    icon: <User />,
  },
];

const stepCommands: CommandPaletteCommands = [
  {
    label: 'Issue',
    commands: [
      { value: 'assign', label: 'Assign to…', icon: <UserPlus />, step: 'people' },
      {
        value: 'move',
        label: 'Move to project…',
        icon: <Folder />,
        step: 'projects',
      },
      {
        value: 'new',
        label: 'New issue',
        description: 'In the current team',
        icon: <Plus />,
        shortcut: 'C',
      },
      {
        value: 'archive',
        label: 'Archive issue',
        icon: <Archive />,
        unavailable: 'Needs a connection',
      },
    ],
  },
];

const paletteSteps: CommandPaletteStep[] = [
  { value: 'people', label: 'Assign', placeholder: 'Find a person…', commands: people },
  { value: 'projects', label: 'Move', placeholder: 'Find a project…', commands: found },
];

/**
 * Commands that lead to a list of their own, with a line under them or the
 * reason they cannot be run.
 */
export const Steps: Story = {
  args: { commands: stepCommands, steps: paletteSteps },
  render: (args) => <Page {...args} />,
};

const issues: CommandPaletteCommands = [
  {
    label: 'Issues',
    commands: [
      { value: 'web-42', identifier: 'WEB-42', label: 'Sign-in forgets the page you came from' },
      {
        value: 'web-7',
        identifier: 'WEB-7',
        label: 'Export to CSV',
        description: 'Waiting for a review',
      },
      { value: 'api-128', identifier: 'API-128', label: 'Rate limit answers with a 500' },
    ],
  },
  { label: 'Actions', commands: actions },
];

/** An ID before the label, such as an issue key, which the search finds too. */
export const TitleHeadings: Story = {
  args: { defaultOpen: true, groupLabelVariant: 'title', dividers: true },
  render: (args) => <Page {...args} />,
};

export const Identifiers: Story = {
  args: { commands: issues },
  render: (args) => <Page {...args} />,
};

/**
 * What the app does once the palette is gone, such as moving focus on, goes in
 * `onOpenChangeComplete`.
 */
export const AfterClose: Story = {
  render: function Render(args) {
    const note = useRef<HTMLInputElement>(null);
    const write = useRef(false);
    return (
      <div className="flex min-h-90 flex-col items-start gap-4">
        <CommandPalette
          {...args}
          trigger={<Button size="md">Search</Button>}
          commands={[
            { value: 'write', label: 'Write a note', onSelect: () => (write.current = true) },
          ]}
          onOpenChangeComplete={(open) => {
            if (open || !write.current) return;
            write.current = false;
            note.current?.focus();
          }}
        />
        <TextField ref={note} aria-label="Note" />
      </div>
    );
  },
};
