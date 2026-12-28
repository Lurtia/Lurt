import * as Lurt from '../../../index';
import type { Fixtures } from '../../../test/ssr-fixtures';

const { CheckboxTile } = Lurt;

export const fixtures: Fixtures = {
  CheckboxTile: () => <CheckboxTile label="Email updates" meta="Free" />,
};
