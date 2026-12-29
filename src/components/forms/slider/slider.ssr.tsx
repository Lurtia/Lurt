import type { Fixtures } from '../../../test/ssr-fixtures';
import { Slider } from './slider';

export const fixtures: Fixtures = {
  Slider: () => <Slider label="Price" defaultValue={[120, 460]} max={600} showValue name="price" />,
};
