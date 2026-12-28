import type { Fixtures } from '../../../test/ssr-fixtures';
import { Grid } from './grid';

export const fixtures: Fixtures = {
  Grid: () => (
    <Grid columns={{ base: 1, md: 4 }}>
      <div>One</div>
    </Grid>
  ),
};
