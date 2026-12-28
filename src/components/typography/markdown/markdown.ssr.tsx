import type { Fixtures } from '../../../test/ssr-fixtures';
import { Markdown } from './markdown';

export const fixtures: Fixtures = {
  Markdown: () => (
    <Markdown>
      {'# Title\n\n- [ ] task\n\n| a |\n| - |\n| b |\n\n```ts\nconst a = 1;\n```'}
    </Markdown>
  ),
};
