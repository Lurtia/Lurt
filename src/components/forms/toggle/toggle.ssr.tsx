import { Star } from 'lucide-react';

import * as Lurt from '../../../index';
import type { Fixtures } from '../../../test/ssr-fixtures';

const { Toggle } = Lurt;

export const fixtures: Fixtures = {
  Toggle: () => (
    <Toggle icon={<Star />} defaultPressed>
      Favorite
    </Toggle>
  ),
};
