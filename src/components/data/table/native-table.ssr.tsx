import type { Fixtures } from '../../../test/ssr-fixtures';
import { NativeTable, NativeTableBody, NativeTableHead } from './native-table';

const table = () => (
  <NativeTable aria-label="Issues">
    <thead>
      <tr>
        <NativeTableHead sortDirection="ascending" onSort={() => {}}>
          Title
        </NativeTableHead>
      </tr>
    </thead>
    <NativeTableBody>
      <tr key="one">
        <td>Export to CSV</td>
      </tr>
    </NativeTableBody>
  </NativeTable>
);

export const fixtures: Fixtures = {
  NativeTable: table,
  NativeTableBody: table,
  NativeTableHead: table,
};
