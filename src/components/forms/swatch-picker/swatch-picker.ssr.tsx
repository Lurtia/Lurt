import type { Fixtures } from '../../../test/ssr-fixtures';
import { SwatchPicker } from './swatch-picker';
import { swatches } from './swatches';

export const fixtures: Fixtures = {
  SwatchPicker: () => (
    <SwatchPicker label="Colour" name="colour" defaultValue="blue" helper="Shown on the label." />
  ),
  swatches: () => (
    <ul>
      {swatches.map((swatch) => (
        <li key={swatch.value}>{swatch.label}</li>
      ))}
    </ul>
  ),
};
