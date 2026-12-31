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
  pressTab,
  recordMotion,
  settle,
  systemColor,
  tabTo,
  test,
} from '../../../test/browser';

// What a picker without a `locale` writes is the browser's: most tests here
// read British dates.
test.use({ locale: 'en-GB' });

const field = (page: Page) => page.getByRole('combobox').first();
const popup = (page: Page) => page.getByRole('dialog');
const trigger = (page: Page) => page.getByRole('button', { name: /^(Choose|Change) date/ }).first();
const day = (scope: Page | Locator, date: string) =>
  scope.locator(`[data-state='current'] [aria-label*=', ${date}']`);
const next = (scope: Page | Locator) => scope.getByRole('button', { name: 'Next month' });
const previous = (scope: Page | Locator) => scope.getByRole('button', { name: 'Previous month' });
const title = (scope: Page | Locator) => scope.locator('[aria-live="polite"]').first();

const boxOf = async (locator: Locator) => (await locator.boundingBox())!;

/** A month as the pager numbers it. */
const month = (year: number, value: number) => year * 12 + value - 1;
const layer = (year: number, value: number) => `[data-month="${month(year, value)}"]`;
/** The band of the week that has the date in it. */
const band = (date: string) => `[role=row]:has([aria-label*=", ${date}"]) [data-range-band]`;

test('has the measures of the design', async ({ page }) => {
  await openStory(page, 'forms-datepicker--single-calendar');
  const calendar = await boxOf(page.getByTestId('cal'));
  expect(calendar.width).toBe(312);
  expect(calendar.height).toBe(324);
  const cell = await boxOf(day(page, '14 December 2026'));
  expect([cell.width, cell.height]).toEqual([40, 40]);
  await expect(page.getByTestId('cal')).toHaveCSS('border-radius', '24px');

  await openStory(page, 'forms-datepicker--open');
  expect((await boxOf(popup(page))).width).toBe(312);
  await expect(popup(page)).toHaveCSS('border-radius', '24px');
});

