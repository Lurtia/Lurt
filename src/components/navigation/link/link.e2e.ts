// Points of docs/quality.md that a link has no use for: popups, focus traps,
// forms, loading and error states, swiping, and anything that moves: only its
// colours change.
import type { Locator, Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectFocusVisible,
  expectNoHorizontalScroll,
  expectOutlineOnFocusAlone,
  expectTargetSize,
  openStory,
  settle,
  tabTo,
  test,
} from '../../../test/browser';

const playground = 'navigation-link--playground';
const motion = 'navigation-link--motion';
const examples = 'navigation-link--examples';

const link = (page: Page, name = 'Read the docs') => page.getByRole('link', { name });
const style = (locator: Locator, property: string) =>
  locator.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
const transitions = (locator: Locator) =>
  locator.evaluate((element) =>
    element
      .getAnimations()
      .map(
        (animation) => (animation as Animation & { transitionProperty: string }).transitionProperty,
      ),
  );

test('is a 28px pill with a soft fill in place of an underline', async ({ page }) => {
  await openStory(page, playground);
  const docs = link(page);
  expect((await docs.boundingBox())!.height).toBe(28);
  await expect(docs).toHaveCSS('text-decoration-line', 'none');
  await expect(docs).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await docs.hover();
  // It eases in.
  expect(await transitions(docs)).toContain('background-color');
  await settle(page);
  expect(await style(docs, 'background-color')).not.toBe('rgba(0, 0, 0, 0)');
  await expect(docs).toHaveCSS('text-decoration-line', 'none');
  await expectTargetSize(docs);
});

test('turns a quiet one accent under the pointer', async ({ page }) => {
  await openStory(page, playground, { args: { variant: 'quiet' } });
  const docs = link(page);
  const atRest = await style(docs, 'color');
  await docs.hover();
  await settle(page);
  expect(await style(docs, 'color')).not.toBe(atRest);
});

test('shows focus, with the pill under it', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await openStory(page, playground, { theme });
    await tabTo(page, link(page));
    await expectFocusVisible(link(page));
    await settle(page);
    expect(await style(link(page), 'background-color')).not.toBe('rgba(0, 0, 0, 0)');
  }
});

test('eases its colour as it is disabled and enabled, a router link too', async ({ page }) => {
  await openStory(page, motion);
  const toggle = page.getByRole('button', { name: 'Toggle disabled' });
  for (const name of ['A plain link', 'A router link']) {
    const docs = link(page, name);
    const before = await style(docs, 'color');
    await toggle.click();
    await expect(docs).toHaveAttribute('aria-disabled', 'true');
    expect(await transitions(docs), name).toContain('color');
    await settle(page);
    expect(await style(docs, 'color')).not.toBe(before);
    await toggle.click();
    await expect(docs).not.toHaveAttribute('aria-disabled');
    expect(await transitions(docs), name).toContain('color');
    await settle(page);
    expect(await style(docs, 'color')).toBe(before);
  }
});

test.describe('right to left', () => {
  test('mirrors the icon and puts it after the text', async ({ page }) => {
    await openStory(page, playground, { dir: 'rtl', args: { variant: 'arrow' } });
    const icon = page.locator('a svg');
    await expect(icon).toHaveCSS('scale', '-1 1');
    const text = (await page.locator('a > span').first().boundingBox())!;
    expect((await icon.boundingBox())!.x).toBeLessThan(text.x);
  });
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);
  test('wraps and does not scroll sideways', async ({ page }) => {
    await openStory(page, examples);
    await expectNoHorizontalScroll(page);
    await openStory(page, 'navigation-link--long-content');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);
  test('is followed by a tap', async ({ page }) => {
    await openStory(page, playground);
    await link(page).tap();
    await expect.poll(() => page.url()).toContain('#docs');
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('underlines the one pointed at and outlines the focused one alone', async ({ page }) => {
    await openStory(page, playground);
    await expectOutlineOnFocusAlone(link(page), () => tabTo(page, link(page)));
    await link(page).blur();
    await link(page).hover();
    await expect(link(page)).toHaveCSS('text-decoration-line', 'underline');
  });

  test('greys a disabled one', async ({ page }) => {
    await openStory(page, motion);
    const colour = await style(link(page, 'A plain link'), 'color');
    await page.getByRole('button', { name: 'Toggle disabled' }).click();
    await settle(page);
    expect(await style(link(page, 'A plain link'), 'color')).not.toBe(colour);
  });
});

test('every story is accessible, light and dark', async ({ page }) => {
  await checkStoriesA11y(page, 'Navigation/Link');
});
