// axe on real Storybook pages, where contrast and layout can be measured.
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { openStory, settle, storiesOf, type StoryEntry } from './story';

export interface AxeOptions {
  /** Check only inside this selector. */
  include?: string;
  exclude?: string[];
  /** Turn off a rule that does not apply. Say why where you call this. */
  disableRules?: string[];
}

// Rules about whole documents, which a story is not: it has no landmarks or
// page heading of its own, and a matrix repeats the same landmark many times.
const pageRules = [
  'region',
  'landmark-one-main',
  'landmark-unique',
  'page-has-heading-one',
];

/** Violations of WCAG 2.2 A and AA and axe's best practices, one per line. */
export async function axeViolations(page: Page, options: AxeOptions = {}) {
  // Contrast read halfway through a fade is wrong.
  await settle(page);
  let builder = new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .disableRules([...pageRules, ...(options.disableRules ?? [])])
    // Base UI's focus guards are hidden and focusable on purpose.
    .exclude('[data-base-ui-focus-guard]');
  if (options.include) builder = builder.include(options.include);
  for (const selector of options.exclude ?? []) builder = builder.exclude(selector);

  const { violations } = await builder.analyze();
  return violations.flatMap((violation) =>
    violation.nodes.map(
      (node) =>
        `${violation.id}: ${node.target.join(' ')} ${(node.any[0] ?? node.all[0] ?? node.none[0])?.message ?? violation.help}`,
    ),
  );
}

export async function expectNoAxeViolations(page: Page, options?: AxeOptions) {
  expect(await axeViolations(page, options)).toEqual([]);
}

export interface StoriesA11yOptions extends AxeOptions {
  /** @default ['light', 'dark'] */
  themes?: ('light' | 'dark')[];
  /** Story names to leave out, as in Storybook's sidebar. */
  skip?: string[];
  /** Runs after a story opens and before it is checked, e.g. to open a popup. */
  prepare?: (page: Page, story: StoryEntry) => Promise<unknown>;
}

/** Checks every story of a title in both themes; reports all failures at once. */
export async function checkStoriesA11y(
  page: Page,
  title: string,
  { themes = ['light', 'dark'], skip = [], prepare, ...options }: StoriesA11yOptions = {},
) {
  const stories = (await storiesOf(page, title)).filter((story) => !skip.includes(story.name));
  test.setTimeout(30_000 + stories.length * themes.length * 10_000);
  for (const story of stories) {
    for (const theme of themes) {
      await test.step(`${story.id} (${theme})`, async () => {
        await openStory(page, story.id, { theme, reducedMotion: true });
        await prepare?.(page, story);
        expect.soft(await axeViolations(page, options), `${story.id} (${theme})`).toEqual([]);
      });
    }
  }
}
