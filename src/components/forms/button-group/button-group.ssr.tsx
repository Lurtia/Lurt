import type { Fixtures } from '../../../test/ssr-fixtures';
import { Button } from '../button/button';
import { ButtonGroup } from './button-group';

export const fixtures: Fixtures = {
  ButtonGroup: () => (
    <ButtonGroup aria-label="File">
      <Button>Copy</Button>
    </ButtonGroup>
  ),
};
