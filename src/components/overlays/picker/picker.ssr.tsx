import * as Lurt from '../../../index';
import type { Fixtures } from '../../../test/ssr-fixtures';

const { Picker } = Lurt;

export const fixtures: Fixtures = {
  Picker: () => (
    <Picker
      defaultOpen
      label="Change status"
      trigger={<button type="button">Status</button>}
      options={[{ label: 'Open', options: [{ value: 'todo', label: 'To do' }] }]}
    />
  ),
};
