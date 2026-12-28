import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { NativeTable, NativeTableBody, NativeTableHead } from './native-table';
import type { TableDensity, TableSort, TableVariant } from './table-context';
import { TableContainer } from './table-container';

const issues = [
  { id: 'LUR-12', title: 'Toasts cover the send button', owner: 'Anna Kowalska', points: 3 },
  { id: 'LUR-31', title: 'Sidebar forgets that it was collapsed', owner: 'Marek Nowak', points: 5 },
  { id: 'LUR-7', title: 'Export to CSV', owner: 'Julia Sikora', points: 8 },
  { id: 'LUR-44', title: 'Typo on the billing page', owner: 'Piotr Wilk', points: 1 },
];

type Issue = (typeof issues)[number];
type Column = 'title' | 'points';

function Issues({
  variant = 'tiled',
  density = 'default',
}: {
  variant?: TableVariant;
  density?: TableDensity;
}) {
  const [sort, setSort] = useState<{ column: Column; direction: TableSort['direction'] } | null>(
    null,
  );
  const [removed, setRemoved] = useState<string[]>([]);
  const rows = issues.filter((issue) => !removed.includes(issue.id));
  if (sort) {
    const sign = sort.direction === 'ascending' ? 1 : -1;
    rows.sort((a: Issue, b: Issue) =>
      sort.column === 'points'
        ? sign * (a.points - b.points)
        : sign * a.title.localeCompare(b.title),
    );
  }
  const toggle = (column: Column) =>
    setSort((now) =>
      now?.column !== column
        ? { column, direction: 'ascending' }
        : now.direction === 'ascending'
          ? { column, direction: 'descending' }
          : null,
    );
  const direction = (column: Column) => sort?.column === column && sort.direction;

  const table = (
    <NativeTable aria-label="Issues" variant={variant} density={density}>
      <thead>
        <tr>
          <NativeTableHead className="w-28">Key</NativeTableHead>
          <NativeTableHead sortDirection={direction('title')} onSort={() => toggle('title')}>
            Title
          </NativeTableHead>
          <NativeTableHead className="w-44">Owner</NativeTableHead>
          <NativeTableHead
            align="end"
            className="w-28"
            sortDirection={direction('points')}
            onSort={() => toggle('points')}
          >
            Points
          </NativeTableHead>
          <NativeTableHead className="w-28">
            <span className="sr-only">Actions</span>
          </NativeTableHead>
        </tr>
      </thead>
      <NativeTableBody>
        {rows.map((issue) => (
          <tr key={issue.id} data-issue={issue.id}>
            <td className="whitespace-nowrap">{issue.id}</td>
            <td className="text-text">{issue.title}</td>
            <td className="whitespace-nowrap">{issue.owner}</td>
            <td className="text-end tabular-nums">{issue.points}</td>
            <td className="text-end">
              <Button
                variant="ghost-danger"
                size="xs"
                aria-label={`Delete ${issue.id}`}
                onClick={() => setRemoved((now) => [...now, issue.id])}
              >
                Delete
              </Button>
            </td>
          </tr>
        ))}
      </NativeTableBody>
    </NativeTable>
  );

  return (
    <div className="flex w-230.5 max-w-full flex-col items-start gap-3">
      {variant === 'tiled' ? (
        <TableContainer>{table}</TableContainer>
      ) : (
        <div className="w-full rounded-xl bg-surface p-6">{table}</div>
      )}
      <Button variant="secondary" size="sm" onClick={() => setRemoved([])}>
        Restore
      </Button>
    </div>
  );
}

const meta = {
  title: 'Data/NativeTable',
  component: NativeTable,
  args: { variant: 'tiled', density: 'default' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['tiled', 'simple'] },
    density: { control: 'inline-radio', options: ['default', 'compact'] },
  },
  render: ({ variant = 'tiled', density = 'default' }) => (
    <Issues variant={variant} density={density} />
  ),
} satisfies Meta<typeof NativeTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Simple: Story = { args: { variant: 'simple' } };

export const Compact: Story = { args: { density: 'compact' } };

export const RowStates: Story = {
  render: ({ variant = 'tiled' }) => (
    <div className="flex w-160 max-w-full flex-col gap-6">
      {(variant === 'tiled' ? (['tiled', 'simple'] as const) : [variant]).map((look) => (
        <div key={look} className="rounded-xl bg-surface-raised p-3">
          <NativeTable variant={look}>
            <caption>Row states, {look}</caption>
            <thead>
              <tr>
                <th scope="col">State</th>
                <th scope="col">Note</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Default</th>
                <td>A row header and a cell</td>
              </tr>
              <tr data-selected>
                <th scope="row">Selected</th>
                <td>data-selected</td>
              </tr>
              <tr data-disabled aria-disabled>
                <th scope="row">Disabled</th>
                <td>data-disabled and aria-disabled</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>A cell across both columns</td>
              </tr>
            </tfoot>
          </NativeTable>
        </div>
      ))}
    </div>
  ),
};

export const Wide: Story = {
  render: () => (
    <div className="w-90 max-w-full rounded-xl bg-surface-raised p-3">
      <NativeTable>
        <caption>Deployments</caption>
        <thead>
          <tr>
            {['Environment', 'Branch', 'Commit', 'Started', 'Duration'].map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="whitespace-nowrap">Production</td>
            <td className="whitespace-nowrap">release/2026-12</td>
            <td className="font-mono">625ea34</td>
            <td className="whitespace-nowrap">28 Dec, 14:05</td>
            <td className="whitespace-nowrap">4 min 12 s</td>
          </tr>
        </tbody>
      </NativeTable>
    </div>
  ),
};
