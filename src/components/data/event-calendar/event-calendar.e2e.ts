// The event calendar in real browsers. Not covered, and why:
// - forms: it holds no form value.
// - Escape and focus trapping: it opens no layer.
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
  openStory(page, `data-eventcalendar--${story}`, options);
const cell = (page: Page, date: string) =>
  page.getByRole('gridcell', { name: new RegExp(`${date} 2027`) });

test('moves through days and months with the keys', async ({ page }) => {
  await open(page, 'playground');
  const selected = cell(page, '17 March');
  await tabTo(page, selected);
  await expectFocusVisible(selected);
  await page.keyboard.press('ArrowDown');
  await expect(cell(page, '24 March')).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect(cell(page, '24 April')).toBeFocused();
  await expect(page.getByRole('heading', { name: 'April 2027', exact: true })).toBeVisible();
});

test('opens an event from its chip and from the list', async ({ page }) => {
  await open(page, 'playground');
  await page.locator('[data-chip=standup]').click();
  await expect(page.getByText('Opened: Standup')).toBeVisible();
  await page.getByRole('button', { name: /Team lunch/ }).click();
  await expect(page.getByText('Opened: Team lunch')).toBeVisible();
});

test('changes month and view smoothly', async ({ page }) => {
  await open(page, 'playground');
  const card = '.shadow-soft-4';
  for (const name of ['Next month', 'Previous month']) {
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { card },
        action: async () => {
          await page.getByRole('button', { name }).click();
        },
      }),
    );
  }
  await settle(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: { card },
      action: async () => {
        await page.getByRole('radio', { name: 'Week' }).click();
      },
    }),
  );
});

for (const theme of ['light', 'dark'] as const) {
  test(`both views are accessible, ${theme}`, async ({ page }) => {
    for (const story of ['playground', 'week']) {
      await open(page, story, { theme });
      await settle(page);
      await expectNoAxeViolations(page);
    }
  });
}

test('lays overlapping events side by side', async ({ page }) => {
  await open(page, 'week');
  const review = (await page.locator('button[data-event=review]:visible').boundingBox())!;
  const call = (await page.locator('button[data-event=call]:visible').boundingBox())!;
  expect(review.x + review.width).toBeLessThanOrEqual(call.x + 1);
});

test.describe('narrow', () => {
  test.use(emulate.reflow);

  test('shows dots in the month and a list for the week', async ({ page }) => {
    await open(page, 'phone');
    await expectNoHorizontalScroll(page);
    await expect(page.locator('[data-chip=standup]')).toBeHidden();
    await page.getByRole('radio', { name: 'Week' }).click();
    // The list under the month is still fading out beside it.
    await settle(page);
    await expect(page.getByRole('button', { name: /Standup/ })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test('keeps the keys working in the week list', async ({ page }) => {
    await open(page, 'phone-week');
    const day = page.getByRole('button', { name: /17 March 2027/ });
    await day.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: /18 March 2027/ })).toBeFocused();
  });

  test('right to left', async ({ page }) => {
    await open(page, 'phone', { dir: 'rtl' });
    await expectNoHorizontalScroll(page);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('selects a day with a tap, with targets big enough', async ({ page }) => {
    await open(page, 'phone');
    await cell(page, '18 March').tap();
    await expect(page.getByRole('button', { name: /Offsite/ })).toBeVisible();
    await expectTargetSize(page.getByRole('gridcell'), 40);
    await expectTargetSize(page.getByRole('button', { name: /month|Today/ }));
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('a new month only fades', async ({ page }) => {
    await open(page, 'playground');
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { title: 'h3' },
        action: async () => {
          await page.getByRole('button', { name: 'Next month' }).click();
        },
      }),
      { reducedMotion: true },
    );
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);

  test('shows focus on a day', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours');
    await open(page, 'playground', { forcedColors: true });
    const selected = cell(page, '17 March');
    await tabTo(page, selected);
    await expectFocusVisible(selected);
  });
});
