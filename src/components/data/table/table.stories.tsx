import type { Meta, StoryObj } from '@storybook/react-vite';
import { Ellipsis, Plus, Search } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { IconButton } from '../../forms/button/icon-button';
import { Checkbox } from '../../forms/checkbox';
import { TextField } from '../../forms/text-field';
import { Skeleton } from '../../feedback/skeleton';
import { Pagination } from '../../navigation/pagination';
import { Segment, SegmentedControl } from '../../navigation/segmented-control';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '../../overlays/menu';
import { Modal, ModalClose, ModalContent } from '../../overlays/modal';
import { Accordion, AccordionItem } from '../accordion';
import { Avatar, type AvatarColor } from '../avatar/avatar';
import { Badge, type BadgeTone } from '../badge/badge';
import { Table, TableBody, TableHeader } from './table';
import { TableCell, TableHead, TablePerson } from './table-cell';
import { TableContainer, TableFooter, TableToolbar } from './table-container';
import type { TableDensity, TableSort, TableVariant } from './table-context';
import { NativeTable, NativeTableBody, NativeTableHead } from './native-table';
import { TableEmpty } from './table-empty';
import { TableRow } from './table-row';
import type { TableCheckboxProps } from './table-selection';
import { TableSelectionBar } from './table-selection-bar';
import { TableStackedRow } from './table-stacked-row';

function renderCheckbox(props: TableCheckboxProps) {
  return <Checkbox size="md" {...props} />;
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
    <TextField
      size="md"
      aria-label="Search members"
      placeholder="Search members"
      leadingIcon={<Search />}
      value={value}
      onValueChange={onValueChange}
      {...(className ? { className } : {})}
    />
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
    <TableRow
      key={member.id}
      value={member.id}
      label={member.name}
      data-member={member.id}
      {...props}
    >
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
    <TableRow {...(loading ? { check: <Skeleton className="size-5 rounded-[6px]" /> } : {})}>
      <TableHead {...(sortable ? { column: 'name' } : {})}>Member</TableHead>
      <TableHead {...(sortable ? { column: 'role' } : {})}>Role</TableHead>
      <TableHead {...(sortable ? { column: 'ago' } : {})}>Last active</TableHead>
      <TableHead>Status</TableHead>
      <TableHead>
        <span className="sr-only">Actions</span>
      </TableHead>
    </TableRow>
  </TableHeader>
);

const skeleton = [140, 128, 116, 104].map((width, index) => (
  <TableRow key={index} check={<Skeleton className="size-5 rounded-[6px]" />}>
    <TableCell>
      <Skeleton shape="circle" className="size-10" />
      <span className="flex flex-col gap-2">
        <Skeleton style={{ width }} />
        <Skeleton style={{ width: 232 - width }} />
      </span>
    </TableCell>
    <TableCell>
      <Skeleton className="w-18" />
    </TableCell>
    <TableCell>
      <Skeleton className="w-22" />
    </TableCell>
    <TableCell>
      <Skeleton className="w-16" />
    </TableCell>
    <TableCell align="end">
      <Skeleton className="w-6" />
    </TableCell>
  </TableRow>
));

type State = 'rows' | 'loading' | 'error';