test('moves through the popup by keyboard and gives the focus back', async ({ page }) => {
  await openStory(page, 'forms-datepicker--playground');
  await tabTo(page, field(page));
  await page.keyboard.press('ArrowDown');
  await expect(day(page, '27 December 2026')).toBeFocused();
  await settle(page);
  await expectFocusVisible(day(page, '27 December 2026'));

  await page.keyboard.press('ArrowRight');
  await expect(day(page, '28 December 2026')).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect(day(page, '28 January 2027')).toBeFocused();
  await expect(title(popup(page))).toHaveText('January 2027');
  await page.keyboard.press('Enter');
  await expect(popup(page)).toBeHidden();
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue('28 January 2027');

  await page.keyboard.press('ArrowDown');
  await expect(day(page, '28 January 2027')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(popup(page)).toBeHidden();
  await expect(field(page)).toBeFocused();
});

test('mirrors the arrows and the buttons right to left', async ({ page }) => {
  await openStory(page, 'forms-datepicker--playground', { dir: 'rtl' });
  await field(page).focus();
  await page.keyboard.press('ArrowDown');
  await expect(day(page, '27 December 2026')).toBeFocused();
  await settle(page);
  await page.keyboard.press('ArrowLeft');
  await expect(day(page, '28 December 2026')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(day(page, '27 December 2026')).toBeFocused();

  // Previous is on the right, and the days of a week run from the right.
  expect((await boxOf(previous(page))).x).toBeGreaterThan((await boxOf(next(page))).x);
  const monday = await boxOf(day(page, '21 December 2026'));
  const sunday = await boxOf(day(page, '27 December 2026'));
  expect(monday.x).toBeGreaterThan(sunday.x);
});

test('opens by a press with the focus left in the input', async ({ page }) => {
  await openStory(page, 'forms-datepicker--playground');
  // Something for Tab to go on to.
  await page.locator('#storybook-root').evaluate((root) => {
    const button = document.createElement('button');
    button.textContent = 'After';
    root.append(button);
  });
  await field(page).click();
  await expect(popup(page)).toBeVisible();
  await expect(field(page)).toBeFocused();
  // Typing goes on, and the calendar follows a date written in full.
  await page.keyboard.type('3/4/2027');
  await expect(title(popup(page))).toHaveText('April 2027');
  await expect(day(popup(page), '3 April 2027')).toHaveAttribute('aria-selected', 'true');
  await pressTab(page);
  await expect(popup(page)).toBeHidden();
  await expect(field(page)).toHaveValue('3 April 2027');
  await expect(page.getByRole('button', { name: 'Clear date' })).toBeFocused();
  await pressTab(page);
  await expect(page.getByRole('button', { name: 'After' })).toBeFocused();

  await page.locator('label').filter({ hasText: 'Due date' }).click();
  await expect(field(page)).toBeFocused();
  await settle(page);
  await expect(popup(page)).toBeHidden();
});

test('closes on a press outside, not on one of the field', async ({ page }) => {
  await openStory(page, 'forms-datepicker--playground');
  await trigger(page).click();
  await expect(popup(page)).toBeVisible();
  await settle(page);
  await field(page).click();
  await expect(popup(page)).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(popup(page)).toBeHidden();
});

test('opens and closes smoothly', async ({ page }) => {
  await openStory(page, 'forms-datepicker--playground');
  await field(page).focus();
  const targets = { popup: '[role=dialog]' };
  await expectSmooth(
    await recordMotion(page, { targets, action: () => page.keyboard.press('ArrowDown') }),
  );
  await settle(page);
  await expectSmooth(
    await recordMotion(page, { targets, action: () => page.keyboard.press('Escape') }),
  );
  await expect(popup(page)).toBeHidden();
});

test('slides from month to month, both ways', async ({ page }) => {
  await openStory(page, 'forms-datepicker--single-calendar');
  const grid = page.locator('[role=grid]');
  const at = await boxOf(day(page, '14 December 2026'));

  let targets = { old: layer(2026, 12), new: layer(2027, 1), grid: '[role=grid]' };
  let recording = await recordMotion(page, { targets, action: () => next(page).click() });
  await expectSmooth(recording);
  // Forward, the old month leaves to the start and the new one comes from the end.
  const early = recording.frames.find((frame) => frame.targets.new)!.targets;
  expect(early.new!.x).toBeGreaterThan(recording.settled.new!.x);
  await settle(page);
  await expect(grid.locator('[data-month]')).toHaveCount(1);
  await expect(title(page)).toHaveText('January 2027');

  targets = { old: layer(2027, 1), new: layer(2026, 12), grid: '[role=grid]' };
  recording = await recordMotion(page, { targets, action: () => previous(page).click() });
  await expectSmooth(recording);
  const back = recording.frames.find((frame) => frame.targets.new)!.targets;
  expect(back.new!.x).toBeLessThan(recording.settled.new!.x);
  await settle(page);
  await expect(grid.locator('[data-month]')).toHaveCount(1);
  expect(await boxOf(day(page, '14 December 2026'))).toEqual(at);
});

test('keeps up with fast presses, and with a turn back', async ({ page }) => {
  await openStory(page, 'forms-datepicker--single-calendar');
  const grid = page.locator('[role=grid]');
  const targets = {
    december: layer(2026, 12),
    january: layer(2027, 1),
    february: layer(2027, 2),
    march: layer(2027, 3),
  };
  const press = async (buttons: Locator[]) => {
    for (const button of buttons) {
      await button.click();
      await page.evaluate(() => new Promise((frame) => setTimeout(frame, 30)));
    }
  };
  // The layers in between come and go before they are fully seen.
  const passing = { allowReturn: true, ignore: ['abrupt-exit' as const] };

  await expectSmooth(
    await recordMotion(page, {
      targets,
      slowDown: 1,
      action: () => press([next(page), next(page), next(page)]),
    }),
    passing,
  );
  await settle(page);
  await expect(title(page)).toHaveText('March 2027');
  await expect(grid.locator('[data-month]')).toHaveCount(1);
  await expect(grid.locator('[data-month]')).toHaveCSS('opacity', '1');
  await expect(grid.locator('[data-month]')).toHaveCSS('translate', '0px');

  await expectSmooth(
    await recordMotion(page, {
      targets: { january: targets.january, february: targets.february, march: targets.march },
      slowDown: 1,
      action: () => press([previous(page), next(page), previous(page), previous(page)]),
    }),
    // A month turned back to does turn round.
    { allowReturn: true, ignore: ['abrupt-exit', 'backward', 'jitter'] },
  );
  await settle(page);
  await expect(title(page)).toHaveText('January 2027');
  await expect(grid.locator('[data-month]')).toHaveCount(1);
  await expect(grid.locator('[data-month]')).toHaveAttribute('data-month', String(month(2027, 1)));
  await expect(grid.locator('[data-month]')).toHaveCSS('translate', '0px');
});

test('eases between months of four, five and six weeks', async ({ page }) => {
  await openStory(page, 'forms-datepicker--weeks');
  const targets = { grid: '[role=grid]', below: '#storybook-root p' };
  const height = async () => (await boxOf(page.locator('[role=grid]'))).height;
  const step = async () => {
    await expectSmooth(await recordMotion(page, { targets, action: () => next(page).click() }));
    await settle(page);
    return height();
  };

  const five = await height();
  // February 2027 has four weeks, March five again.
  expect(await step()).toBe(five - 44);
  expect(await step()).toBe(five);
  await step(); // April
  // May 2027 has six.
  expect(await step()).toBe(five + 44);
});

test('has the popup follow the height of the month', async ({ page }) => {
  await openStory(page, 'forms-datepicker--playground');
  await field(page).focus();
  await page.keyboard.press('ArrowDown');
  await settle(page);
  await next(page).click();
  await settle(page);

  const targets = { popup: '[role=dialog]', grid: '[role=dialog] [role=grid]' };
  // February has a week less than January, March one more again.
  for (let turn = 0; turn < 2; turn++) {
    const recording = await recordMotion(page, { targets, action: () => next(page).click() });
    await expectSmooth(recording);
    // The surface never cuts off what it holds.
    for (const { targets } of recording.frames) {
      const { popup, grid } = targets;
      if (!popup || !grid) continue;
      expect(popup.y + popup.height).toBeGreaterThanOrEqual(grid.y + grid.height - 2);
      // Nor does it trail behind: the padding under the days stays.
      expect(popup.y + popup.height - (grid.y + grid.height)).toBeGreaterThan(8);
    }
    await settle(page);
  }
});

test('grows the band of a range to the day pointed at', async ({ page }) => {
  await openStory(page, 'forms-datepicker--range-with-footer');
  await day(page, '15 December 2026').click();
  await day(page, '17 December 2026').hover();
  await settle(page);

  const targets = { first: band('14 December 2026'), second: band('21 December 2026') };
  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: () => day(page, '19 December 2026').hover(),
    }),
  );
  await settle(page);
  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: () => day(page, '23 December 2026').hover(),
    }),
  );
  await settle(page);
  const second = await boxOf(page.locator(targets.second));
  const monday = await boxOf(day(page, '21 December 2026'));
  const wednesday = await boxOf(day(page, '23 December 2026'));
  expect(Math.round(second.x)).toBe(Math.round(monday.x));
  // To the middle of the last day.
  expect(second.x + second.width).toBeCloseTo(wednesday.x + wednesday.width / 2, 0);

  // Back again, the second week empties.
  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: () => day(page, '17 December 2026').hover(),
    }),
  );
  await settle(page);
  await expect(page.locator(targets.second)).toHaveCSS('opacity', '0');
});

