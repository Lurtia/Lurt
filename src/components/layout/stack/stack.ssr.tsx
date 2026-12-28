import type { Fixtures } from '../../../test/ssr-fixtures';
import { Stack } from './stack';

export const fixtures: Fixtures = {
  Stack: () => (
    <Stack render={<ul />}>
      <li>One</li>
    </Stack>
  ),
};
