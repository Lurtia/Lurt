import type { Fixtures } from '../../../test/ssr-fixtures';
import { NumberInput } from './number-input';

export const fixtures: Fixtures = {
  NumberInput: () => (
    <NumberInput label="Seats" name="seats" defaultValue={12} min={1} max={99} loading />
  ),
};