test('rounds the band where it wraps and where the month ends', async ({ page }) => {
  await openStory(page, 'forms-datepicker--range-calendar');
  const radii = (date: string) =>
    page.locator(band(date)).evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.borderStartStartRadius, style.borderStartEndRadius].map((value) =>
        Math.min(parseFloat(value), 20),
      );
    });
  // From the 9th: the range's own end has no rounding under its circle to speak
  // of, the end of the week does.
  expect((await radii('9 December 2026'))[1]).toBe(20);
  expect(await radii('16 December 2026')).toEqual([20, 20]);
  // The last week of December stops with the month, on Thursday.
  const last = await boxOf(page.locator(band('31 December 2026')));
  const thursday = await boxOf(day(page, '31 December 2026'));
  expect(last.x + last.width).toBeCloseTo(thursday.x + thursday.width, 0);
  expect(await radii('31 December 2026')).toEqual([20, 20]);
});

test('counts the days in the footer and applies them', async ({ page }) => {
  await openStory(page, 'forms-datepicker--range-with-footer');
  const apply = page.getByRole('button', { name: 'Apply' });
  await expect(apply).toBeDisabled();
  await day(page, '14 December 2026').click();
  await expect(apply).toBeDisabled();
  await day(page, '18 December 2026').click();
  await expect(page.getByText('5 days').first()).toBeVisible();
  await expect(page.locator('output')).toHaveText('Applied: nothing yet');
  await apply.click();
  await expect(page.locator('output')).toHaveText('Applied: 14 to 18');
});

