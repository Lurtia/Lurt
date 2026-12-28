import type { Fixtures } from '../../../test/ssr-fixtures';
import { ResizeHandle } from './resize-handle';

export const fixtures: Fixtures = {
  ResizeHandle: () => <ResizeHandle min={200} max={320} defaultValue={240} />,
};
