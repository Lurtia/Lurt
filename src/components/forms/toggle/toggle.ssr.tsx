import { Star } from 'lucide-react';

import * as Lurt from '../../../index';
import type { Fixtures } from '../../../test/ssr-fixtures';

const { Toggle, ToggleGroup } = Lurt;

export const fixtures: Fixtures = {
  Toggle: () => (
    <Toggle icon={<Star />} defaultPressed>
      Favorite
    </Toggle>
  ),
  ToggleGroup: () => (
    <ToggleGroup aria-label="View" defaultValue={['list']}>
      <Toggle value="list">List</Toggle>
      <Toggle value="board">Board</Toggle>
    </ToggleGroup>
  ),
};