test('takes a range and its presets in the popup', async ({ page }) => {
  await openStory(page, 'forms-datepicker--range-with-presets');
  await field(page).focus();
  await page.keyboard.press('ArrowDown');
  await settle(page);
  await expect(popup(page)).toBeVisible();
  expect((await boxOf(popup(page))).width).toBe(512);

  await popup(page).getByRole('radio', { name: 'Yesterday' }).click();
  await expect(popup(page).getByRole('radio', { name: 'Yesterday' })).toBeChecked();
  await expect(popup(page)).toBeVisible();
  await popup(page).getByRole('button', { name: 'Apply' }).click();
  await expect(popup(page)).toBeHidden();
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue('26 December 2026');
});

test.describe('a German browser', () => {
  test.use({ locale: 'de-DE' });

  test('writes dates in its language, as it does times', async ({ page }) => {
    await openStory(page, 'forms-datepicker--range-in-field');
    await expect(field(page)).toHaveValue(/^14\.\s?–\s?18\. Dezember 2026$/);
    await field(page).click();
    await expect(title(popup(page))).toHaveText('Dezember 2026');
  });
});

test('keeps a range off the days that cannot be picked', async ({ page }) => {
  await openStory(page, 'forms-datepicker--range-constraints');
  await field(page).click();
  await day(popup(page), '17 December 2026').click();
  await day(popup(page), '18 December 2026').hover();
  await settle(page);
  // The band does not reach over the weekend: it fades away.
  await expectSmooth(
    await recordMotion(page, {
      targets: { band: band('17 December 2026') },
      action: () => day(popup(page), '22 December 2026').hover(),
    }),
  );
  await expect(page.locator(band('17 December 2026'))).toHaveAttribute('data-empty', '');
  await day(popup(page), '22 December 2026').click();
  await expect(day(popup(page), '22 December 2026')).toHaveAttribute('aria-selected', 'true');
  await expect(day(popup(page), '17 December 2026')).toHaveAttribute('aria-selected', 'false');
  await day(popup(page), '23 December 2026').click();
  await popup(page).getByRole('button', { name: 'Apply' }).click();
  await expect(field(page)).toHaveValue(/^22\s?–\s?23 December 2026$/);

  await field(page).fill('17 December 2026 – 22 December 2026');
  await field(page).blur();
  await expect(
    page.getByText('The range includes a date that is not available', { exact: true }),
  ).toBeVisible();
  await expect(field(page)).toHaveAttribute('aria-invalid', 'true');
});

