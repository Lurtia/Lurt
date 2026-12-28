// Server-render fixtures, see src/test/ssr-fixtures.tsx.
import type { Fixtures } from '../../../test/ssr-fixtures';
import { FilterBar } from './filter-bar';
import { FilterChip } from './filter-chip';

export const fixtures: Fixtures = {
  FilterBar: () => (
    <FilterBar
      defaultValue={{ status: ['done'] }}
      fields={[{ id: 'status', label: 'Status', options: [{ value: 'done', label: 'Done' }] }]}
    />
  ),
  FilterChip: () => <FilterChip label="Status" value="Done" onRemove={() => {}} />,
};
