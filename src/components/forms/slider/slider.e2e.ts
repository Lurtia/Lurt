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
  swipe,
  systemColor,
  tabTo,
  test,
} from '../../../test/browser';

const slider = (page: Page, name = 'Zoom') => page.getByRole('slider', { name });
const thumbs = (page: Page) => page.locator('[data-index]');
const knob = (page: Page) => page.locator('[data-slider-knob]').first();
const fill = (page: Page) => page.locator('[data-slider-fill]').first();
const boxOf = async (locator: Locator) => (await locator.boundingBox())!;
const centre = async (locator: Locator) => {
  const box = await boxOf(locator);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const targets = { thumb: '[data-slider-knob]', fill: '[data-slider-fill]' };

/** The control, whose line the track is drawn across. */
const line = (page: Page) => fill(page).locator('xpath=../..');

test('has the sizes of the design', async ({ page }) => {
  await openStory(page, 'forms-slider--playground');
  const control = await boxOf(line(page));
  const mark = await boxOf(knob(page));
  const bar = await boxOf(fill(page));
  expect([mark.width, mark.height]).toEqual([20, 20]);
  expect(bar.height).toBe(6);
  expect(mark.y + mark.height / 2).toBe(bar.y + bar.height / 2);
  // The fill starts where the field does and ends at the thumb.
  expect(bar.x - 10).toBeCloseTo(control.x, 1);
  expect(bar.x + bar.width).toBeCloseTo(mark.x + mark.width / 2, 0);
  await expectTargetSize(thumbs(page));
});

test('keeps the thumb inside the field at both ends', async ({ page }) => {
  await openStory(page, 'forms-slider--playground');
  const control = await boxOf(line(page));
  await slider(page, 'Volume').focus();
  for (const [key, side] of [
    ['Home', 'start'],
    ['End', 'end'],
  ] as const) {
    await page.keyboard.press(key);
    await settle(page);
    const mark = await boxOf(knob(page));
    if (side === 'start') expect(mark.x).toBeCloseTo(control.x, 1);
    else expect(mark.x + mark.width).toBeCloseTo(control.x + control.width, 1);
  }
});

test('shows where focus is', async ({ page }) => {
  await openStory(page, 'forms-slider--playground');
  await tabTo(page, slider(page, 'Volume'));
  await expectFocusVisible(slider(page, 'Volume'), thumbs(page));
});

test('writes the value beside the label and follows the keys', async ({ page }) => {
  await openStory(page, 'forms-slider--examples');
  const price = page.getByRole('slider', { name: 'Price range Minimum' });
  await price.focus();
  await page.keyboard.press('ArrowRight');
  await expect(price).toHaveAttribute('aria-valuetext', '$130');
  await expect(page.getByText('$130 – $460')).toBeVisible();
});

test.describe('motion', () => {
  test('glides to a value set from outside', async ({ page }) => {
    await openStory(page, 'forms-slider--motion');
    const before = await boxOf(knob(page));
    const recording = await recordMotion(page, {
      targets,
      action: () => page.getByRole('button', { name: 'Set to 80' }).click(),
    });
    await expectSmooth(recording);
    expect((await boxOf(knob(page))).x).toBeGreaterThan(before.x + 100);
    // Not one step: the thumb is seen on the way.
    const places = new Set(recording.frames.map((frame) => Math.round(frame.targets.thumb!.x)));
    expect(places.size).toBeGreaterThan(5);
  });

  test('glides to where a key or a press on the track takes it', async ({ page }) => {
    await openStory(page, 'forms-slider--motion');
    await slider(page).focus();
    for (const key of ['PageUp', 'End', 'Home']) {
      const recording = await recordMotion(page, {
        targets,
        action: () => page.keyboard.press(key),
      });
      await expectSmooth(recording);
    }
    const track = await boxOf(line(page));
    const recording = await recordMotion(page, {
      targets,
      action: () => page.mouse.click(track.x + track.width * 0.7, track.y + track.height / 2),
    });
    await expectSmooth(recording);
    await expect(slider(page)).toHaveValue('72');
  });

  test('turns round when the value changes again on the way', async ({ page }) => {
    await openStory(page, 'forms-slider--motion');
    await slider(page).focus();
    const recording = await recordMotion(page, {
      targets,
      action: async () => {
        await page.keyboard.press('End');
        await page.waitForTimeout(60);
        await page.keyboard.press('Home');
      },
      slowDown: 1,
    });
    // Out and back is what was asked for; neither way may jump.
    await expectSmooth(recording, { ignore: ['backward'] });
  });

  test('stays under the pointer while dragged, and both settle', async ({ page }) => {
    await openStory(page, 'forms-slider--motion');
    const from = await centre(knob(page));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (const move of [40, 90, 60]) {
      await page.mouse.move(from.x + move, from.y);
      // At once: no frame in which the thumb is still on its way.
      const at = await centre(knob(page));
      expect(Math.abs(at.x - (from.x + move))).toBeLessThanOrEqual(2);
      const bar = await boxOf(fill(page));
      expect(bar.x + bar.width).toBeCloseTo(at.x, 0);
    }
    await page.mouse.up();
    // Gliding again afterwards.
    await slider(page).focus();
    const recording = await recordMotion(page, {
      targets,
      action: () => page.keyboard.press('End'),
    });
    await expectSmooth(recording);
  });

  test('glides between few steps also while dragged', async ({ page }) => {
    await openStory(page, 'forms-slider--variants');
    const from = await centre(knob(page));
    const track = await boxOf(line(page));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    const recording = await recordMotion(page, {
      targets,
      action: () => page.mouse.move(track.x + track.width * 0.8, from.y),
    });
    await page.mouse.up();
    await expectSmooth(recording);
    await expect(page.getByRole('slider', { name: 'Rating' })).toHaveValue('4');
  });

  test('brings the halo in and out', async ({ page }) => {
    await openStory(page, 'forms-slider--motion');
    const halo = { halo: '[data-index] > [aria-hidden]:first-child' };
    for (const action of [() => thumbs(page).hover(), () => page.mouse.move(0, 0)]) {
      await expectSmooth(await recordMotion(page, { targets: halo, action }));
    }
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('moves the thumb and the fill at once', async ({ page }) => {
    await openStory(page, 'forms-slider--motion', { reducedMotion: true });
    const before = await boxOf(knob(page));
    await page.getByRole('button', { name: 'Set to 80' }).click();
    const after = await boxOf(knob(page));
    await settle(page);
    expect(after.x).toBeGreaterThan(before.x + 100);
    expect(await boxOf(knob(page))).toEqual(after);
    const bar = await boxOf(fill(page));
    expect(bar.x + bar.width).toBeCloseTo(after.x + after.width / 2, 0);
  });
});

test('runs from the other side in right-to-left', async ({ page }) => {
  await openStory(page, 'forms-slider--playground', { dir: 'rtl' });
  const control = await boxOf(line(page));
  const bar = await boxOf(fill(page));
  const mark = await centre(knob(page));
  expect(bar.x + bar.width + 10).toBeCloseTo(control.x + control.width, 1);
  expect(bar.x).toBeCloseTo(mark.x, 0);
  await slider(page, 'Volume').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(slider(page, 'Volume')).toHaveValue('61');
});

test('is dragged by a finger', async ({ browser }) => {
  test.skip(browser.browserType().name() !== 'chromium', 'touch is sent through CDP');
  const context = await browser.newContext({ ...emulate.touch });
  const phone = await context.newPage();
  await openStory(phone, 'forms-slider--motion');
  const from = await centre(knob(phone));
  await swipe(phone, from, { x: from.x + 80, y: from.y });
  expect(Number(await slider(phone).inputValue())).toBeGreaterThan(40);
  await context.close();
});

test('fits a narrow screen', async ({ page }) => {
  await page.setViewportSize(emulate.reflow.viewport);
  for (const story of ['examples', 'variants']) {
    await openStory(page, `forms-slider--${story}`);
    await expectNoHorizontalScroll(page);
  }
});

test('keeps the track, the fill and the thumb apart in forced colours', async ({ page }) => {
  await openStory(page, 'forms-slider--playground', { forcedColors: true });
  await expect(fill(page)).toHaveCSS('background-color', await systemColor(page, 'Highlight'));
  await tabTo(page, slider(page, 'Volume'));
  await expect(knob(page)).toHaveCSS('outline-color', await systemColor(page, 'Highlight'));
});

test('sends what the sliders show and comes back on reset', async ({ page }) => {
  await openStory(page, 'forms-slider--in-form');
  await page.getByRole('slider', { name: 'Volume' }).focus();
  await page.keyboard.press('End');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.locator('output').last()).toHaveText('volume=100&price=10&price=90&priority=1');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByRole('slider', { name: 'Volume' })).toHaveValue('30');
});

test('has no violations in the dark', async ({ page }) => {
  await openStory(page, 'forms-slider--variants', { theme: 'dark' });
  await expectNoAxeViolations(page);
});
