// Server-render fixtures, see src/test/ssr-fixtures.tsx.
import type { Fixtures } from '../../../test/ssr-fixtures';
import { EditableTitle } from './editable-title';

export const fixtures: Fixtures = {
  EditableTitle: () => <EditableTitle defaultValue="Release notes" />,
};
