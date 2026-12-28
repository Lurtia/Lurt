import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';

import { Button } from '../../forms/button/button';
import { Checkbox } from '../../forms/checkbox';
import { Badge } from '../badge/badge';
import { Card } from '../card/card';
import { Table, TableHeader } from '../table/table';
import { TableCell, TableHead } from '../table/table-cell';
import { TableContainer } from '../table/table-container';
import { TableRow } from '../table/table-row';
import { VirtualList, type VirtualListActions } from './virtual-list';

interface Issue {
  id: string;
  title: string;
  status: 'Todo' | 'In progress' | 'Done';
}

const verbs = ['Fix', 'Add', 'Review', 'Polish', 'Test', 'Document'];
const things = ['the sign-in form', 'dark mode', 'the export', 'search results', 'billing emails'];
const tones = { Todo: 'neutral', 'In progress': 'warning', Done: 'success' } as const;

const issue = (number: number): Issue => ({
  id: `WEB-${number}`,
  title: `${verbs[number % verbs.length]} ${things[number % things.length]}`,
  status: (['Todo', 'In progress', 'Done'] as const)[number % 3]!,
});

const issuesOf = (count: number) => Array.from({ length: count }, (_, index) => issue(index + 1));

const tile =
  'flex items-center gap-3 rounded-md bg-row px-4 py-3 text-body-sm text-text outline-hidden ' +
  'motion-tile hover:bg-row-hover focus-visible:shadow-focus-accent ' +
  'forced-colors:[outline:1px_solid_CanvasText] forced-colors:[outline-offset:-1px] ' +
  'forced-colors:focus-visible:[outline:2px_solid_Highlight]';

function Line({ issue }: { issue: Issue }) {
  return (
    <>
      <span className="w-20 shrink-0 text-text-muted tabular-nums">{issue.id}</span>
      <span className="min-w-0 flex-1 truncate">{issue.title}</span>
      <Badge tone={tones[issue.status]}>{issue.status}</Badge>
    </>
  );
}

const meta = {
  title: 'Data/VirtualList',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: function Playground() {
    const [items] = useState(() => issuesOf(10_000));
    const [opened, setOpened] = useState('');
    return (
      <div className="flex w-140 max-w-full flex-col gap-3">
        <VirtualList
          aria-label="Issues"
          className="h-100"
          items={items}
          getKey={(item) => item.id}
          onAction={(item) => setOpened(item.id)}
          renderItem={(item, row) => (
            <div {...row} className={tile}>
              <Line issue={item} />
            </div>
          )}
        />
        <p role="status" className="text-body-sm text-text-muted">
          {opened ? `Opened ${opened}` : 'Press Enter on a row to open it'}
        </p>
      </div>
    );
  },
};

const columns = '7rem minmax(12rem,1fr) 9rem';

export const TableRows: Story = {
  render: function TableRows() {
    const [items] = useState(() => issuesOf(2000));
    const [selected, setSelected] = useState<string[]>([]);
    const all = selected.length === items.length;
    return (
      <TableContainer className="w-160 max-w-full">
        <VirtualList
          role="rowgroup"
          className="h-110"
          estimateSize={68}
          items={items}
          getKey={(item) => item.id}
          render={
            <Table
              aria-label="Issues"
              aria-rowcount={items.length + 1}
              columns={columns}
              selectedKeys={selected}
              onSelectedKeysChange={setSelected}
              renderCheckbox={(props) => <Checkbox size="md" {...props} />}
            />
          }
          header={
            <TableHeader>
              <TableRow
                aria-rowindex={1}
                // The table's own checkbox only knows the rows that are drawn.
                check={
                  <Checkbox
                    size="md"
                    aria-label="Select all issues"
                    checked={all}
                    indeterminate={!all && selected.length > 0}
                    onCheckedChange={(checked) =>
                      setSelected(checked ? items.map((item) => item.id) : [])
                    }
                  />
                }
              >
                <TableHead>Key</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
          }
          renderItem={(item, row) => (
            <TableRow {...row} value={item.id} label={item.id} onClick={() => {}}>
              <TableCell>{item.id}</TableCell>
              <TableCell>{item.title}</TableCell>
              <TableCell>
                <Badge tone={tones[item.status]}>{item.status}</Badge>
              </TableCell>
            </TableRow>
          )}
        />
      </TableContainer>
    );
  },
};

const notes = [
  '',
  'Since the last release the button stays busy after a failed attempt.',
  'Reported twice this week. Happens on small screens only, after turning the phone, when the keyboard is open.',
];

