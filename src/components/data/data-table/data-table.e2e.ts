// The data table in real browsers. What `Table`, `FilterBar`, `Pagination` and
// `Menu` do on their own is covered by their tests: this is how they sit together.
import type { Page } from '@playwright/test';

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
  tabTo,
  test,
} from '../../../test/browser';

const open = (page: Page, story: string, options?: Parameters<typeof openStory>[2]) =>
  openStory(page, `data-datatable--${story}`, options);
const rows = (page: Page) =>
  page.locator('[data-slot=table-row][data-list-key]:not([data-exiting])');

test('sorts, filters and pages with the keyboard', async ({ page }) => {
  await open(page, 'playground');
  const amount = page.getByRole('button', { name: 'Amount' });
  await tabTo(page, amount);
  await expectFocusVisible(amount);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('columnheader', { name: 'Amount' })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );

  await page.getByRole('button', { name: /^Status/ }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menuitemcheckbox', { name: /Overdue/ }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Escape');
  await expect(page.getByText('Showing 1–6 of 8')).toBeVisible();

  await page.getByRole('button', { name: 'Page 2' }).focus();
  await page.keyboard.press('Enter');
  await expect(rows(page)).toHaveCount(2);
});

test('rows that leave and come back move smoothly', async ({ page }) => {
  await open(page, 'playground');
  await settle(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: { footer: '.shadow-soft-4 > div:last-child' },
      action: async () => {
        await page.getByRole('searchbox').fill('julia');
      },
    }),
  );
  await expect(rows(page)).toHaveCount(4);
});

test('the selection bar offers every match', async ({ page }) => {
  await open(page, 'playground');
  await page.getByRole('checkbox', { name: 'Select INV-1001' }).click();
  await page.getByRole('button', { name: 'Select all 34' }).click();
  await expect(page.getByText('34 selected').first()).toBeVisible();
  await settle(page);
  await expectNoAxeViolations(page);
});

test('a wide one is accessible in the dark', async ({ page }) => {
  await open(page, 'bulk-actions', { theme: 'dark' });
  await expectNoAxeViolations(page);
});

test.describe('narrow', () => {
  test.use(emulate.reflow);

  test('stacks into cards that sort and select', async ({ page }) => {
    await open(page, 'phone');
    await expectNoHorizontalScroll(page);
    await expect(page.getByRole('columnheader')).toHaveCount(0);

    await page.getByRole('button', { name: 'Sort' }).click();
    await page.getByRole('menuitemradio', { name: 'Amount, descending' }).click();
    await expect(page.getByRole('button', { name: 'Sort: Amount, descending' })).toBeVisible();

    await page.getByRole('checkbox', { name: 'Select all rows' }).click();
    await expect(page.getByText('6 selected').first()).toBeVisible();
    await settle(page);
    await expectNoAxeViolations(page);
  });

  test('stacks right to left', async ({ page }) => {
    await open(page, 'phone', { dir: 'rtl' });
    await expectNoHorizontalScroll(page);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('has targets big enough to press, and works with taps', async ({ page }) => {
    await open(page, 'phone');
    await expectTargetSize(page.getByRole('button', { name: /^(Sort|Status|Method|Actions)/ }));
    await page.getByRole('button', { name: 'Page 2' }).tap();
    await expect(page.getByText(/Showing 7–12 of 34/)).toBeVisible();
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('nothing moves when the rows change', async ({ page }) => {
    await open(page, 'playground');
    await expectSmooth(
      await recordMotion(page, {
        targets: { card: '.shadow-soft-4', footer: '.shadow-soft-4 > div:last-child' },
        action: async () => {
          await page.getByRole('button', { name: 'Page 2' }).click();
        },
      }),
      { reducedMotion: true },
    );
  });
});
