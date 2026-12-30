import type { Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  openStory,
  recordMotion,
  settle,
  tabTo,
  test,
  type AnalyzeOptions,
} from '../../../test/browser';

const field = (page: Page) => page.getByRole('textbox');
const heading = (page: Page) => page.getByRole('heading').first();

const targets = {
  frame: '[data-slot=editable-title-field]',
  below: '[data-testid=below]',
};

const long = 'Release notes for the spring update of every app we ship';

async function smooth(page: Page, action: () => Promise<unknown>, options?: AnalyzeOptions) {
  await expectSmooth(await recordMotion(page, { targets, action }), options);
}

/** How much of the text the field fails to show: none, if it wraps as its copy does. */
const hidden = (page: Page) =>
  field(page).evaluate((element) => element.scrollHeight - element.clientHeight);

test.beforeEach(async ({ page }) => {
  await openStory(page, 'forms-editabletitle--playground');
  await settle(page);
});

test('grows and shrinks smoothly as the title wraps', async ({ page }) => {
  await field(page).click();
  await settle(page);
  const one = (await page.locator(targets.frame).boundingBox())!.height;
  await smooth(page, () => field(page).fill(long));
  await settle(page);
  expect((await page.locator(targets.frame).boundingBox())!.height).toBeGreaterThan(one + 30);
  expect(await hidden(page)).toBeLessThanOrEqual(0);
  await smooth(page, () => field(page).press('Escape'));
  await settle(page);
  expect((await page.locator(targets.frame).boundingBox())!.height).toBeCloseTo(one, 0);
});

test('shows every line it is typed into, at any length', async ({ page }) => {
  await field(page).fill('');
  for (const word of long.split(' ')) {
    await field(page).pressSequentially(`${word} `);
    await settle(page);
    expect(await hidden(page)).toBeLessThanOrEqual(0);
    // A caret on a new line must not have scrolled the box that eases.
    const scrolled = await field(page).evaluate((element) => {
      let top = 0;
      for (let node: Element | null = element; node; node = node.parentElement) {
        top += node.scrollTop;
      }
      return top;
    });
    expect(scrolled).toBe(0);
  }
});

test('keeps its height while it is emptied', async ({ page }) => {
  const height = (await page.locator(targets.frame).boundingBox())!.height;
  await field(page).fill('');
  await settle(page);
  expect((await page.locator(targets.frame).boundingBox())!.height).toBeCloseTo(height, 0);
});

test('saves on Enter, and shows where the focus went', async ({ page }) => {
  await tabTo(page, field(page));
  await expect(page.locator(targets.frame)).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
  await field(page).fill('Changelog');
  await page.keyboard.press('Enter');
  await expect(heading(page)).toBeFocused();
  await expect(heading(page)).toHaveAccessibleName('Changelog');
  await expectFocusVisible(heading(page));
});

test('goes on with Tab after Escape, rather than back into the field', async ({ page }) => {
  await openStory(page, 'forms-editabletitle--states');
  const first = page.getByRole('textbox', { name: 'Editable title' });
  const next = page.getByRole('textbox', { name: 'Read-only title' });
  await tabTo(page, first);
  await page.keyboard.press('Escape');
  await expect(heading(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(next).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(first).toBeFocused();
});

test('leaves a read-only title for its heading on Escape too', async ({ page }) => {
  await openStory(page, 'forms-editabletitle--states');
  await tabTo(page, page.getByRole('textbox', { name: 'Read-only title' }));
  await page.keyboard.press('Escape');
  const left = page.getByRole('heading').nth(1);
  await expect(left).toBeFocused();
  await expectFocusVisible(left);
});

test('eases its hover and focus colours', async ({ page }) => {
  await smooth(page, () => field(page).hover());
  await smooth(page, () => field(page).click());
});

test('is accessible, at rest and focused', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await openStory(page, 'forms-editabletitle--playground', { theme });
    await expectNoAxeViolations(page);
    await field(page).click();
    await settle(page);
    await expectNoAxeViolations(page);
  }
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('takes its new height at once', async ({ page }) => {
    await field(page).click();
    await settle(page);
    await smooth(page, () => field(page).fill(long), { reducedMotion: true });
  });
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('fits, also right to left', async ({ page }) => {
    await openStory(page, 'forms-editabletitle--playground', { dir: 'rtl' });
    await field(page).fill(long);
    await settle(page);
    expect(await hidden(page)).toBeLessThanOrEqual(0);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('a narrow screen', () => {
  test.use(emulate.reflow);

  test('wraps a word with no end', async ({ page }) => {
    await field(page).fill('a'.repeat(80));
    await settle(page);
    expect(await hidden(page)).toBeLessThanOrEqual(0);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('is edited after a tap', async ({ page }) => {
    await field(page).tap();
    await expect(field(page)).toBeFocused();
    await field(page).fill('Changelog');
    await page.getByTestId('below').tap();
    await expect(heading(page)).toHaveAccessibleName('Changelog');
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);

  test('marks the field and the heading that hold the focus', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours');
    await openStory(page, 'forms-editabletitle--playground', { forcedColors: true });
    await tabTo(page, field(page));
    await expectFocusVisible(field(page), page.locator(targets.frame));
    await page.keyboard.press('Escape');
    await expectFocusVisible(heading(page));
  });
});
