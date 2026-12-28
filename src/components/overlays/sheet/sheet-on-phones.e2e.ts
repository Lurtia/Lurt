// Popups as sheets on a phone, in real browsers. What each popup does, with the
// keyboard and focus, is covered in its own tests: here it is the presentation.
import type { Locator, Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  openStory,
  recordMotion,
  settle,
  test,
} from '../../../test/browser';

const story = 'overlays-sheetonphones--playground';

const popups = [
  { name: 'menu', trigger: 'Menu', popup: '[role=menu]' },
  { name: 'popover', trigger: 'Popover', popup: '[role=dialog]' },
  { name: 'picker', trigger: 'Picker', popup: '[data-picker]' },
  { name: 'command palette', trigger: 'Commands', popup: '[role=dialog]' },
  { name: 'modal', trigger: 'Modal', popup: '[role=dialog]' },
  { name: 'alert dialog', trigger: 'Alert dialog', popup: '[role=alertdialog]' },
] as const;

const openers = (page: Page, trigger: string) =>
  page.getByRole('button', { name: trigger, exact: true });

/** Flush with the bottom edge and as wide as the screen. */
async function expectSheet(page: Page, popup: Locator) {
  await settle(page);
  const box = (await popup.boundingBox())!;
  const screen = page.viewportSize()!;
  expect(Math.round(box.x)).toBe(0);
  expect(Math.round(box.width)).toBe(screen.width);
  expect(Math.round(box.y + box.height)).toBe(screen.height);
}

test.describe('on a phone', () => {
  test.use(emulate.touch);

  for (const { name, trigger, popup } of popups) {
    test(`a ${name} is a sheet that slides up and down`, async ({ page }) => {
      await openStory(page, story);
      const sheet = page.locator(popup);
      await expectSmooth(
        await recordMotion(page, {
          targets: { sheet: popup },
          action: async () => {
            await openers(page, trigger).tap();
            await sheet.waitFor();
          },
        }),
      );
      await expectSheet(page, sheet);
      await expectNoHorizontalScroll(page);
      await expectNoAxeViolations(page);
      await expectSmooth(
        await recordMotion(page, {
          targets: { sheet: popup },
          action: async () => {
            await page.keyboard.press('Escape');
            await sheet.waitFor({ state: 'hidden' });
          },
        }),
      );
    });
  }

  // From the keyboard, focus moves to a control while the sheet is still below the
  // screen: scrolling to it would skip the slide.
  for (const name of ['Modal', 'Commands']) {
    test(`focus moving in does not skip the slide of a sheet: ${name}`, async ({ page }) => {
      await openStory(page, story);
      await openers(page, name).focus();
      const recording = await recordMotion(page, {
        targets: { sheet: '[role=dialog]' },
        action: async () => {
          await page.keyboard.press('Enter');
          await page.getByRole('dialog').waitFor();
        },
      });
      await expectSmooth(recording);
      await expectSheet(page, page.getByRole('dialog'));
      await expect(page.getByRole('dialog').locator(':focus')).toHaveCount(1);
    });
  }

  test('a dialog taller than the screen scrolls in its sheet', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 230 });
    await openStory(page, story);
    await openers(page, 'Modal').tap();
    const sheet = page.getByRole('dialog');
    await expectSheet(page, sheet);
    expect((await sheet.boundingBox())!.y).toBe(48);
    const create = sheet.getByRole('button', { name: 'Create' });
    await create.scrollIntoViewIfNeeded();
    await expect(create).toBeInViewport({ ratio: 1 });
  });

  test('the options of a select are a sheet, and picking one closes it', async ({ page }) => {
    await openStory(page, story);
    await page.getByRole('combobox', { name: 'Status' }).tap();
    const list = page.locator('[data-select-menu]');
    await expectSheet(page, list);
    await page.getByRole('option', { name: 'Done' }).tap();
    await expect(list).toBeHidden();
  });

  test('a calendar sits in the middle of its sheet', async ({ page }) => {
    await openStory(page, story);
    await page.getByRole('button', { name: /choose date|open calendar/i }).tap();
    const sheet = page.getByRole('dialog');
    await expectSheet(page, sheet);
    const grid = (await sheet.getByRole('grid').boundingBox())!;
    const left = grid.x;
    const right = page.viewportSize()!.width - grid.x - grid.width;
    expect(Math.abs(left - right)).toBeLessThanOrEqual(2);
  });

  test('dims the page, and a tap outside closes it', async ({ page }) => {
    await openStory(page, story);
    await openers(page, 'Popover').tap();
    const sheet = page.getByRole('dialog');
    await expectSheet(page, sheet);
    const backdrop = page.locator('.bg-overlay');
    await expect(backdrop).toBeVisible();
    await page.touchscreen.tap(195, 40);
    await expect(sheet).toBeHidden();
    await expect(backdrop).toHaveCount(0);
  });

  test('a submenu stays by its item, inside the screen', async ({ page }) => {
    await openStory(page, story);
    await openers(page, 'Menu').tap();
    await page.getByRole('menuitem', { name: 'Share' }).tap();
    const submenu = page.getByRole('menu').last();
    await expect(submenu.getByRole('menuitem', { name: 'Copy link' })).toBeVisible();
    await settle(page);
    const box = (await submenu.boundingBox())!;
    const screen = page.viewportSize()!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(screen.width);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(screen.height);
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('fades where it is', async ({ page }) => {
      await openStory(page, story);
      await expectSmooth(
        await recordMotion(page, {
          targets: { sheet: '[role=menu]' },
          action: async () => {
            await openers(page, 'Menu').tap();
            await page.getByRole('menu').waitFor();
          },
        }),
        { reducedMotion: true },
      );
    });
  });
});

test.describe('on a wider screen', () => {
  test('a popover stays a panel by its button, with no backdrop', async ({ page }) => {
    await openStory(page, story);
    await openers(page, 'Popover').click();
    const panel = page.getByRole('dialog');
    await settle(page);
    const box = (await panel.boundingBox())!;
    expect(box.width).toBeLessThan(300);
    await expect(page.locator('.bg-overlay')).toBeHidden();
  });
});
