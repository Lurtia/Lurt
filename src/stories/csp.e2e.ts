// The components that add a <style> element, under a Content Security Policy
// that only lets a nonce through.
import type { Page } from '@playwright/test';

import { expect, openStory, settle, test } from '../test/browser';

/**
 * Serves the story under `style-src`. Storybook's own <style> elements are
 * refused too, which only unstyles its loading screen.
 */
async function open(page: Page, args: Record<string, string | boolean>) {
  await page.route('**/iframe.html*', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: {
        ...response.headers(),
        'content-security-policy': "style-src 'self' 'nonce-lurt'; style-src-attr 'unsafe-inline'",
      },
    });
  });
  await openStory(page, 'foundations-csp--playground', { args });
  await page.getByRole('combobox', { name: 'Region' }).click();
  await expect(page.getByRole('option', { name: 'Europe' })).toBeVisible();
  await settle(page);
}

/** Whether the browser applied each style element of Base UI, by its name. */
const added = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLStyleElement>('style[data-href*="base-ui"]'), (style) =>
      // A refused element has no sheet.
      style.sheet !== null,
    ),
  );

const scrollbar = (page: Page) =>
  page
    .locator('.base-ui-disable-scrollbar')
    .first()
    .evaluate((node) => getComputedStyle(node).scrollbarWidth);

test('the style elements carry the nonce', async ({ page }) => {
  await open(page, { nonce: 'lurt' });
  const applied = await added(page);
  expect(applied.length).toBeGreaterThan(0);
  expect(applied).not.toContain(false);
});

test('without the nonce the policy refuses them', async ({ page }) => {
  await open(page, { nonce: 'other' });
  const applied = await added(page);
  expect(applied.length).toBeGreaterThan(0);
  expect(applied).not.toContain(true);
});

test('left out, the stylesheet does their work', async ({ page }) => {
  await open(page, { disableStyleElements: true });
  expect(await added(page)).toEqual([]);
  expect(await scrollbar(page)).toBe('none');
  // Nor does the editor, whose rules are in the stylesheet too.
  await page.keyboard.press('Escape');
  const editor = page.getByRole('textbox', { name: 'Notes' });
  await expect(editor).toHaveCSS('white-space', /break-spaces|pre-wrap/);
  await expect(page.locator('style[data-tiptap-style]')).toHaveCount(0);
});

test('nothing sets a style attribute on a page rendered in the browser', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      // Storybook's own, such as the filters of its accessibility panel.
      if ((event.target as Element).id?.startsWith('storybook-')) return;
      const blocked = ((window as { blocked?: string[] }).blocked ??= []);
      blocked.push(`${event.effectiveDirective} ${event.sample}`);
    });
  });
  await page.route('**/iframe.html*', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: {
        ...response.headers(),
        'content-security-policy': "style-src-attr 'none' 'report-sample'",
      },
    });
  });
  await openStory(page, 'foundations-csp--playground', { args: { disableStyleElements: true } });
  await page.getByRole('combobox', { name: 'Region' }).click();
  await expect(page.getByRole('option', { name: 'Europe' })).toBeVisible();
  await settle(page);
  expect(await page.evaluate(() => (window as { blocked?: string[] }).blocked ?? [])).toEqual([]);
});
