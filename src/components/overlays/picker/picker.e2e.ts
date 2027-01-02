import type { Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  expectTargetSize,
  openStory,
  pressTab,
  recordMotion,
  settle,
  tabTo,
  test,
} from '../../../test/browser';

const story = (name: string) => `overlays-picker--${name}`;

const popup = '[data-picker]';
const viewport = '[data-picker-viewport]';
const search = '[data-picker-search]';

const dialog = (page: Page) => page.getByRole('dialog');
const input = (page: Page) => page.getByRole('combobox');
const option = (page: Page, name: string | RegExp) => page.getByRole('option', { name });
const highlighted = (page: Page) => page.locator('[role=option][data-highlighted]');

async function openPicker(page: Page, trigger: string | RegExp) {
  await page.getByRole('button', { name: trigger }).click();
  await expect(input(page)).toBeFocused();
  await settle(page);
}

test('is opened, walked and closed with the keyboard', async ({ page }) => {
  await openStory(page, story('playground'));
  const trigger = page.getByRole('button', { name: 'To do' });
  await tabTo(page, trigger);
  await page.keyboard.press('Enter');
  await expect(input(page)).toBeFocused();
  await expect(highlighted(page)).toContainText('To do');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toHaveCount(0);
  const picked = page.getByRole('button', { name: 'In progress' });
  await expect(picked).toBeFocused();
  await expectFocusVisible(picked);
  await page.keyboard.press('Space');
  await expect(input(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(picked).toBeFocused();
});

test('keeps the focus through Tab and Shift+Tab', async ({ page }) => {
  await openStory(page, story('groups'));
  await openPicker(page, 'Assign');
  // More than once round, so that the guards at both ends have been met.
  for (const shift of [false, false, true, true]) {
    await pressTab(page, { shift });
    await expect(input(page)).toBeFocused();
    await expect(dialog(page)).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Assign' })).toBeFocused();
});

test('closes on a press outside', async ({ page }) => {
  await openStory(page, story('playground'));
  await openPicker(page, 'To do');
  await page.mouse.click(5, 300);
  await expect(dialog(page)).toHaveCount(0);
});

test('stands by its anchor and returns focus to what opened it', async ({ page }) => {
  await openStory(page, story('anchored'));
  // Found behind the open dialog too, which hides the page from screen readers.
  const button = page.getByRole('button', {
    name: 'Status of Fix the login',
    includeHidden: true,
  });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(input(page)).toBeFocused();
  await settle(page);
  const row = (await button.locator('..').boundingBox())!;
  const panel = (await dialog(page).boundingBox())!;
  expect(panel.y - row.y - row.height).toBeCloseTo(8, 0);
  expect(panel.x + panel.width).toBeCloseTo(row.x + row.width, 0);
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(button).toBeFocused();
});

test.describe('motion', () => {
  const targets = { popup, viewport, search };

  test('opens and closes smoothly', async ({ page }) => {
    await openStory(page, story('playground'));
    await expectSmooth(
      await recordMotion(page, {
        targets: { popup },
        action: async () => {
          await page.getByRole('button', { name: 'To do' }).click();
          await dialog(page).waitFor();
        },
      }),
    );
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { popup },
        action: async () => {
          await page.keyboard.press('Escape');
          await dialog(page).waitFor({ state: 'detached' });
        },
      }),
    );
  });

  test('eases its height as a search takes options away and gives them back', async ({ page }) => {
    await openStory(page, story('groups'));
    await openPicker(page, 'Assign');
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: async () => {
          await page.keyboard.type('jan');
          await expect(page.getByRole('option')).toHaveCount(1);
        },
      }),
    );
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: async () => {
          await page.keyboard.press('ControlOrMeta+a');
          await page.keyboard.press('Backspace');
          await expect(option(page, /Anna/)).toBeVisible();
        },
      }),
    );
  });

  test.describe('reduced', () => {
    test.use(emulate.reducedMotion);
    test('only fades', async ({ page }) => {
      await openStory(page, story('playground'));
      await expectSmooth(
        await recordMotion(page, {
          targets: { popup },
          action: async () => {
            await page.getByRole('button', { name: 'To do' }).click();
            await dialog(page).waitFor();
          },
        }),
        { reducedMotion: true },
      );
    });
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test('outlines the popup and the highlighted row', async ({ page }) => {
    await openStory(page, story('groups'));
    await openPicker(page, 'Assign');
    await expect(dialog(page)).toHaveCSS('outline-style', 'solid');
    await expect(highlighted(page)).toHaveCSS('outline-style', 'solid');
    // Square corners in a rounded popup, if the list had an edge of its own.
    await expect(page.locator(viewport)).toHaveCSS('outline-style', 'none');
  });
});

for (const [name, setting] of [
  ['320px wide', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(setting);
    test('fits, right to left too', async ({ page }) => {
      await openStory(page, story('groups'), { dir: 'rtl' });
      await openPicker(page, 'Assign');
      await expectNoHorizontalScroll(page);
      await expectTargetSize(page.getByRole('option'));
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);
  test('opens and picks by taps', async ({ page }) => {
    await openStory(page, story('playground'));
    await page.getByRole('button', { name: 'To do' }).tap();
    await option(page, 'Done').tap();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Done' })).toBeVisible();
  });
});

for (const theme of ['light', 'dark'] as const) {
  test(`is accessible open, in ${theme}`, async ({ page }) => {
    await openStory(page, story('groups'), { theme });
    await openPicker(page, 'Assign');
    await expectNoAxeViolations(page);
    await openStory(page, story('create-unavailable'), { theme });
    await openPicker(page, /Labels/);
    await page.keyboard.type('new one');
    await expect(option(page, 'Create “new one”')).toBeVisible();
    await settle(page);
    await expectNoAxeViolations(page);
  });
}

test('has accessible stories', async ({ page }) => {
  await checkStoriesA11y(page, 'Overlays/Picker');
});
