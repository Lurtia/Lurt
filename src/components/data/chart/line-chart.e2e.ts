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
  tabTo,
  test,
} from '../../../test/browser';

const tooltip = '[data-slot=chart-tooltip]';
const line = (series: string) => `[data-chart-line=${series}]`;
const chart = (page: Page, name = 'Sign-ups') => page.getByRole('slider', { name });

/** Points `share` of the way across the plot. */
async function hover(page: Page, share: number) {
  const box = (await chart(page).boundingBox())!;
  await page.mouse.move(box.x + box.width * share, box.y + box.height / 2);
}

async function playground(page: Page) {
  await openStory(page, 'data-linechart--playground');
  await settle(page);
}

test('the crosshair, the dots and the tooltip mark the nearest point', async ({ page }) => {
  await playground(page);
  await hover(page, 0.7);
  await expect(page.locator(tooltip)).toHaveText('September2026' + '640' + '2025390');
  await settle(page);
  const crosshair = (await page.locator('[data-chart-crosshair]').boundingBox())!;
  const dot = (await page.locator('[data-chart-dot=now]').boundingBox())!;
  expect(Math.abs(dot.x + dot.width / 2 - (crosshair.x + crosshair.width / 2))).toBeLessThan(1);
  // Beside the line, not on it.
  const bubble = (await page.locator(tooltip).boundingBox())!;
  expect(Math.abs(crosshair.x - (bubble.x + bubble.width) - 16)).toBeLessThan(2);
});

test('the pointer marks smoothly', async ({ page }) => {
  await playground(page);
  const targets = {
    tooltip,
    crosshair: '[data-chart-crosshair]',
    dot: '[data-chart-dot=now]',
  };
  await expectSmooth(await recordMotion(page, { targets, action: () => hover(page, 0.3) }));
  // Across the middle the tooltip changes sides.
  for (const share of [0.9, 0.1, 0.5]) {
    await expectSmooth(await recordMotion(page, { targets, action: () => hover(page, share) }));
  }
  await expectSmooth(await recordMotion(page, { targets, action: () => page.mouse.move(2, 2) }));
  await expect(page.locator('[data-chart-crosshair]')).toHaveCount(0);
});

test('keyboard focus starts where the values end', async ({ page }) => {
  await openStory(page, 'data-linechart--variants');
  const plot = chart(page, 'Cycle progress');
  await tabTo(page, plot);
  await expectFocusVisible(plot);
  await expect(plot).toHaveAttribute(
    'aria-valuetext',
    '10 Dec: Scope 30, Started 24, Completed 19, Even pace 21',
  );
  await page.keyboard.press('ArrowRight');
  await expect(plot).toHaveAttribute(
    'aria-valuetext',
    '11 Dec: Scope –, Started –, Completed –, Even pace 23',
  );
});

