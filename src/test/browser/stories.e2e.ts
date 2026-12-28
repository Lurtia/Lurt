// axe over every story in both themes. One test per title:
//
//   pnpm test:a11y -g 'Forms/Button$'
//
// E2E_STORY_TITLES narrows it to some titles, comma separated: pnpm e2e:changed.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { test } from '@playwright/test';

import { checkStoriesA11y } from './a11y';

const only = process.env.E2E_STORY_TITLES?.split(',');
const titles = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.stories.tsx'))
  .map((file) => /title: '([\w ]+\/[\w /]+)'/.exec(readFileSync(join('src', file), 'utf8'))?.[1])
  .filter((title) => title !== undefined)
  .filter((title) => only?.includes(title) ?? true)
  .sort();

test.describe('axe', () => {
  // The rules give the same answer in every engine.
  test.skip(({ browserName }) => browserName !== 'chromium');

  for (const title of titles) {
    test(title, async ({ page }) => {
      await checkStoriesA11y(page, title);
    });
  }
});
