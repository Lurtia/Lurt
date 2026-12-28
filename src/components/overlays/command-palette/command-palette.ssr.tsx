import * as Lurt from '../../../index';
import type { Fixtures } from '../../../test/ssr-fixtures';

const { CommandPalette } = Lurt;

export const fixtures: Fixtures = {
  CommandPalette: () => (
    <CommandPalette
      defaultOpen
      trigger={<button type="button">Search</button>}
      commands={[{ label: 'Actions', commands: [{ value: 'new', label: 'New project' }] }]}
    />
  ),
};
