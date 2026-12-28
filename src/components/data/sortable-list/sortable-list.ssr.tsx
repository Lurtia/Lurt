// Server-render fixtures, see src/test/ssr-fixtures.tsx.
import type { Fixtures } from '../../../test/ssr-fixtures';
import { SortableItem, SortableList } from './sortable-list';

const list = () => (
  <SortableList aria-label="Tasks" defaultValue={['b', 'a']}>
    <SortableItem value="a">Design</SortableItem>
    <SortableItem value="b">Build</SortableItem>
  </SortableList>
);

export const fixtures: Fixtures = { SortableList: list, SortableItem: list };
