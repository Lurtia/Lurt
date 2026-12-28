import type { Locator, Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  expectTargetSize,
  openStory,
  recordMotion,
  settle,
  systemColor,
  tabTo,
  test,
} from '../../../test/browser';

const box = (page: Page) => page.getByRole('searchbox');
const control = (page: Page) => page.locator('[data-field-control]');
const clear = (page: Page) => page.getByRole('button', { name: 'Clear search' });

const boxOf = async (locator: Locator) => (await locator.boundingBox())!;

test('is a search box that its placeholder names', async ({ page }) => {
  await openStory(page, 'forms-searchinput--shortcut');
  await expect(page.getByRole('searchbox', { name: 'Search, sm' })).toBeVisible();
  await openStory(page, 'forms-searchinput--all-states');
  await expect(page.getByRole('searchbox').first()).toHaveAttribute('placeholder', 'Search');
  await openStory(page, 'forms-searchinput--playground', { args: { 'aria-label': '' } });
  await expect(page.getByRole('searchbox', { name: 'Search' })).toBeVisible();
});

test('has the sizes of the design', async ({ page }) => {
  await openStory(page, 'forms-searchinput--all-states');
  for (const [size, height, icon, start, gap, button] of [
    ['sm', 32, 16, 12, 6, 24],
    ['md', 40, 16, 16, 8, 32],
    ['lg', 48, 20, 20, 8, 40],
  ] as const) {
    for (const variant of ['outline', 'filled']) {
      const cell = page.getByTestId(`filled-${variant}-${size}`);
      const field = await boxOf(cell.locator('[data-field-control]'));
      const magnifier = await boxOf(cell.locator('svg').first());
      const input = await boxOf(cell.getByRole('searchbox'));
      const x = await boxOf(cell.getByRole('button'));
      expect(field.height).toBe(height);
      expect(magnifier.width).toBe(icon);
      expect(magnifier.x - field.x).toBe(start);
      expect(input.x - (magnifier.x + magnifier.width)).toBe(gap);
      expect(x.width).toBe(button);
      expect(field.x + field.width - (x.x + x.width)).toBe(4);
      expect(x.y - field.y).toBe(4);
    }
  }
});

test('brings in the clear button and takes it away smoothly', async ({ page }) => {
  await openStory(page, 'forms-searchinput--playground');
  const targets = { button: '[data-search-end] button' };
  await box(page).focus();

  await expectSmooth(
    await recordMotion(page, { targets, action: () => page.keyboard.type('b') }),
  );
  await settle(page);
  await expectSmooth(
    await recordMotion(page, { targets, action: () => page.keyboard.press('Escape') }),
  );
  await expect(box(page)).toHaveValue('');
  await expect(clear(page)).toHaveCount(0);
});

test('cross-fades the key cap with the clear button, which stays at the end', async ({ page }) => {
  await openStory(page, 'forms-searchinput--motion');
  const targets = { key: '[data-search-end] kbd', button: '[data-search-end] button' };
  await box(page).focus();

  await expectSmooth(
    await recordMotion(page, { targets, action: () => page.keyboard.type('b') }),
  );
  await settle(page);
  await expect(page.locator('kbd')).toHaveCount(0);
  await expectSmooth(
    await recordMotion(page, { targets, action: () => page.keyboard.press('Backspace') }),
  );
  await expect(clear(page)).toHaveCount(0);
  await expect(page.locator('kbd')).toBeVisible();
});

test('leaves the magnifier and the X where they are while loading', async ({ page }) => {
  await openStory(page, 'forms-searchinput--motion');
  await box(page).fill('brand');
  const places = async () => [
    await boxOf(control(page).locator('svg').first()),
    await boxOf(clear(page)),
    await boxOf(box(page)),
  ];
  await expect(page.locator('[data-field-loading]')).toHaveCount(1);
  // The clear button is in place; the line's loop does not count.
  await settle(page);
  const loading = await places();
  await expect(page.locator('[data-field-loading]')).toHaveCount(0);
  await settle(page);
  expect(await places()).toEqual(loading);
});

test('clears by a press, and the focus stays in the input', async ({ page }) => {
  await openStory(page, 'forms-searchinput--in-form');
  await box(page).focus();
  await clear(page).click();
  await expect(box(page)).toHaveValue('');
  await expect(box(page)).toBeFocused();

  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(box(page)).toHaveValue('brand');
  await expect(clear(page)).toBeVisible();
});

test('reaches the clear button with the keyboard', async ({ page }) => {
  await openStory(page, 'forms-searchinput--in-form');
  await tabTo(page, clear(page));
  await expectFocusVisible(clear(page));
  await expectTargetSize(clear(page));
  await page.keyboard.press('Enter');
  await expect(box(page)).toHaveValue('');
  await expect(box(page)).toBeFocused();
});

test('keeps still with reduced motion', async ({ page }) => {
  await openStory(page, 'forms-searchinput--motion', { reducedMotion: true });
  await box(page).focus();
  await expectSmooth(
    await recordMotion(page, {
      targets: { key: '[data-search-end] kbd', button: '[data-search-end] button' },
      action: () => page.keyboard.type('b'),
    }),
    { reducedMotion: true },
  );
});

test('mirrors right to left, and reads ⌘K left to right', async ({ page }) => {
  await openStory(page, 'forms-searchinput--all-states', { dir: 'rtl' });
  const cell = page.getByTestId('filled-outline-md');
  const field = await boxOf(cell.locator('[data-field-control]'));
  const magnifier = await boxOf(cell.locator('svg').first());
  const x = await boxOf(cell.getByRole('button'));
  expect(field.x + field.width - (magnifier.x + magnifier.width)).toBe(16);
  expect(x.x - field.x).toBe(4);

  await openStory(page, 'forms-searchinput--shortcut', { dir: 'rtl' });
  await expect(page.locator('kbd').first().locator('..')).toHaveCSS('direction', 'ltr');
});

for (const theme of ['light', 'dark'] as const) {
  test(`its examples are accessible in the ${theme}`, async ({ page }) => {
    await openStory(page, 'forms-searchinput--examples', { theme });
    await expectNoAxeViolations(page);
  });
}

for (const [name, options] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(options);

    test('fits', async ({ page }) => {
      for (const story of ['long-content', 'examples']) {
        await openStory(page, `forms-searchinput--${story}`);
        await expectNoHorizontalScroll(page);
      }
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('clears by a tap', async ({ page }) => {
    await openStory(page, 'forms-searchinput--in-form');
    await clear(page).tap();
    await expect(box(page)).toHaveValue('');
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('gives the filled field an edge, and marks its focus', async ({ page }) => {
    await openStory(page, 'forms-searchinput--all-states');
    const field = page.getByTestId('default-filled-md').locator('[data-field-control]');
    await expect(field).toHaveCSS('border-top-color', await systemColor(page, 'CanvasText'));
    await page.getByTestId('default-filled-md').getByRole('searchbox').focus();
    await expect(field).toHaveCSS('outline-style', 'solid');
    await expect(field).toHaveCSS('outline-color', await systemColor(page, 'Highlight'));
  });
});
