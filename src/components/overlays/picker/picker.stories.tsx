import type { Meta, StoryObj } from '@storybook/react-vite';
import { CircleCheck, CircleDashed, CircleDot, Ellipsis, UserPlus } from 'lucide-react';
import { useRef, useState } from 'react';

import { Avatar } from '../../data/avatar';
import { ColorDot } from '../../data/color-dot';
import { Button, IconButton } from '../../forms/button';
import { Picker, type PickerOption, type PickerOptions } from './picker';

const statuses: PickerOption[] = [
  { value: 'todo', label: 'To do', leading: <CircleDashed />, shortcut: '1' },
  { value: 'doing', label: 'In progress', leading: <CircleDot />, shortcut: '2' },
  { value: 'done', label: 'Done', leading: <CircleCheck />, shortcut: '3' },
];

const people: PickerOptions = [
  {
    value: 'me',
    label: 'Assign to me',
    leading: <UserPlus />,
    shortcut: 'I',
  },
  {
    label: 'Team',
    options: [
      {
        value: 'anna',
        label: 'Anna Kowalska',
        description: 'Design',
        keywords: ['anna@example.com'],
        leading: <Avatar size="xs" initials="AK" />,
      },
      {
        value: 'jan',
        label: 'Jan Nowak',
        description: 'Engineering',
        leading: <Avatar size="xs" initials="JN" />,
      },
      {
        value: 'piotr',
        label: 'Piotr Zieliński',
        unavailable: 'Not a member of this project',
        leading: <Avatar size="xs" initials="PZ" />,
      },
    ],
  },
];

const labels: PickerOption[] = [
  { value: 'bug', label: 'Bug', leading: <ColorDot color="#e5484d" /> },
  { value: 'design', label: 'Design', leading: <ColorDot color="#8e4ec6" /> },
  { value: 'docs', label: 'Docs', leading: <ColorDot color="#30a46c" /> },
];

const meta = {
  title: 'Overlays/Picker',
  component: Picker,
  args: {
    label: 'Change status',
    options: statuses,
    placement: 'bottom',
    align: 'start',
    loading: false,
    searchPlaceholder: 'Search…',
  },
  argTypes: {
    label: { control: 'text' },
    searchPlaceholder: { control: 'text' },
    loading: { control: 'boolean' },
    placement: { control: 'inline-radio', options: ['top', 'bottom', 'left', 'right'] },
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    trigger: { control: false },
    anchor: { control: false },
    container: { control: false },
    multiple: { control: false },
    value: { control: false },
    defaultValue: { control: false },
    open: { control: false },
    query: { control: false },
  },
} satisfies Meta<typeof Picker>;

export default meta;
type Story = StoryObj<typeof meta>;

function Status(args: Story['args']) {
  const [value, setValue] = useState('todo');
  const current = statuses.find((status) => status.value === value)!;
  return (
    <div className="flex h-96 items-start justify-center pt-6">
      <Picker
        {...(args?.placement && { placement: args.placement })}
        {...(args?.align && { align: args.align })}
        loading={args?.loading ?? false}
        searchPlaceholder={args?.searchPlaceholder ?? 'Search…'}
        label="Change status"
        options={statuses}
        value={value}
        onValueChange={setValue}
        trigger={
          <Button variant="secondary" size="md" leadingIcon={current.leading}>
            {current.label}
          </Button>
        }
      />
    </div>
  );
}

/** One value, opened from a button that shows it. */
export const Playground: Story = {
  render: (args) => <Status {...args} />,
};

function Assignee() {
  return (
    <div className="flex h-120 items-start justify-center pt-6">
      <Picker
        label="Assignee"
        options={people}
        footnote="Guests cannot be assigned."
        trigger={
          <IconButton variant="outline" size="md" aria-label="Assign">
            <UserPlus />
          </IconButton>
        }
      />
    </div>
  );
}

/** From an icon button, with groups, second lines, reasons and a footnote. */
export const Groups: Story = { render: () => <Assignee /> };

function Labels({ offline = false }: { offline?: boolean }) {
  const [options, setOptions] = useState(labels);
  const [value, setValue] = useState<string[]>(['bug']);
  return (
    <div className="flex h-96 items-start justify-center pt-6">
      <Picker
        multiple
        label="Labels"
        options={options}
        value={value}
        onValueChange={setValue}
        {...(offline && { createUnavailable: 'Needs a connection' })}
        onCreate={(text) => {
          setOptions((list) => [...list, { value: text, label: text }]);
          setValue((list) => [...list, text]);
        }}
        trigger={
          <Button variant="secondary" size="md">
            Labels ({value.length})
          </Button>
        }
      />
    </div>
  );
}

/** Several values, and a new one where the search finds nothing. */
export const Multiple: Story = { render: () => <Labels /> };

/** A create row that says why it cannot be used. */
export const CreateUnavailable: Story = { render: () => <Labels offline /> };

function Rows() {
  const [row, setRow] = useState<string>();
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLElement | null>(null);
  return (
    <div className="flex h-96 flex-col items-stretch gap-0.5">
      {['Write the docs', 'Fix the login', 'Ship it'].map((title) => (
        <div key={title} className="flex items-center justify-between rounded-md bg-row px-4 py-2">
          <span className="text-body-md">{title}</span>
          <IconButton
            variant="ghost"
            aria-label={`Status of ${title}`}
            onClick={(event) => {
              anchor.current = event.currentTarget.parentElement;
              setRow(title);
              setOpen(true);
            }}
          >
            <Ellipsis />
          </IconButton>
        </div>
      ))}
      <Picker
        label={`Status of ${row}`}
        options={statuses}
        open={open}
        onOpenChange={setOpen}
        anchor={anchor}
        align="end"
      />
    </div>
  );
}

/** No trigger of its own: opened with `open` and placed by `anchor`. */
export const Anchored: Story = { render: () => <Rows /> };

function Server() {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<PickerOption[]>(statuses);
  const [loading, setLoading] = useState(false);
  const timer = useRef<number>(undefined);
  return (
    <div className="flex h-96 items-start justify-center pt-6">
      <Picker
        label="Issue"
        options={found}
        filter={null}
        query={query}
        loading={loading}
        onQueryChange={(next) => {
          setQuery(next);
          setLoading(true);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => {
            setFound(
              statuses.filter((status) => status.label.toLowerCase().includes(next.toLowerCase())),
            );
            setLoading(false);
          }, 600);
        }}
        trigger={
          <Button variant="secondary" size="md">
            Link issue
          </Button>
        }
      />
    </div>
  );
}

/** A search on a server: the last results stay while the next are on the way. */
export const ServerSearch: Story = { render: () => <Server /> };
