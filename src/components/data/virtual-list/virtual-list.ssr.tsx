import { type Fixtures } from '../../../test/ssr-fixtures';
import { VirtualList } from './virtual-list';

const items = Array.from({ length: 100 }, (_, index) => `Item ${index + 1}`);

export const fixtures: Fixtures = {
  VirtualList: () => (
    <VirtualList
      aria-label="Items"
      items={items}
      getKey={(item) => item}
      renderItem={(item, row) => <div {...row}>{item}</div>}
    />
  ),
};
