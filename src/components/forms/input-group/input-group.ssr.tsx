import { Copy } from 'lucide-react';

import * as Lurt from '../../../index';
import type { Fixtures } from '../../../test/ssr-fixtures';

const { InputAddon, InputAddonButton, InputAddonIconButton, InputAddonSelect, InputGroup } = Lurt;

export const fixtures: Fixtures = {
  InputGroup: () => (
    <InputGroup
      label="Website"
      leadingAddon={<InputAddon>https://</InputAddon>}
      trailingAddon={<InputAddonButton>Copy</InputAddonButton>}
    />
  ),
  InputAddon: () => <InputAddon>https://</InputAddon>,
  InputAddonButton: () => <InputAddonButton>Copy</InputAddonButton>,
  InputAddonIconButton: () => (
    <InputAddonIconButton aria-label="Copy">
      <Copy />
    </InputAddonIconButton>
  ),
  InputAddonSelect: () => (
    <InputAddonSelect aria-label="Currency" options={[{ value: 'usd', label: 'USD' }]} />
  ),
};
