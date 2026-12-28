// NativeTable in real browsers. Not covered here, and why:
// - forms, swipe, Escape and focus trapping: it has no value and opens no layer.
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
  systemColor,
  tabTo,
  test,
} from '../../../test/browser';

const open = (page: Page, story = 'playground', options?: Parameters<typeof openStory>[2]) =>
  openStory(page, `data-nativetable--${story}`, options);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const rows = {
  first: '[data-issue="LUR-12"] td:first-child',
  second: '[data-issue="LUR-31"]',
  moved: '[data-issue="LUR-7"] td:first-child',
  box: '[data-slot="native-table"]',
};
const order = (page: Page) =>
  page
    .locator('[data-issue]:not([data-exiting])')
    .evaluateAll((all) => all.map((row) => row.getAttribute('data-issue')));
const box = (page: Page, selector: string) =>
  page.locator('#storybook-root').locator(selector).boundingBox();

for (const theme of ['light', 'dark'] as const) {
  for (const story of ['playground', 'simple', 'row-states']) {
    test(`${story} has no accessibility violations, ${theme}`, async ({ page }) => {
      await open(page, story, { theme });
      await expectNoAxeViolations(page);
    });
  }
}

test('columns are as wide as their content', async ({ page }) => {
  await open(page);
  const key = await box(page, 'thead th:nth-child(1)');
  const title = await box(page, 'thead th:nth-child(2)');
  expect(title!.width).toBeGreaterThan(key!.width * 2);
});

test('rows are as high as those of Table', async ({ page }) => {
  await open(page);
  expect((await box(page, rows.second))!.height).toBe(68);
  await open(page, 'compact');
  expect((await box(page, rows.second))!.height).toBe(48);
  await open(page, 'playground', { args: { variant: 'simple', density: 'compact' } });
  expect((await box(page, rows.second))!.height).toBe(40);
});

test('sorts from the keyboard', async ({ page }) => {
  await open(page);
  const header = page.getByRole('columnheader', { name: 'Points' });
  await tabTo(page, button(page, 'Points'));
  await expectFocusVisible(button(page, 'Points'));
  await page.keyboard.press('Enter');
  await expect(header).toHaveAttribute('aria-sort', 'ascending');
  await expect.poll(() => order(page)).toEqual(['LUR-44', 'LUR-12', 'LUR-31', 'LUR-7']);
});

test('sorted rows slide to their places', async ({ page }) => {
  await open(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: { up: rows.moved, down: rows.first },
      action: () => button(page, 'Title').click(),
    }),
  );
});

test('a removed row fades, then the rows below and the box close up', async ({ page }) => {
  await open(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: { gone: rows.second, below: rows.moved, box: rows.box },
      action: async () => {
        await button(page, 'Delete LUR-31').click();
        await page.locator(rows.second).waitFor({ state: 'detached' });
      },
    }),
    // The row leaves the table whole once it has faded.
    { ignore: ['abrupt-exit'] },
  );
  await expectSmooth(
    await recordMotion(page, {
      targets: { back: rows.second, below: rows.moved, box: rows.box },
      action: () => button(page, 'Restore').click(),
    }),
  );
});

test('focus moves on from a removed row, and to the table after the last one', async ({ page }) => {
  await open(page);
  await button(page, 'Delete LUR-31').focus();
  await page.keyboard.press('Enter');
  await expect(button(page, 'Delete LUR-7')).toBeFocused();
  await expect(page.locator(rows.second)).toHaveCount(0);
  await expect(button(page, 'Delete LUR-7')).toBeFocused();
  for (const id of ['LUR-7', 'LUR-44', 'LUR-12']) {
    await expect(button(page, `Delete ${id}`)).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(page.getByRole('table', { name: 'Issues' })).toBeFocused();
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('rows fade and nothing moves', async ({ page }) => {
    await open(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { back: rows.second },
        action: () => button(page, 'Delete LUR-31').click(),
      }),
      { reducedMotion: true, ignore: ['abrupt-exit'] },
    );
    await expect(page.locator(rows.second)).toHaveCount(0);
  });
});

test('a narrow table scrolls in its own box, from the keyboard too', async ({ page }) => {
  await open(page, 'wide');
  const scroller = page.getByRole('group', { name: 'Deployments' });
  await tabTo(page, scroller);
  await expectFocusVisible(scroller);
  // WebKit lets the first arrow key after a focus go by, in any scrolling box.
  await expect(async () => {
    await page.keyboard.press('ArrowRight');
    await expect
      .poll(() => scroller.evaluate((node) => node.scrollLeft), { timeout: 500 })
      .toBeGreaterThan(0);
  }).toPass();
  await expectNoAxeViolations(page);
});

test('a table that fits is not a tab stop', async ({ page }) => {
  await open(page);
  await expect(page.locator(rows.box)).not.toHaveAttribute('tabindex');
});

test.describe('reflow', () => {
  test.use(emulate.reflow);

  test('the page does not scroll sideways', async ({ page }) => {
    await open(page);
    await settle(page);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test.use(emulate.forcedColors);

  test('a selected row has an edge of its own', async ({ page }) => {
    await open(page, 'row-states');
    const selected = page.locator('tr[data-selected] td').first();
    await expect(selected).toHaveCSS('border-top-color', await systemColor(page, 'Highlight'));
    await expect(page.locator('tbody tr:first-child td').first()).toHaveCSS(
      'border-top-color',
      await systemColor(page, 'CanvasText'),
    );
  });
});
