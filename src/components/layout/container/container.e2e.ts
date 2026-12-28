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

// A container paints nothing, holds no state, takes no focus and has nothing to
// hover or tap: forced colours, focus rings, target size and touch belong to
// what is put in it. What it does is limit and centre the page, and ease a size
// that changes.

const box = async (locator: Locator) => (await locator.boundingBox())!;
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.clientWidth);

const figma = [
  ['xs', 480, 16],
  ['sm', 640, 16],
  ['md', 768, 24],
  ['lg', 960, 24],
  ['xl', 1200, 24],
  ['2xl', 1440, 24],
] as const;

test.describe('wide window', () => {
  test.use({ viewport: { width: 1600, height: 800 } });

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`has the widths of Figma, centred, ${dir}`, async ({ page }) => {
      await openStory(page, 'layout-container--sizes', { dir });
      const whole = await pageWidth(page);
      for (const [size, width, padding] of figma) {
        const container = page.getByTestId(size);
        const outer = await box(container);
        expect(outer.width).toBe(width);
        expect(outer.x).toBeCloseTo((whole - width) / 2, 0);
        expect((await box(container.getByTestId('content'))).width).toBe(width - 2 * padding);
        // The Figma component is 80px high: 12px around 56px of content.
        expect(outer.height).toBe(80);
      }
    });
  }

  const targets = {
    container: '[data-testid=container]',
    content: '[data-testid=content]',
  };
  const size = (page: Page, value: string) =>
    page.getByRole('button', { name: value, exact: true }).click();

  test('eases a new size, there, back and halfway', async ({ page }) => {
    await openStory(page, 'layout-container--changing-size');
    const container = page.getByTestId('container');
    for (const [value, width] of [
      ['LG', 960],
      ['XS', 480],
      ['2XL', 1440],
      ['SM', 640],
    ] as const) {
      await expectSmooth(await recordMotion(page, { targets, action: () => size(page, value) }));
      expect((await box(container)).width).toBe(width);
    }
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: async () => {
          await size(page, 'XL');
          await page.waitForTimeout(300);
          await size(page, 'SM');
          await size(page, 'SM');
        },
      }),
      { allowReturn: true },
    );
    await settle(page);
    expect((await box(container)).width).toBe(640);
  });

  test('changes size at once under reduced motion', async ({ page }) => {
    await openStory(page, 'layout-container--changing-size', { reducedMotion: true });
    await expectSmooth(await recordMotion(page, { targets, action: () => size(page, 'XL') }), {
      reducedMotion: true,
    });
    expect((await box(page.getByTestId('container'))).width).toBe(1200);
  });
});

for (const [name, setting] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(setting);

    for (const dir of ['ltr', 'rtl'] as const) {
      test(`takes the whole width and breaks long words, ${dir}`, async ({ page }) => {
        await openStory(page, 'layout-container--long-content', { dir });
        await expectNoHorizontalScroll(page);
        const whole = await pageWidth(page);
        expect((await box(page.getByTestId('container'))).width).toBe(Math.min(whole, 480));
      });
    }
  });
}

test('stories are accessible in the dark', async ({ page }) => {
  for (const id of ['sizes', 'long-content']) {
    await openStory(page, `layout-container--${id}`, { theme: 'dark' });
    await expectNoAxeViolations(page);
  }
});
