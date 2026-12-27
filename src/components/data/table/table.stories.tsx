import { Checkbox } from '@base-ui/react/checkbox';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check, ChevronLeft, ChevronRight, Ellipsis, Minus, Plus, Search } from 'lucide-react';
import { useState, type CSSProperties } from 'react';

import { cn } from '../../../lib/cn';
import { Button } from '../../forms/button/button';
import { IconButton } from '../../forms/button/icon-button';
import { Avatar, type AvatarColor } from '../avatar/avatar';
import { Badge, type BadgeTone } from '../badge/badge';
import { Table, TableBody, TableHeader } from './table';
import { TableCell, TableHead, TablePerson } from './table-cell';
import { TableContainer, TableFooter, TableToolbar } from './table-container';
import type { TableSort, TableVariant } from './table-context';
import { TableEmpty } from './table-empty';
import { TableRow } from './table-row';
import type { TableCheckboxProps } from './table-selection';
import { TableSelectionBar } from './table-selection-bar';
import { TableStackedRow } from './table-stacked-row';

// Stand-ins for the checkbox, skeleton, search field and pagination, which other
// groups build.

function renderCheckbox({ checked, indeterminate, ...props }: TableCheckboxProps) {
  return (
    <Checkbox.Root
      {...props}
      checked={checked}
      indeterminate={indeterminate}
      className="group grid size-5 shrink-0 cursor-pointer place-items-center rounded-[6px] border-2 border-line-input text-on-accent outline-hidden motion-state *:col-start-1 *:row-start-1 focus-visible:shadow-focus-accent data-checked:border-accent data-checked:bg-accent data-disabled:cursor-not-allowed data-indeterminate:border-accent data-indeterminate:bg-accent"
    >
      <span className="scale-60 opacity-0 motion-swap group-data-checked:scale-100 group-data-checked:opacity-100">
        <Check className="size-3.5" />
      </span>
      <span className="scale-60 opacity-0 motion-swap group-data-indeterminate:scale-100 group-data-indeterminate:opacity-100">
        <Minus className="size-3.5" />
      </span>
    </Checkbox.Root>
  );
}

function Bone({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <span
      aria-hidden
      style={style}
      className={cn('block h-3 animate-pulse rounded-full bg-row-hover motion-reduce:animate-none', className)}
    />
  );
}

function MoreButton({ name }: { name: string }) {
  return (
    <IconButton variant="ghost" aria-label={`Actions for ${name}`} className="text-text">
      <Ellipsis />
    </IconButton>
  );
}

function SearchField({
  value,
  onValueChange,
  className,
}: {
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}) {
  return (
    <label
      className={cn(
        'flex h-10 items-center gap-2 rounded-full bg-row px-4 text-text-muted motion-state focus-within:shadow-[inset_0_0_0_2px_var(--lurt-accent)]',
        className,
      )}
    >
      <Search aria-hidden className="size-4" />
      <input
        aria-label="Search members"
        placeholder="Search members"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-body-md text-text outline-hidden placeholder:text-text-muted"
      />
    </label>
  );
}

function Pagination() {
  const page = 'grid size-9 place-items-center rounded-full text-label-sm';
  return (
    <nav aria-label="Pages" className="flex items-center gap-1">
      <span className={cn(page, 'text-disabled-text')}>
        <ChevronLeft aria-hidden className="size-4" />
      </span>
      <span className={cn(page, 'bg-accent text-on-accent')}>1</span>
      <span className={page}>2</span>
      <span className={cn(page, 'text-disabled-text')}>…</span>
      <span className={page}>6</span>
      <span className={page}>
        <ChevronRight aria-hidden className="size-4" />
      </span>
    </nav>
  );
}

interface Member {
  id: string;
  name: string;
  color: AvatarColor;
  role: string;
  active: string;
  /** Minutes since last active, for sorting. */
  ago: number;
  status: string;
  tone: BadgeTone;
}

const members: Member[] = [
  { id: 'anna', name: 'Anna Kowalska', color: 'blue', role: 'Admin', active: 'Just now', ago: 0, status: 'Active', tone: 'success' },
  { id: 'marek', name: 'Marek Nowak', color: 'violet', role: 'Developer', active: '2 hours ago', ago: 120, status: 'Active', tone: 'success' },
  { id: 'julia', name: 'Julia Sikora', color: 'pink', role: 'Designer', active: 'Yesterday', ago: 1440, status: 'Invited', tone: 'warning' },
  { id: 'piotr', name: 'Piotr Wilk', color: 'green', role: 'Viewer', active: '3 weeks ago', ago: 30240, status: 'Away', tone: 'neutral' },
];

const columns = 'minmax(0,300fr) minmax(0,160fr) minmax(0,160fr) minmax(0,150fr) 72px';

const person = (member: Member) => (
  <TablePerson
    avatar={<Avatar size="lg" color={member.color} initials={initials(member.name)} />}
    name={member.name}
    description={`${member.id}@lurt.dev`}
  />
);

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('');