test('shows an error for text that is no date, and takes it back', async ({ page }) => {
  await openStory(page, 'forms-datepicker--playground');
  await field(page).focus();
  await page.keyboard.type('soon');
  const message = page.getByText('Enter a valid date', { exact: true });
  await page.keyboard.press('Tab');
  await expect(message).toBeVisible();
  await expect(field(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(field(page)).toHaveValue('soon');
  await settle(page);
  await field(page).fill('1 May 2027');
  await field(page).blur();
  await expect(message).toBeHidden();
  await expect(field(page)).not.toHaveAttribute('aria-invalid', 'true');
});

test('shows the loading line of a field and moves nothing', async ({ page }) => {
  await openStory(page, 'forms-datepicker--motion');
  const before = await boxOf(page.locator('[data-field-control]'));
  await page.getByRole('button', { name: 'Load' }).click();
  await expect(page.locator('[data-field-loading]')).toHaveCount(1);
  expect(await boxOf(page.locator('[data-field-control]'))).toEqual(before);
  await expect(page.locator('[data-field-loading]')).toHaveCount(0);
});

test('submits and resets with its form', async ({ page }) => {
  await openStory(page, 'forms-datepicker--in-form');
  const save = page.getByRole('button', { name: 'Save' });
  const due = page.getByRole('combobox', { name: 'Due date' });
  await save.click();
  // Required and empty: the browser holds it back.
  await expect(page.locator('output')).toHaveText('');
  await expect(due).toBeFocused();

  await due.fill('31.12.2026');
  await save.click();
  await expect(page.locator('output')).toHaveText(
    'due=2026-12-31&holiday=2026-12-14&holiday=2026-12-18&born=',
  );
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(due).toHaveValue('');
});

test('fits 320px, popup and presets too', async ({ page }) => {
  await page.setViewportSize(emulate.reflow.viewport);
  await openStory(page, 'forms-datepicker--range-with-presets');
  await expectNoHorizontalScroll(page);
  await trigger(page).click();
  await settle(page);
  const box = await boxOf(popup(page));
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(box.y + box.height).toBeLessThanOrEqual(640);
  await expectNoHorizontalScroll(page);
  // The presets are above the calendar, and all of it can be scrolled to.
  await popup(page).getByRole('button', { name: 'Apply' }).scrollIntoViewIfNeeded();
  await expect(popup(page).getByRole('button', { name: 'Apply' })).toBeInViewport();

  for (const story of ['all-states', 'examples', 'long-content']) {
    await openStory(page, `forms-datepicker--${story}`);
    await expectNoHorizontalScroll(page);
  }
});

test.describe('at 200% zoom', () => {
  test.use(emulate.zoom200);

  test('keeps the popup on the screen and reachable', async ({ page }) => {
    await openStory(page, 'forms-datepicker--playground');
    await field(page).focus();
    await page.keyboard.press('ArrowDown');
    await settle(page);
    const box = await boxOf(popup(page));
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(360);
    await page.keyboard.press('ArrowDown');
    await expect(day(page, '3 January 2027')).toBeInViewport();
    await expectNoHorizontalScroll(page);
  });
});

test.describe('on a touch screen', () => {
  test.use(emulate.touch);
  test.skip(({ browserName }) => browserName === 'firefox', 'no touch emulation');

  test('opens by a tap without bringing up the keyboard', async ({ page }) => {
    await openStory(page, 'forms-datepicker--playground');
    await field(page).tap();
    await expect(popup(page)).toBeVisible();
    await settle(page);
    await expect(field(page)).not.toBeFocused();
    await day(page, '29 December 2026').tap();
    await expect(popup(page)).toBeHidden();
    await expect(field(page)).toHaveValue('29 December 2026');
    await expect(field(page)).not.toBeFocused();
  });

  test('has days and buttons big enough for a finger', async ({ page }) => {
    await openStory(page, 'forms-datepicker--single-calendar');
    await expectTargetSize(page.locator('[role=gridcell]'), 40);
    await expectTargetSize(page.getByRole('button'), 24);
  });
});

test.describe('in a container', () => {
  for (const name of ['Departure', 'Stay']) {
    test(`${name} opens there, by its field, and the page stays`, async ({ page }) => {
      await openStory(page, 'forms-datepicker--in-container');
      const input = page.getByRole('combobox', { name });
      await input.evaluate((element) => element.scrollIntoView({ block: 'center' }));
      const scrolled = () => page.evaluate(() => window.scrollY);
      const before = await scrolled();
      expect(before).toBeGreaterThan(0);

      await expectSmooth(
        await recordMotion(page, {
          targets: { popup: '[role=dialog]' },
          action: async () => {
            await input.press('ArrowDown');
            await popup(page).waitFor();
          },
        }),
      );
      await expect(page.getByTestId('container').getByRole('dialog')).toBeVisible();
      await expect(day(page, '27 December 2026')).toBeFocused();
      expect(await scrolled()).toBe(before);

      await page.keyboard.press('Escape');
      await expect(popup(page)).toHaveCount(0);
      await expect(input).toBeFocused();
      expect(await scrolled()).toBe(before);
    });
  }
});

test.describe('a range with presets on a short screen', () => {
  test.use({ viewport: { width: 390, height: 600 } });
  const presets = (page: Page) => popup(page).getByRole('radiogroup');
  const picked = (page: Page) => popup(page).locator("[data-state='current'] [tabindex='0']");
  const open = async (page: Page) => {
    await openStory(page, 'forms-datepicker--range-with-presets');
    await page.getByRole('button', { name: /^Change dates/ }).click();
    await settle(page);
  };

  test('opens at its top for a pointer, with Apply in sight', async ({ page }) => {
    await open(page);
    await expect(picked(page)).toBeFocused();
    await expect(presets(page)).toBeInViewport({ ratio: 1 });
    await expect(popup(page).getByRole('button', { name: 'Apply' })).toBeInViewport({ ratio: 1 });
    // A key brings the day it moves to into sight.
    await page.keyboard.press('ArrowRight');
    await expect(picked(page)).toBeFocused();
    await expect(picked(page)).toBeInViewport({ ratio: 1 });
  });

  test('shows the day in focus when a key opened it', async ({ page }) => {
    await openStory(page, 'forms-datepicker--range-with-presets');
    await page.getByRole('combobox').focus();
    await page.keyboard.press('ArrowDown');
    await settle(page);
    await expect(picked(page)).toBeFocused();
    await expect(picked(page)).toBeInViewport({ ratio: 1 });
  });
});

test.describe('as a sheet on a phone', () => {
  test.use(emulate.touch);
  test.skip(({ browserName }) => browserName === 'firefox', 'no touch emulation');

  /** Flush with the bottom edge and as wide as the screen. */
  async function expectSheet(page: Page) {
    await settle(page);
    const box = await boxOf(popup(page));
    const screen = page.viewportSize()!;
    expect(Math.round(box.x)).toBe(0);
    expect(Math.round(box.width)).toBe(screen.width);
    expect(Math.round(box.y + box.height)).toBe(screen.height);
  }

  for (const name of ['Departure', 'Stay']) {
    test(`${name} slides up and down, and fits`, async ({ page }) => {
      await openStory(page, 'forms-datepicker--sheet');
      const input = page.getByRole('combobox', { name });
      await expectSmooth(
        await recordMotion(page, {
          targets: { popup: '[role=dialog]' },
          action: async () => {
            await input.tap();
            await popup(page).waitFor();
          },
        }),
      );
      await expectSheet(page);
      await expectNoHorizontalScroll(page);
      await expectNoAxeViolations(page);
      await expectSmooth(
        await recordMotion(page, {
          targets: { popup: '[role=dialog]' },
          action: async () => {
            await page.keyboard.press('Escape');
            await popup(page).waitFor({ state: 'hidden' });
          },
        }),
      );
    });
  }

  test('a picker that says no stays by its field, under a provider too', async ({ page }) => {
    await openStory(page, 'forms-datepicker--sheet');
    await page.getByRole('combobox', { name: 'Return' }).tap();
    await settle(page);
    expect((await boxOf(popup(page))).width).toBeLessThan(page.viewportSize()!.width);
  });
});

test.describe('the clear button', () => {
  const clear = (page: Page, name = 'Due date') =>
    page
      .locator('[data-field-control]')
      .filter({ has: page.getByRole('combobox', { name }) })
      .getByRole('button', { name: /^Clear dates?$/ });
  const combobox = (page: Page, name: string) => page.getByRole('combobox', { name });
  const targets = { clear: '[data-date-end] button' };

  for (const reducedMotion of [false, true]) {
    test(`comes and goes smoothly${reducedMotion ? ' under reduced motion' : ''}`, async ({
      page,
    }) => {
      await openStory(page, 'forms-datepicker--playground', { reducedMotion });
      await field(page).focus();
      await settle(page);
      await expectSmooth(
        await recordMotion(page, {
          targets,
          action: async () => {
            await field(page).fill('31/12/2026');
            await page.locator(targets.clear).waitFor();
          },
        }),
        { reducedMotion },
      );
      await page.keyboard.press('Escape');
      await settle(page);
      await expectSmooth(
        await recordMotion(page, {
          targets,
          action: async () => {
            await clear(page).click();
            await page.locator(targets.clear).waitFor({ state: 'detached' });
          },
        }),
        { reducedMotion },
      );
    });
  }

  test('keeps the focus in the open calendar on Tab', async ({ page }) => {
    await openStory(page, 'forms-datepicker--clearable');
    const name = 'Due date, md';
    await tabTo(page, combobox(page, name));
    await page.keyboard.press('ArrowDown');
    await expect(popup(page)).toBeVisible();
    // Round the whole calendar and then some, both ways.
    for (const shift of [false, true]) {
      for (let step = 0; step < 8; step++) {
        await pressTab(page, { shift });
        await expect(popup(page).locator(':focus')).toHaveCount(1);
      }
    }
  });

  test('is the Tab stop after the input, and hands focus back to it', async ({ page }) => {
    await openStory(page, 'forms-datepicker--clearable');
    const name = 'Due date, md';
    await tabTo(page, combobox(page, name));
    await pressTab(page);
    await expect(clear(page, name)).toBeFocused();
    await expectFocusVisible(clear(page, name));
    await page.keyboard.press('Enter');
    await expect(combobox(page, name)).toHaveValue('');
    await expect(combobox(page, name)).toBeFocused();
    await expect(popup(page)).toHaveCount(0);
  });

  test('empties the field on a press, without opening the calendar', async ({ page }) => {
    await openStory(page, 'forms-datepicker--clearable');
    await clear(page, 'Holiday').click();
    await expect(combobox(page, 'Holiday')).toHaveValue('');
    await expect(combobox(page, 'Holiday')).toBeFocused();
    await settle(page);
    await expect(popup(page)).toHaveCount(0);
  });

  test('empties the field with the calendar open, which stays', async ({ page }) => {
    await openStory(page, 'forms-datepicker--clearable');
    const name = 'Due date, md';
    await combobox(page, name).click();
    await expect(popup(page)).toBeVisible();
    await settle(page);
    // The calendar is under the field, and leaves the button in reach.
    await clear(page, name).click();
    await expect(combobox(page, name)).toHaveValue('');
    await expect(combobox(page, name)).toBeFocused();
    await settle(page);
    await expect(popup(page)).toBeVisible();
    await expect(popup(page).locator('[data-selected]')).toHaveCount(0);
  });

  test('keeps the measures of an empty field, and fits its own', async ({ page }) => {
    await openStory(page, 'forms-datepicker--clearable');
    // From the end of the input to that of the pill: the padding of the design.
    const inset = async (name: string) => {
      const input = await boxOf(combobox(page, name));
      const pill = await boxOf(
        page.locator('[data-field-control]').filter({ has: combobox(page, name) }),
      );
      return Math.round(pill.x + pill.width - input.x - input.width);
    };
    expect(await inset('Empty')).toBe(16);
    for (const [name, size] of [
      ['Due date, sm', 24],
      ['Due date, md', 32],
      ['Due date, lg', 40],
    ] as const) {
      const box = await boxOf(clear(page, name));
      expect([box.width, box.height]).toEqual([size, size]);
    }
    await expectTargetSize(page.getByRole('button', { name: /^Clear/ }));
    await expectNoAxeViolations(page);
  });

  test('sits at the start of a right to left field', async ({ page }) => {
    await openStory(page, 'forms-datepicker--clearable', { dir: 'rtl' });
    const button = await boxOf(clear(page, 'Due date, md'));
    const input = await boxOf(combobox(page, 'Due date, md'));
    expect(button.x + button.width).toBeLessThanOrEqual(input.x);
  });

  test.describe('on a touch screen', () => {
    test.use(emulate.touch);
    test.skip(({ browserName }) => browserName === 'firefox', 'no touch emulation');

    test('empties the field by a tap, without bringing up the keyboard', async ({ page }) => {
      await openStory(page, 'forms-datepicker--clearable');
      const name = 'Due date, md';
      await clear(page, name).tap();
      await expect(combobox(page, name)).toHaveValue('');
      await expect(combobox(page, name)).not.toBeFocused();
      await expect(
        page
          .locator('[data-field-control]')
          .filter({ has: combobox(page, name) })
          .getByRole('button', { name: 'Choose date' }),
      ).toBeFocused();
      await settle(page);
      await expect(popup(page)).toHaveCount(0);
    });
  });
});

test.describe('in a dialog', () => {
  test('closes the calendar alone on Escape, and picks a date in it', async ({ page }) => {
    await openStory(page, 'forms-datepicker--in-modal');
    await page.getByRole('button', { name: 'Plan a trip' }).click();
    const modal = page.getByRole('dialog', { name: 'Plan a trip' });
    await expect(modal).toBeVisible();
    await settle(page);
    const departure = page.getByRole('combobox', { name: 'Departure' });
    await departure.focus();
    await page.keyboard.press('ArrowDown');
    const calendar = page.getByRole('dialog', { name: 'Choose date' });
    await expect(calendar).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(calendar).toBeHidden();
    await expect(modal).toBeVisible();
    await expect(departure).toBeFocused();

    await departure.click();
    await settle(page);
    await day(calendar, '29 December 2026').click();
    await expect(departure).toHaveValue('29 December 2026');
    await expect(modal).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
  });
});

test.describe('with reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('only fades: popup, month and band', async ({ page }) => {
    await openStory(page, 'forms-datepicker--playground', { reducedMotion: true });
    await field(page).focus();
    await expectSmooth(
      await recordMotion(page, {
        targets: { popup: '[role=dialog]' },
        action: () => page.keyboard.press('ArrowDown'),
      }),
      { reducedMotion: true },
    );
    await settle(page);

    await openStory(page, 'forms-datepicker--weeks', { reducedMotion: true });
    for (const [from, to] of [
      [1, 2],
      [2, 3],
    ] as const) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { old: layer(2027, from), new: layer(2027, to), below: '#storybook-root p' },
          action: () => next(page).click(),
        }),
        // What follows takes its new place at once.
        { reducedMotion: true, ignore: ['jump'] },
      );
      await settle(page);
    }

    await openStory(page, 'forms-datepicker--range-with-footer', { reducedMotion: true });
    await day(page, '15 December 2026').click();
    await day(page, '17 December 2026').hover();
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { second: band('21 December 2026') },
        action: () => day(page, '23 December 2026').hover(),
      }),
      { reducedMotion: true },
    );
  });
});

