import * as Lurt from '../../../index';
import type { Fixtures } from '../../../test/ssr-fixtures';

const { Combobox } = Lurt;

export const fixtures: Fixtures = {
  Combobox: () => (
    <Combobox
      label="Team members"
      name="members"
      options={[{ value: 'anna', label: 'Anna' }]}
      defaultValue={['anna']}
    />
  ),
};
