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
const dot = (key: string) => `[data-chart-point=${key}]`;
const chart = (page: Page, name = 'Cycle time') => page.getByRole('slider', { name });

async function centre(page: Page, selector: string) {
  const box = (await page.locator(selector).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function playground(page: Page) {
  await openStory(page, 'data-scatterchart--playground');
  await settle(page);
}

test('the pointer picks the nearest dot, which grows', async ({ page }) => {
  await playground(page);
  const at = await centre(page, dot('WEB-5'));
  await page.mouse.move(at.x + 3, at.y + 3);
  await expect(page.locator(tooltip)).toContainText('WEB-5');
  await expect(page.locator(dot('WEB-5'))).toHaveAttribute('data-active', '');
  await settle(page);
  expect((await page.locator(dot('WEB-5')).boundingBox())!.width).toBeGreaterThan(15);
  const bubble = (await page.locator(tooltip).boundingBox())!;
  expect(bubble.y + bubble.height).toBeLessThan(at.y - 6);
});

test('the dot and the tooltip move smoothly', async ({ page }) => {
  await playground(page);
  const targets = { tooltip, picked: dot('WEB-5') };
  const to = (key: string) => async () => {
    const at = await centre(page, dot(key));
    await page.mouse.move(at.x, at.y);
  };
  await expectSmooth(await recordMotion(page, { targets, action: to('WEB-5') }));
  await expectSmooth(await recordMotion(page, { targets, action: to('WEB-12') }));
  await expectSmooth(await recordMotion(page, { targets, action: () => page.mouse.move(2, 2) }));
});

test('the arrows walk the dots from left to right', async ({ page }) => {
  await playground(page);
  const plot = chart(page);
  await tabTo(page, plot);
  await expectFocusVisible(plot);
  const read = () => plot.getAttribute('aria-valuetext');
  const day = async () => Number(/Done on (\d+) Dec/.exec((await read())!)![1]);
  let previous = await day();
  for (let step = 0; step < 4; step += 1) {
    await page.keyboard.press('ArrowRight');
    const next = await day();
    expect(next).toBeGreaterThanOrEqual(previous);
    previous = next;
  }
  await page.keyboard.press('End');
  await expect(plot).toHaveAttribute('aria-valuenow', '35');
});

test.describe('data that changes', () => {
  const press = (page: Page, name: string) => () =>
    page.getByRole('button', { name, exact: true }).click();

  test('dots move, join and leave smoothly', async ({ page }) => {
    await openStory(page, 'data-scatterchart--changing-data');
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { first: dot('WEB-1'), fifth: dot('WEB-5'), last: dot('WEB-16') },
        action: press(page, 'Values'),
      }),
    );
    for (let times = 0; times < 2; times += 1) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { first: dot('WEB-1'), last: dot('WEB-16') },
          action: press(page, 'Points'),
        }),
      );
    }
    for (let times = 0; times < 2; times += 1) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { first: dot('WEB-1'), empty: '[data-slot=chart-plot] .motion-fade.flex' },
          action: press(page, 'Clear'),
        }),
      );
    }
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('dots neither move nor grow in, they fade', async ({ page }) => {
    await openStory(page, 'data-scatterchart--changing-data');
    await settle(page);
    const press = () => page.getByRole('button', { name: 'Points' }).click();
    for (let times = 0; times < 2; times += 1) {
      await expectSmooth(
        await recordMotion(page, { targets: { last: dot('WEB-16') }, action: press }),
        { reducedMotion: true },
      );
    }
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('the dots, the picked one and focus stay visible', async ({ page }) => {
    await playground(page);
    const fill = (selector: string) =>
      page.locator(selector).evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(await fill(dot('WEB-5'))).not.toBe(await fill('body'));
    const plot = chart(page);
    await tabTo(page, plot);
    await expectFocusVisible(plot);
    await settle(page);
    const picked = page.locator('[data-chart-point][data-active]');
    await expect(picked).toHaveCSS('outline-style', 'solid');
    expect(await picked.evaluate((el) => getComputedStyle(el).outlineColor)).not.toBe(
      'rgba(0, 0, 0, 0)',
    );
  });
});

test('right to left, the axis starts on the right', async ({ page }) => {
  await openStory(page, 'data-scatterchart--playground', { dir: 'rtl' });
  await settle(page);
  const plot = chart(page);
  await tabTo(page, plot);
  const first = await centre(page, '[data-chart-point][data-active]');
  await page.keyboard.press('End');
  await settle(page);
  const last = await centre(page, '[data-chart-point][data-active]');
  expect(first.x).toBeGreaterThan(last.x);
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);
  test('fits', async ({ page }) => {
    await openStory(page, 'data-scatterchart--variants');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('320px', () => {
  test.use(emulate.reflow);
  test('fits', async ({ page }) => {
    await openStory(page, 'data-scatterchart--variants');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap picks the nearest dot', async ({ page }) => {
    await playground(page);
    const at = await centre(page, dot('WEB-5'));
    await page.touchscreen.tap(at.x, at.y);
    await expect(page.locator(tooltip)).toContainText('WEB-5');
  });
});

test('dark, with a tooltip, is accessible', async ({ page }) => {
  await openStory(page, 'data-scatterchart--variants', { theme: 'dark' });
  await chart(page, 'Cycle time by kind').focus();
  await page.keyboard.press('ArrowRight');
  await settle(page);
  await expectNoAxeViolations(page);
});

test('fills the height its card has left, and follows it', async ({ page }) => {
  await openStory(page, 'data-scatterchart--filling-a-card');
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
