// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

it('keeps every doc comment with what it documents', () => {
  // A declaration put between a doc comment and its own takes the comment off
  // the published types.
  const stranded = readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !/\.(stories|test|e2e|ssr)\./.test(file))
    .filter((file) =>
      /^\/\*\*(?:(?!\*\/)[\s\S])*\*\/\n(?=\/\*\*)/m.test(readFileSync(`src/${file}`, 'utf8')),
    );
  expect(stranded).toEqual([]);
});