function memberRow(member: Member, props: { disabled?: boolean } = {}) {
  return (
    <TableRow key={member.id} value={member.id} label={member.name} {...props}>
      <TableCell>{person(member)}</TableCell>
      <TableCell>{member.role}</TableCell>
      <TableCell>{member.active}</TableCell>
      <TableCell>
        <Badge dot tone={member.tone}>
          {member.status}
        </Badge>
      </TableCell>
      <TableCell align="end">
        <MoreButton name={member.name} />
      </TableCell>
    </TableRow>
  );
}

const header = (sortable: boolean, loading = false) => (
  <TableHeader>
    <TableRow {...(loading ? { check: <Bone className="size-5 rounded-[6px]" /> } : {})}>
      <TableHead {...(sortable ? { column: 'name' } : {})}>Member</TableHead>
      <TableHead {...(sortable ? { column: 'role' } : {})}>Role</TableHead>
      <TableHead {...(sortable ? { column: 'ago' } : {})}>Last active</TableHead>
      <TableHead>Status</TableHead>
      <TableHead aria-label="Actions" />
    </TableRow>
  </TableHeader>
);

const skeleton = [140, 128, 116, 104].map((width, index) => (
  <TableRow key={index} check={<Bone className="size-5 rounded-[6px]" />}>
    <TableCell>
      <Bone className="size-10" />
      <span className="flex flex-col gap-2">
        <Bone style={{ width }} />
        <Bone style={{ width: 232 - width }} />
      </span>
    </TableCell>
    <TableCell>
      <Bone className="w-18" />
    </TableCell>
    <TableCell>
      <Bone className="w-22" />
    </TableCell>
    <TableCell>
      <Bone className="w-16" />
    </TableCell>
    <TableCell align="end">
      <Bone className="w-6" />
    </TableCell>
  </TableRow>
));

type State = 'rows' | 'loading' | 'error';

function MembersTable({ initialState = 'rows' }: { initialState?: State }) {
  const [list, setList] = useState(members);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>(['marek']);
  const [sort, setSort] = useState<TableSort | null>({ column: 'name', direction: 'ascending' });
  const [state, setState] = useState<State>(initialState);

  const rows = list.filter((member) => member.name.toLowerCase().includes(query.toLowerCase()));
  if (sort) {
    const column = sort.column as 'name' | 'role' | 'ago';
    const sign = sort.direction === 'ascending' ? 1 : -1;
    rows.sort((a, b) =>
      column === 'ago' ? sign * (a.ago - b.ago) : sign * a[column].localeCompare(b[column]),
    );
  }

  return (
    <div className="flex w-230.5 flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {(['rows', 'loading', 'error'] as const).map((next) => (
          <Button key={next} variant="secondary" onClick={() => setState(next)}>
            Show {next}
          </Button>
        ))}
        <Button
          variant="secondary"
          onClick={() => {
            setList(members);
            setQuery('');
          }}
        >
          Restore members
        </Button>
      </div>
      <TableContainer>
        <TableToolbar title="Members" description="People with access to this workspace.">
          <SearchField value={query} onValueChange={setQuery} className="w-70" />
          <Button size="md" leftIcon={<Plus />}>
            Invite
          </Button>
        </TableToolbar>
        <TableSelectionBar count={selected.length}>
          <Button variant="ghost" onClick={() => setSelected([])}>
            Clear
          </Button>
          <Button variant="secondary">Change role</Button>
          <Button
            variant="danger"
            onClick={() => {
              setList(list.filter((member) => !selected.includes(member.id)));
              setSelected([]);
            }}
          >
            Remove
          </Button>
        </TableSelectionBar>
        <Table
          aria-label="Members"
          columns={columns}
          sort={sort}
          onSortChange={setSort}
          renderCheckbox={renderCheckbox}
          selectedKeys={selected}
          onSelectedKeysChange={setSelected}
        >
          {header(true, state === 'loading')}
          <TableBody
            loading={state === 'loading'}
            skeleton={skeleton}
            error={
              state === 'error' ? (
                <TableEmpty
                  tone="danger"
                  title="Couldn't load members"
                  description="Check your connection and try again."
                  action={
                    <Button size="md" variant="secondary" onClick={() => setState('rows')}>
                      Try again
                    </Button>
                  }
                />
              ) : null
            }
            empty={
              <TableEmpty
                title="No members found"
                description="Try a different name or clear the search."
                action={
                  <Button
                    size="md"
                    variant="secondary"
                    onClick={() => {
                      setList(members);
                      setQuery('');
                    }}
                  >
                    Clear search
                  </Button>
                }
              />
            }
          >
            {rows.map((member) => memberRow(member))}
          </TableBody>
        </Table>
        <TableFooter summary={`Showing ${rows.length} of 24 members`}>
          <Pagination />
        </TableFooter>
      </TableContainer>
    </div>
  );
}