test.describe('in forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('marks the day picked, today and the range without its fills', async ({ page }) => {
    await openStory(page, 'forms-datepicker--range-with-footer', { forcedColors: true });
    await day(page, '14 December 2026').click();
    await day(page, '18 December 2026').click();
    await page.mouse.move(0, 0);
    await settle(page);
    const highlight = await systemColor(page, 'Highlight');
    await expect(day(page, '14 December 2026')).toHaveCSS('background-color', highlight);
    await expect(page.locator(band('14 December 2026'))).toHaveCSS('border-top-color', highlight);
    await expect(page.locator(band('14 December 2026'))).toHaveCSS('border-top-width', '1px');
    // Today has an edge to show for itself.
    await expect(day(page, '27 December 2026')).not.toHaveCSS('border-top-width', '0px');

    await day(page, '22 December 2026').focus();
    await page.keyboard.press('ArrowRight');
    await expect(day(page, '23 December 2026')).toHaveCSS('outline-style', 'solid');
  });
});

for (const zone of ['Pacific/Kiritimati', 'Pacific/Pago_Pago', 'America/Santiago']) {
  test.describe(`in ${zone}`, () => {
    test.use({ timezoneId: zone });

    test('picks and submits the day that was pressed', async ({ page }) => {
      await openStory(page, 'forms-datepicker--in-form');
      const due = page.getByRole('combobox', { name: 'Due date' });
      await due.focus();
      await page.keyboard.press('ArrowDown');
      await settle(page);
      // Santiago skips midnight of the first Sunday of September.
      await due.fill('6.09.2026');
      await page.keyboard.press('Enter');
      await expect(due).toHaveValue('6 September 2026');
      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page.locator('output')).toContainText('due=2026-09-06&holiday=2026-12-14');
    });
  });
}

test('has nothing for axe to find while open', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await openStory(page, 'forms-datepicker--range-with-presets', { theme });
    await page.getByRole('button', { name: /^Change dates/ }).click();
    await settle(page);
    await expectNoAxeViolations(page);
    await openStory(page, 'forms-datepicker--playground', { theme });
    await field(page).focus();
    await page.keyboard.press('ArrowDown');
    await settle(page);
    await expectNoAxeViolations(page);
  }
});

for (const [name, story, viewport] of [
  ['a phone on its side', 'range-in-field', { width: 667, height: 375 }],
  ['a phone, under the presets', 'range-with-presets', { width: 375, height: 667 }],
] as const) {
  test(`Apply and Cancel stay in sight on ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openStory(page, `forms-datepicker--${story}`);
    await trigger(page).first().click();
    await popup(page).waitFor();
    await settle(page);
    for (const answer of ['Apply', 'Cancel']) {
      await expect(popup(page).getByRole('button', { name: answer })).toBeInViewport({ ratio: 1 });
    }
  });
}