function MembersTable({
  initialState = 'rows',
  variant = 'tiled',
}: {
  initialState?: State;
  variant?: TableVariant;
}) {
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
    <div className="flex w-230.5 max-w-full flex-col gap-4">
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
          <Button size="md" leadingIcon={<Plus />}>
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
          variant={variant}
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
          <Pagination count={6} />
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

function Playable({ variant, density }: { variant: TableVariant; density?: TableDensity }) {
  const table = (
    <Table
      aria-label="Team"
      variant={variant}
      {...(density ? { density } : {})}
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
    <div className="w-230.5 max-w-full">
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

/** Lower rows for long lists, such as issues. */
export const Compact: Story = {
  render: function Render({ variant }) {
    const [compact, setCompact] = useState(true);
    return (
      <div className="flex flex-col items-start gap-3">
        <Button variant="secondary" aria-pressed={compact} onClick={() => setCompact(!compact)}>
          Compact rows
        </Button>
        <Playable variant={variant ?? 'tiled'} density={compact ? 'compact' : 'default'} />
      </div>
    );
  },
};

/** Sort, select, search, remove members and switch states. */
export const Members: Story = {
  render: ({ variant }) => <MembersTable variant={variant ?? 'tiled'} />,
};

export const Loading: Story = { render: () => <MembersTable initialState="loading" /> };

export const LoadError: Story = { render: () => <MembersTable initialState="error" /> };

export const Empty: Story = {
  render: () => (
    <TableContainer className="w-230.5 max-w-full">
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
    <div className="flex w-207.5 max-w-full flex-col gap-3 rounded-xl bg-surface p-6">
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
      <TableContainer className="w-90 max-w-full">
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
          <Pagination count={6} />
        </TableFooter>
      </TableContainer>
    );
  },
};

/** A row with `onClick` is a Tab stop and answers Enter and Space. */
export const ClickableRows: Story = {
  render: function Render() {
    const [opened, setOpened] = useState('nothing');
    return (
      <div className="flex w-230.5 max-w-full flex-col gap-3">
        <TableContainer>
          <Table aria-label="Projects" columns="minmax(0,1fr) minmax(0,160px) 72px">
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>
        <span className="sr-only">Actions</span>
      </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.slice(0, 3).map((member) => (
                <TableRow
                  key={member.id}
                  disabled={member.id === 'julia'}
                  onClick={() => setOpened(member.name)}
                >
                  <TableCell>{member.role} handbook</TableCell>
                  <TableCell>{member.name}</TableCell>
                  <TableCell align="end">
                    <MoreButton name={member.name} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <p className="text-body-sm text-text-muted">Opened: {opened}</p>
      </div>
    );
  },
};

const wide = (label: string, className?: string) => (
  <Table aria-label={label} columns="200px 200px 200px" {...(className ? { className } : {})}>
    <TableHeader>
      <TableRow>
        <TableHead>Name</TableHead>
        <TableHead>Role</TableHead>
        <TableHead>Status</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow key="kate">
        <TableCell>Kate Moore</TableCell>
        <TableCell>CEO</TableCell>
        <TableCell>Active</TableCell>
      </TableRow>
    </TableBody>
  </Table>
);

/** Columns wider than the box, in parents that do not stretch their children. */
export const Unstretched: Story = {
  render: () => (
    <div className="flex w-80 max-w-full flex-col gap-4">
      <div className="flex flex-col items-start">{wide('In a column')}</div>
      <div className="flex flex-col items-center">{wide('Centred')}</div>
      <div className="grid grid-cols-1 justify-items-start">{wide('In a grid')}</div>
      <div className="flex">{wide('In a row')}</div>
      <div className="flex flex-col items-start">{wide('With a width of its own', 'w-60')}</div>
    </div>
  ),
};

/** What can change under a table's feet: selecting, the summary, the empty state. */
export const Changes: Story = {
  render: function Render() {
    const [selecting, setSelecting] = useState(false);
    const [selected, setSelected] = useState<string[]>([]);
    const [found, setFound] = useState<number>();
    const [query, setQuery] = useState('');
    const list = query ? [] : members.slice(0, 3);
    return (
      <div className="flex w-230.5 max-w-full flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setSelecting(!selecting);
              setSelected([]);
            }}
          >
            {selecting ? 'Done' : 'Select'}
          </Button>
          <Button variant="secondary" onClick={() => setFound((found ?? 23) + 1)}>
            Load
          </Button>
          <Button variant="secondary" onClick={() => setQuery(`${query}z`)}>
            Search
          </Button>
          <Button variant="secondary" onClick={() => setQuery('')}>
            Reset
          </Button>
        </div>
        <TableContainer>
          <Table
            aria-label="Members"
            columns="minmax(0,1fr) minmax(0,160px)"
            selectedKeys={selected}
            onSelectedKeysChange={setSelected}
            {...(selecting ? { renderCheckbox } : {})}
          >
            <TableHeader>
              <TableRow>
                <TableHead column="name">Member</TableHead>
                <TableHead>Role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody
              empty={
                <TableEmpty
                  title="No members found"
                  description={
                    query.length > 1
                      ? `Nobody is called "${query}". Check the spelling, try a shorter name, or clear the search to see all 24 members again.`
                      : 'Try a different name.'
                  }
                  {...(query.length > 1
                    ? {
                        action: (
                          <Button size="md" variant="secondary" onClick={() => setQuery('')}>
                            Clear search
                          </Button>
                        ),
                      }
                    : {})}
                />
              }
            >
              {list.map((member) => (
                <TableRow key={member.id} value={member.id} label={member.name}>
                  <TableCell>{person(member)}</TableCell>
                  <TableCell>{member.role}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TableFooter
            {...(found === undefined
              ? {}
              : {
                  summary: (
                    <>
                      Showing 3 of <strong>{found}</strong> members
                    </>
                  ),
                })}
          >
            <Pagination count={6} />
          </TableFooter>
        </TableContainer>
      </div>
    );
  },
};

/** A column of numbers, its header at the end too. */
export const EndAligned: Story = {
  render: () => (
    <TableContainer className="w-120 max-w-full">
      <Table aria-label="Plans">
        <TableHeader>
          <TableRow>
            <TableHead column="plan">Plan</TableHead>
            <TableHead column="seats" align="end">
              Seats
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow key="team">
            <TableCell>Team</TableCell>
            <TableCell align="end">12</TableCell>
          </TableRow>
          <TableRow key="company">
            <TableCell>Company</TableCell>
            <TableCell align="end">140</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  ),
};

/** Rows removed from their own menu or after a question: focus moves to the next one. */
export const RowActions: Story = {
  render: function Render() {
    const [list, setList] = useState(members);
    const [asked, setAsked] = useState<Member | null>(null);
    const remove = (id: string) => setList((all) => all.filter((member) => member.id !== id));
    return (
      <TableContainer className="w-230.5 max-w-full">
        <Table aria-label="Members" columns="minmax(0,1fr) 72px">
          <TableBody empty={<TableEmpty title="No members left" />}>
            {list.map((member) => (
              <TableRow key={member.id} data-member={member.id}>
                <TableCell>{person(member)}</TableCell>
                <TableCell align="end">
                  <Menu>
                    <MenuTrigger
                      render={
                        <IconButton
                          variant="ghost"
                          aria-label={`Actions for ${member.name}`}
                          className="text-text"
                        >
                          <Ellipsis />
                        </IconButton>
                      }
                    />
                    <MenuContent align="end">
                      <MenuItem onClick={() => remove(member.id)}>Remove</MenuItem>
                      <MenuItem onClick={() => setAsked(member)}>Remove, but ask</MenuItem>
                    </MenuContent>
                  </Menu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Modal variant="danger" open={asked !== null} onOpenChange={() => setAsked(null)}>
          <ModalContent
            title={`Remove ${asked?.name ?? 'member'}?`}
            actions={
              <ModalClose
                render={<Button variant="danger" size="md" />}
                onClick={() => asked && remove(asked.id)}
              >
                Remove
              </ModalClose>
            }
          />
        </Modal>
      </TableContainer>
    );
  },
};

const long = 'Aleksandra-Konstancja Brzęczyszczykiewicz-Wiśniowiecka of the Department of Very Long Names';

/** Long words and texts, missing parts and empty values. */
export const LongContent: Story = {
  render: () => (
    <TableContainer className="w-230.5 max-w-full">
      <TableToolbar title={long} description={long} />
      <TableSelectionBar count={1234} formatCount={(count) => `${count} selected, ${long}`} />
      <Table aria-label="Members" renderCheckbox={renderCheckbox} selectedKeys={['long']}>
        <TableHeader>
          <TableRow>
            <TableHead column="name">{long}</TableHead>
            <TableHead>Pneumonoultramicroscopicsilicovolcanoconiosis</TableHead>
            <TableHead>
        <span className="sr-only">Actions</span>
      </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow key="long" value="long" label={long}>
            <TableCell>
              <TablePerson
                avatar={<Avatar size="lg" initials="AB" />}
                name={long}
                description="aleksandra.konstancja.brzeczyszczykiewicz@a-very-long-domain.example"
              />
            </TableCell>
            <TableCell>https://example.com/a/very/long/path/without/a/single/space/in/it</TableCell>
            <TableCell align="end">
              <MoreButton name={long} />
            </TableCell>
          </TableRow>
          <TableRow key="empty" value="empty" label="Unnamed">
            <TableCell>
              <TablePerson name="" />
            </TableCell>
            <TableCell>{''}</TableCell>
            <TableCell />
          </TableRow>
        </TableBody>
      </Table>
      <TableFooter summary={long} />
    </TableContainer>
  ),
};

/** Hundreds of rows. */
export const ManyRows: Story = {
  render: () => (
    <TableContainer className="w-230.5 max-w-full">
      <Table aria-label="Log" renderCheckbox={renderCheckbox}>
        <TableHeader>
          <TableRow>
            <TableHead>Event</TableHead>
            <TableHead>Number</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 300 }, (_, index) => (
            <TableRow key={index} value={String(index)} label={`event ${index + 1}`}>
              <TableCell>Signed in</TableCell>
              <TableCell>{index + 1}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  ),
};

/**
 * A segmented control, an accordion and tables put straight on
 * `surface-inset`. In the dark their fill is that colour: the `row-edge` token
 * keeps them apart from it.
 */
export const OnSurfaceInset: Story = {
  render: () => (
    <div data-testid="inset" className="flex w-160 max-w-full flex-col gap-6 bg-surface-inset p-6">
      <SegmentedControl aria-label="Period" defaultValue="week">
        <Segment value="day">Day</Segment>
        <Segment value="week">Week</Segment>
        <Segment value="month">Month</Segment>
      </SegmentedControl>
      <Accordion aria-label="Questions" defaultValue={['seats']}>
        <AccordionItem value="seats" title="How are seats counted?">
          Every member with access counts as one.
        </AccordionItem>
        <AccordionItem value="plan" title="Can I change my plan?">
          At any time.
        </AccordionItem>
      </Accordion>
      {(['tiled', 'simple'] as const).map((variant) => (
        <Table key={variant} aria-label={`Seats, ${variant}`} variant={variant} density="compact">
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.slice(0, 3).map((member, index) => (
              <TableRow key={member.id} selected={index === 1}>
                <TableCell>{member.name}</TableCell>
                <TableCell>{member.role}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ))}
      <NativeTable aria-label="Seats, native" density="compact">
        <thead>
          <tr>
            <NativeTableHead>Name</NativeTableHead>
            <NativeTableHead>Role</NativeTableHead>
          </tr>
        </thead>
        <NativeTableBody>
          {members.slice(0, 3).map((member) => (
            <tr key={member.id}>
              <th scope="row">{member.name}</th>
              <td>{member.role}</td>
            </tr>
          ))}
        </NativeTableBody>
      </NativeTable>
    </div>
  ),
};
