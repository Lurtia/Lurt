import * as Lurt from '../../../index';
import type { Fixtures } from '../../../test/ssr-fixtures';

const { Checkbox, CheckboxGroup, CheckboxTile } = Lurt;

export const fixtures: Fixtures = {
  CheckboxGroup: () => (
    <CheckboxGroup
      label="Notifications"
      description="Choose where we reach you."
      layout="nested"
      allValues={['email']}
      error="Pick at least one channel."
    >
      <Checkbox parent label="All channels" />
      <Checkbox value="email" label="Email" />
    </CheckboxGroup>
  ),
  CheckboxTile: () => <CheckboxTile label="Email updates" meta="Free" />,
};
