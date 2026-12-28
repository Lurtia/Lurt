import { MenuItem } from '../../overlays/menu';
import type { Fixtures } from '../../../test/ssr-fixtures';
import { Button } from '../button/button';
import { ButtonGroup } from './button-group';
import { SplitButton } from './split-button';

export const fixtures: Fixtures = {
  ButtonGroup: () => (
    <ButtonGroup aria-label="File">
      <Button>Copy</Button>
    </ButtonGroup>
  ),
  SplitButton: () => (
    <SplitButton defaultOpen menu={<MenuItem>Schedule</MenuItem>}>
      Publish
    </SplitButton>
  ),
};
