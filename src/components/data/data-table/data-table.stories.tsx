import type { Meta, StoryObj } from '@storybook/react-vite';
import { Ellipsis, Plus } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../forms/button/button';
import { IconButton } from '../../forms/button/icon-button';
import { Badge } from '../badge/badge';
import { DataTable, type DataTableColumn, type DataTableProps } from './data-table';

interface Invoice {
  id: string;
  customer: string;
  status: 'Paid' | 'Open' | 'Overdue';
  method: string;
  amount: number;
}

const names = [
  'Anna Kowalska',
  'Marek Nowak',
  'Julia Sikora',
  'Piotr Wilk',
  'Kate Moore',
  'John Smith',
  'Sara Johnson',
  'Michael Brown',
];

const invoices: Invoice[] = Array.from({ length: 34 }, (_, index) => ({
  id: `INV-${String(1001 + index)}`,
  customer: names[index % names.length]!,
  status: (['Paid', 'Open', 'Paid', 'Overdue'] as const)[index % 4]!,
  method: (['Card', 'Transfer', 'Cash'] as const)[index % 3]!,
  amount: ((index * 137) % 900) + 100,
}));

const tones = { Paid: 'success', Open: 'warning', Overdue: 'danger' } as const;

const columns: DataTableColumn<Invoice>[] = [
  { id: 'customer', header: 'Customer', value: (row) => row.customer, sortable: true },
  { id: 'id', header: 'Invoice', value: (row) => row.id, sortable: true },
  {
    id: 'status',
    header: 'Status',
    value: (row) => row.status,
    cell: (row) => (
      <Badge dot tone={tones[row.status]}>
        {row.status}
      </Badge>
    ),
    filter: true,
  },
  { id: 'method', header: 'Method', value: (row) => row.method, filter: true },
  {
    id: 'amount',
    header: 'Amount',
    value: (row) => row.amount,
    cell: (row) => `$${row.amount}`,
    sortable: true,
    searchable: false,
    align: 'end',
  },
];

const more = (row: Invoice) => (
  <IconButton variant="ghost" aria-label={`Actions for ${row.id}`} className="text-text">
    <Ellipsis />
  </IconButton>
);

function Invoices(props: Partial<DataTableProps<Invoice>>) {
  return (
    <DataTable
      className="w-230.5 max-w-full"
      aria-label="Invoices"
      title="Invoices"
      description="Everything billed this year."
      columns={columns}
      rows={invoices}
      getRowKey={(row) => row.id}
      getRowLabel={(row) => row.id}
      pageSize={6}
      {...props}
    />
  );
}

const meta = {
  title: 'Data/DataTable',
  component: Invoices,
  args: { variant: 'tiled', density: 'default', selectable: true },
  argTypes: {
    variant: { control: 'inline-radio', options: ['tiled', 'simple'] },
    density: { control: 'inline-radio', options: ['default', 'compact'] },
    selectable: { control: 'boolean' },
  },
} satisfies Meta<typeof Invoices>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Search, filter, sort, page, select and act on the selection. */
export const BulkActions: Story = {
  render: function Render(args) {
    const [rows, setRows] = useState(invoices);
    return (
      <Invoices
        {...args}
        rows={rows}
        rowActions={more}
        actions={
          <Button size="md" leadingIcon={<Plus />} onClick={() => setRows(invoices)}>
            Restore
          </Button>
        }
        bulkActions={(keys, clear) => (
          <Button
            variant="danger"
            onClick={() => {
              setRows(rows.filter((row) => !keys.includes(row.id)));
              clear();
            }}
          >
            Delete
          </Button>
        )}
      />
    );
  },
};

/** The narrow form: cards, a sort menu and "select all" over them. */
export const Phone: Story = {
  render: (args) => (
    <div className="w-90 max-w-full">
      <Invoices {...args} rowActions={more} />
    </div>
  ),
};

export const Loading: Story = { args: { loading: true } };

export const LoadError: Story = {
  render: function Render(args) {
    const [failed, setFailed] = useState(true);
    return <Invoices {...args} error={failed} onRetry={() => setFailed(false)} />;
  },
};

export const Empty: Story = { args: { rows: [] } };

export const NoMatches: Story = { args: { defaultQuery: 'zzz' } };
