// Server-render fixtures, see src/test/ssr-fixtures.tsx.
import type { Fixtures } from '../../../test/ssr-fixtures';
import { DataTable } from './data-table';

export const fixtures: Fixtures = {
  DataTable: () => (
    <DataTable
      aria-label="Invoices"
      rows={[{ id: 'a', total: 3 }]}
      getRowKey={(row) => row.id}
      columns={[{ id: 'total', header: 'Total', value: (row) => row.total, sortable: true }]}
    />
  ),
};