const meta = {
  title: 'Data/Table',
  component: Table,
  args: { variant: 'tiled' },
  argTypes: { variant: { control: 'inline-radio', options: ['tiled', 'simple'] } },
  render: ({ variant }) => <Playable variant={variant ?? 'tiled'} />,
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

const people = [
  ['Kate Moore', 'CEO', 'Active', 'kate@lurt.dev'],
  ['John Smith', 'CTO', 'Active', 'john@lurt.dev'],
  ['Sara Johnson', 'CMO', 'On leave', 'sara@lurt.dev'],
  ['Michael Brown', 'CFO', 'Active', 'michael@lurt.dev'],
];

function Playable({ variant }: { variant: TableVariant }) {
  const table = (
    <Table
      aria-label="Team"
      variant={variant}
      columns="minmax(0,300fr) minmax(0,150fr) minmax(0,150fr) minmax(0,322fr)"
    >
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Email</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {people.map((cells) => (
          <TableRow key={cells[0]}>
            {cells.map((cell) => (
              <TableCell key={cell}>{cell}</TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
  return (
    <div className="w-230.5">
      {variant === 'tiled' ? <TableContainer>{table}</TableContainer> : table}
    </div>
  );
}

export const Playground: Story = {};

export const Simple: Story = {
  render: () => (
    <div className="rounded-xl bg-surface p-6">
      <Playable variant="simple" />
    </div>
  ),
};

/** Sort, select, search, remove members and switch states. */
export const Members: Story = { render: () => <MembersTable /> };

export const Loading: Story = { render: () => <MembersTable initialState="loading" /> };

export const LoadError: Story = { render: () => <MembersTable initialState="error" /> };

export const Empty: Story = {
  render: () => (
    <TableContainer className="w-230.5">
      <Table aria-label="Members" columns={columns} renderCheckbox={renderCheckbox}>
        {header(false)}
        <TableBody
          empty={
            <TableEmpty
              title="No members found"
              description="Try a different name or clear the search."
              action={
                <Button size="md" variant="secondary">
                  Clear search
                </Button>
              }
            />
          }
        />
      </Table>
    </TableContainer>
  ),
};

const sorts = [null, 'ascending', 'descending'] as const;
const headerStates = ['default', 'hover', 'focus'] as const;

export const SortHeaderStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-matrix='hover'] button"],
      focusVisible: ["[data-matrix='focus'] button"],
    },
  },
  render: () => (
    <div className="grid w-max grid-cols-[repeat(3,160px)] gap-3 rounded-xl bg-surface p-6">
      {sorts.map((direction) =>
        headerStates.map((state) => (
          <div key={`${direction}-${state}`} data-matrix={state}>
            <Table
              aria-label={`${direction ?? 'none'} ${state}`}
              sort={direction ? { column: 'x', direction } : null}
            >
              <TableHeader>
                <TableRow>
                  <TableHead column="x">Column</TableHead>
                </TableRow>
              </TableHeader>
            </Table>
          </div>
        )),
      )}
    </div>
  ),
};

const rowStates = ['default', 'hover', 'selected', 'selected-hover', 'focus', 'disabled'] as const;

export const RowStates: Story = {
  parameters: {
    pseudo: {
      hover: ["[data-matrix*='hover'] [data-slot='table-row']"],
      focusVisible: ["[data-matrix='focus'] [data-slot='table-row']"],
    },
  },
  render: () => (
    <div className="flex w-207.5 flex-col gap-3 rounded-xl bg-surface p-6">
      {rowStates.map((state) => (
        <div key={state} data-matrix={state}>
          <Table
            aria-label={state}
            columns="300px 160px 150px 72px"
            renderCheckbox={renderCheckbox}
            selectedKeys={state.startsWith('selected') ? ['anna'] : []}
          >
            <TableBody>
              <TableRow key="anna" value="anna" disabled={state === 'disabled'}>
                <TableCell>
                  <TablePerson
                    avatar={<Avatar size="lg" initials="AK" />}
                    name="Anna Kowalska"
                    description="anna@lurt.dev"
                  />
                </TableCell>
                <TableCell>Developer</TableCell>
                <TableCell>
                  <Badge dot tone="success">
                    Active
                  </Badge>
                </TableCell>
                <TableCell align="end">
                  <MoreButton name="Anna" />
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      ))}
    </div>
  ),
};

export const Narrow: Story = {
  render: function Render() {
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState<string[]>(['marek']);
    return (
      <TableContainer className="w-90">
        <TableToolbar title="Members">
          <SearchField value={query} onValueChange={setQuery} className="w-full" />
        </TableToolbar>
        <Table
          aria-label="Members"
          renderCheckbox={renderCheckbox}
          selectedKeys={selected}
          onSelectedKeysChange={setSelected}
        >
          <TableBody empty={<TableEmpty title="No members found" />}>
            {members
              .slice(0, 3)
              .filter((member) => member.name.toLowerCase().includes(query.toLowerCase()))
              .map((member) => (
                <TableStackedRow
                  key={member.id}
                  value={member.id}
                  avatar={<Avatar size="lg" color={member.color} initials={initials(member.name)} />}
                  name={member.name}
                  description={`${member.id}@lurt.dev`}
                  actions={<MoreButton name={member.name} />}
                >
                  <Badge dot tone={member.tone}>
                    {member.status}
                  </Badge>
                  {member.role}
                </TableStackedRow>
              ))}
          </TableBody>
        </Table>
        <TableFooter>
          <Pagination />
        </TableFooter>
      </TableContainer>
    );
  },
};