export const BoardColumn: Story = {
  render: function BoardColumn() {
    const [items] = useState(() => issuesOf(400));
    return (
      <section className="flex w-72 max-w-full flex-col gap-3 rounded-2xl bg-surface-inset p-3">
        <h3 id="column" className="ps-1 text-body-sm-medium text-text">
          In progress
        </h3>
        <VirtualList
          aria-labelledby="column"
          className="h-110"
          gap={8}
          estimateSize={104}
          items={items}
          getKey={(item) => item.id}
          onAction={() => {}}
          renderItem={(item, row) => (
            <Card
              {...row}
              className="gap-2 p-4 outline-hidden motion-tile focus-visible:shadow-focus-accent forced-colors:[outline:1px_solid_CanvasText] forced-colors:focus-visible:[outline:2px_solid_Highlight]"
            >
              <span className="text-body-xs text-text-muted">{item.id}</span>
              <span className="text-body-sm-medium text-text">{item.title}</span>
              {notes[Number(item.id.slice(4)) % 3] ? (
                <span className="text-body-xs text-text-muted">
                  {notes[Number(item.id.slice(4)) % 3]}
                </span>
              ) : null}
            </Card>
          )}
        />
      </section>
    );
  },
};

type Entry = { key: string; heading: string } | { key: string; issue: Issue };

export const Groups: Story = {
  render: function Groups() {
    const [items] = useState<Entry[]>(() =>
      (['Todo', 'In progress', 'Done'] as const).flatMap((status) => [
        { key: status, heading: status },
        ...issuesOf(300)
          .filter((each) => each.status === status)
          .map((each) => ({ key: each.id, issue: each })),
      ]),
    );
    const actions = useRef<VirtualListActions>(null);
    return (
      <div className="flex w-140 max-w-full flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {(['Todo', 'In progress', 'Done'] as const).map((status) => (
            <Button
              key={status}
              size="md"
              variant="secondary"
              onClick={() =>
                actions.current?.scrollToIndex(
                  items.findIndex((item) => item.key === status),
                  { align: 'start' },
                )
              }
            >
              {status}
            </Button>
          ))}
        </div>
        <VirtualList
          actionsRef={actions}
          aria-label="Issues by status"
          className="h-100"
          items={items}
          getKey={(item) => item.key}
          isItemFocusable={(item) => 'issue' in item}
          estimateSize={(item) => ('issue' in item ? 48 : 36)}
          renderItem={(item, row) =>
            'issue' in item ? (
              <div {...row} className={tile}>
                <Line issue={item.issue} />
              </div>
            ) : (
              <div {...row} className="px-4 pt-4 pb-1 text-body-sm-medium text-text-muted">
                {item.heading}
              </div>
            )
          }
        />
      </div>
    );
  },
};

export const Empty: Story = {
  render: () => (
    <VirtualList
      aria-label="Issues"
      className="h-40 w-140 max-w-full"
      items={[] as Issue[]}
      getKey={(item) => item.id}
      empty={<p className="p-6 text-center text-body-sm text-text-muted">No issues</p>}
      renderItem={(item, row) => <div {...row}>{item.title}</div>}
    />
  ),
};

export const ChangingData: Story = {
  render: function ChangingData() {
    const [items, setItems] = useState(() => issuesOf(30));
    const [open, setOpen] = useState<string[]>([]);
    const [next, setNext] = useState(31);
    const actions = [
      [
        'Add',
        () => {
          setItems((all) => [...all.slice(0, 2), issue(next), ...all.slice(2)]);
          setNext(next + 1);
        },
      ],
      [
        'Add on top',
        () => {
          setItems((all) => [issue(next), ...all]);
          setNext(next + 1);
        },
      ],
      ['Remove', () => setItems((all) => all.filter((_, index) => index !== 1))],
      ['Swap', () => setItems((all) => [all[3]!, all[1]!, all[2]!, all[0]!, ...all.slice(4)])],
      ['Sort', () => setItems((all) => [...all].sort((a, b) => a.title.localeCompare(b.title)))],
      ['Grow', () => setOpen((all) => (all.length ? [] : ['WEB-2']))],
      ['Clear', () => setItems((all) => (all.length ? [] : issuesOf(30)))],
    ] as const;
    return (
      <div className="flex w-140 max-w-full flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {actions.map(([name, run]) => (
            <Button key={name} size="md" variant="secondary" onClick={run}>
              {name}
            </Button>
          ))}
        </div>
        <VirtualList
          aria-label="Issues"
          className="max-h-100"
          items={items.map((item) =>
            open.includes(item.id) ? { ...item, note: notes[2]! } : { ...item, note: '' },
          )}
          getKey={(item) => item.id}
          empty={<p className="p-6 text-center text-body-sm text-text-muted">No issues</p>}
          renderItem={(item, row) => (
            <div {...row} className={`${tile} flex-wrap`}>
              <Line issue={item} />
              {item.note ? <p className="w-full text-text-muted">{item.note}</p> : null}
            </div>
          )}
        />
      </div>
    );
  },
};
