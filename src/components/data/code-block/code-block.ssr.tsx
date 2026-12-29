import type { Fixtures } from '../../../test/ssr-fixtures';
import { CodeBlock } from './code-block';

export const fixtures: Fixtures = {
  CodeBlock: () => <CodeBlock title="app.ts" language="ts" code="const a = 1;" />,
};