test.describe('data that changes', () => {
  const press = (page: Page, name: string) => () =>
    page.getByRole('button', { name, exact: true }).click();
  const paths = { done: line('done'), area: '[data-chart-area=done]' };

  async function open(page: Page) {
    await openStory(page, 'data-linechart--changing-data');
    await settle(page);
  }

  // The path is moved by a script on the clock of an animation. The recorder
  // drives that clock and in WebKit can be a frame ahead of the script, which
  // reads as a jump no browser shows. Chromium and Firefox check the pace.
  const pace = (browserName: string): { ignore?: 'jump'[] } =>
    browserName === 'webkit' ? { ignore: ['jump'] } : {};

  test('the line runs on, folds back and moves to new values', async ({ page, browserName }) => {
    await open(page);
    const height = async () => (await page.locator(line('done')).boundingBox())!.height;
    for (const name of ['Days', 'Values', 'Days', 'Values']) {
      const recording = await recordMotion(page, { targets: paths, action: press(page, name) });
      await expectSmooth(recording, pace(browserName));
    }
    expect(await height()).toBeGreaterThan(0);
  });

  test('eases rather than jumps', async ({ page }) => {
    await open(page);
    const recording = await recordMotion(page, {
      targets: paths,
      action: press(page, 'Values'),
    });
    const heights = new Set(
      recording.frames.map((frame) => Math.round(frame.targets.done!.height)),
    );
    expect(heights.size).toBeGreaterThan(5);
  });

  test('a series joins and leaves, and the legend with it', async ({ page, browserName }) => {
    await open(page);
    const targets = { done: line('done'), scope: line('scope'), plot: '[data-slot=chart-plot]' };
    const toggle = async () =>
      expectSmooth(
        await recordMotion(page, { targets, action: press(page, 'Series') }),
        pace(browserName),
      );
    await toggle();
    await expect(page.getByRole('list', { name: 'Legend' })).toBeVisible();
    await toggle();
    await expect(page.locator(line('scope'))).toHaveCount(0);
  });

  test('clearing fades the lines and the axis out', async ({ page }) => {
    await open(page);
    const targets = { empty: '[data-slot=chart-plot] .motion-fade.flex', done: line('done') };
    await expectSmooth(await recordMotion(page, { targets, action: press(page, 'Clear') }));
    await expect(page.locator(line('done'))).toHaveCount(0);
    await expectSmooth(await recordMotion(page, { targets, action: press(page, 'Clear') }));
    await expect(page.locator(line('done'))).toHaveCount(1);
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('the line takes its new shape at once', async ({ page }) => {
    await openStory(page, 'data-linechart--changing-data');
    await settle(page);
    const before = await page.locator(line('done')).getAttribute('d');
    await page.getByRole('button', { name: 'Values' }).click();
    const after = await page.locator(line('done')).getAttribute('d');
    expect(after).not.toBe(before);
    await page.waitForTimeout(100);
    expect(await page.locator(line('done')).getAttribute('d')).toBe(after);
  });

  test('the crosshair and the tooltip only fade', async ({ page }) => {
    await playground(page);
    const targets = { tooltip, crosshair: '[data-chart-crosshair]' };
    await expectSmooth(await recordMotion(page, { targets, action: () => hover(page, 0.3) }), {
      reducedMotion: true,
    });
    await expectSmooth(await recordMotion(page, { targets, action: () => page.mouse.move(2, 2) }), {
      reducedMotion: true,
    });
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('the lines differ by ink and dash', async ({ page }) => {
    await openStory(page, 'data-linechart--variants');
    const style = (selector: string, property: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
    expect(await style(line('now'), 'stroke')).not.toBe(await style(line('before'), 'stroke'));
    expect(await style(line('pace'), 'stroke-dasharray')).not.toBe('none');
    const plot = chart(page, 'Cycle progress');
    await tabTo(page, plot);
    await expectFocusVisible(plot);
  });
});

test('right to left, time runs to the left', async ({ page }) => {
  await openStory(page, 'data-linechart--playground', { dir: 'rtl' });
  await settle(page);
  const plot = chart(page);
  await hover(page, 0.9);
  await expect(page.locator(tooltip)).toContainText('February');
  await plot.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(plot).toHaveAttribute('aria-valuetext', 'March: 2026 310, 2025 190');
  await settle(page);
  // The dot sits on the line in the mirrored drawing: March is high on the right.
  const dot = (await page.locator('[data-chart-dot=now]').boundingBox())!;
  const path = (await page.locator(line('now')).boundingBox())!;
  expect(dot.x).toBeGreaterThan(path.x + path.width / 2);
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);
  test('fits', async ({ page }) => {
    await openStory(page, 'data-linechart--variants');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('320px', () => {
  test.use(emulate.reflow);
  test('fits, and names only as many points as have room', async ({ page }) => {
    await openStory(page, 'data-linechart--variants');
    await expectNoHorizontalScroll(page);
    await chart(page).focus();
    await page.keyboard.press('ArrowRight');
    await settle(page);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap picks a point and keeps it', async ({ page }) => {
    await playground(page);
    const box = (await chart(page).boundingBox())!;
    const month = (await page.getByText('Sep', { exact: true }).boundingBox())!;
    await page.touchscreen.tap(month.x + month.width / 2, box.y + box.height / 2);
    await expect(page.locator(tooltip)).toContainText('September');
    await page.touchscreen.tap(5, 5);
    await expect(page.locator(tooltip)).toHaveCount(0);
  });
});

test('dark, with a tooltip, is accessible', async ({ page }) => {
  await openStory(page, 'data-linechart--variants', { theme: 'dark' });
  await chart(page).focus();
  await page.keyboard.press('ArrowRight');
  await settle(page);
  await expectNoAxeViolations(page);
});

test('fills the height its card has left, and follows it', async ({ page }) => {
  await openStory(page, 'data-linechart--filling-a-card');
  await settle(page);
  const room = () =>
    page.getByRole('slider').evaluate((plot) => {
      const card = plot.closest('[data-slot=chart]')!.parentElement!;
      const inner =
        card.getBoundingClientRect().bottom - parseFloat(getComputedStyle(card).paddingBottom);
      const box = plot.getBoundingClientRect();
      return { gap: inner - box.bottom, height: box.height };
    });
  const tall = await room();
  expect(tall.gap).toBeCloseTo(0, 0);
  expect(tall.height).toBeGreaterThan(320);
  await page.getByRole('button', { name: 'Height' }).click();
  await expect.poll(async () => (await room()).height).toBeLessThan(260);
  expect((await room()).gap).toBeCloseTo(0, 0);
});
