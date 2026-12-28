import type { Fixtures } from '../../../test/ssr-fixtures';
import { ColorDot } from './color-dot';

export const fixtures: Fixtures = {
  ColorDot: () => <ColorDot color="var(--lurt-success)" />,
};
