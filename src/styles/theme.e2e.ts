// The theme in a browser: it follows the system, and a project's variables
// reach the components.
import type { Page } from '@playwright/test';

import { expect, openStory, test } from '../test/browser';

const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const nearBlack = 'rgb(2, 2, 3)';
const paleGrey = 'rgb(245, 246, 248)';

test('follows the system until the app picks a theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openStory(page, 'foundations-theming--default', { theme: 'system' });
  await expect.poll(() => background(page)).toBe(nearBlack);
  await openStory(page, 'foundations-theming--default', { theme: 'light' });
  await expect.poll(() => background(page)).toBe(paleGrey);

  await page.emulateMedia({ colorScheme: 'light' });
  await openStory(page, 'foundations-theming--default', { theme: 'system' });
  await expect.poll(() => background(page)).toBe(paleGrey);
  await openStory(page, 'foundations-theming--default', { theme: 'dark' });
  await expect.poll(() => background(page)).toBe(nearBlack);
});

for (const theme of ['light', 'dark'] as const) {
  test(`mixes the states of a set primary colour, ${theme}`, async ({ page }) => {
    await openStory(page, 'foundations-theming--turquoise', { theme });
    const save = page.getByRole('button', { name: 'Save' });
    // Dark turquoise takes white text, the pale one of the dark theme black.
    await expect(save).toHaveCSS(
      'background-color',
      theme === 'light' ? 'rgb(15, 118, 110)' : 'rgb(45, 212, 191)',
    );
    await expect(save).toHaveCSS(
      'color',
      theme === 'light' ? /oklch\(1 0 0\)|rgb\(255, 255, 255\)/ : /oklch\(0 0 0\)|rgb\(0, 0, 0\)/,
    );
    const rest = await save.evaluate((node) => getComputedStyle(node).backgroundColor);
    await save.hover();
    await expect(save).not.toHaveCSS('background-color', rest);
  });
}

const corner = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((node) => getComputedStyle(node).borderTopLeftRadius);

test('keeps nested corners concentric, also with a corner of the project’s', async ({ page }) => {
  await openStory(page, 'foundations-theming--default');
  expect(await corner(page, '[data-slot=card]')).toBe('24px');
  expect(await corner(page, '[data-slot=card] [data-slot=card]')).toBe('16px');

  await openStory(page, 'foundations-theming--squarer');
  await expect.poll(() => corner(page, '[data-slot=card]')).toBe('14px');
  expect(await corner(page, '[data-slot=card] [data-slot=card]')).toBe('8px');
  expect(await corner(page, 'button:has-text("Save")')).toBe('8px');
});
