import type { Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusReturns,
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
  type AnalyzeOptions,
} from '../../../test/browser';

const field = (page: Page) => page.getByRole('searchbox');
const emoji = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const picker = '[data-slot=emoji-picker]';

const targets = { picker, below: '[data-testid=picked]' };

async function smooth(page: Page, action: () => Promise<unknown>, options?: AnalyzeOptions) {
  await expectSmooth(await recordMotion(page, { targets, action }), options);
}

test.beforeEach(async ({ page }) => {
  await openStory(page, 'data-emojipicker--playground');
  await settle(page);
});

test('keeps its size whatever it finds', async ({ page }) => {
  const size = async () => (await page.locator(picker).boundingBox())!;
  const full = await size();
  for (const query of ['smil', 'rocket', 'qqq', '🦄', '']) {
    await smooth(page, () => field(page).fill(query));
    await settle(page);
    expect(await size()).toEqual(full);
  }
});

test('fades what is found over what was', async ({ page }) => {
  await field(page).fill('rocket');
  const opacities = await page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const seen: number[] = [];
        const tick = () => {
          const old = document.querySelector('[data-slot=emoji-picker] [inert]');
          if (old) seen.push(Number(getComputedStyle(old).opacity));
          if (old && seen.length < 60) requestAnimationFrame(tick);
          else resolve(seen);
        };
        requestAnimationFrame(tick);
      }),
  );
  expect(opacities.some((value) => value > 0 && value < 1)).toBe(true);
});

test('eases the hover of an emoji', async ({ page }) => {
  await smooth(page, () => emoji(page, 'rocket').hover());
});

test('works by keyboard, with the focus always in sight', async ({ page }) => {
  await tabTo(page, field(page));
  await page.keyboard.press('ArrowDown');
  await expect(emoji(page, 'thumbs up')).toBeFocused();
  await expectFocusVisible(emoji(page, 'thumbs up'));
  await page.keyboard.press('Control+End');
  const last = emoji(page, 'pizza');
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('picked')).toHaveText('Picked: 🍕');
});

test('shows the whole focus ring of a row that a key scrolls to', async ({ page }) => {
  await tabTo(page, field(page));
  await page.keyboard.press('ArrowDown');
  const room = () =>
    page.evaluate(() => {
      const button = document.activeElement!;
      const inner = button.getBoundingClientRect();
      const outer = button.closest('.overflow-y-auto')!.getBoundingClientRect();
      return Math.min(inner.top - outer.top, outer.bottom - inner.bottom);
    });
  // The ring is 4px wide.
  for (const key of ['ArrowDown', 'ArrowUp']) {
    for (let row = 0; row < 7; row++) {
      await page.keyboard.press(key);
      await expect.poll(room).toBeGreaterThanOrEqual(3.9);
    }
  }
});

test('opens from a button and gives the focus back to it', async ({ page }) => {
  await openStory(page, 'data-emojipicker--in-popover');
  const trigger = page.getByRole('button', { name: 'Pick an emoji' });
  await tabTo(page, trigger);
  await expectFocusReturns(trigger, page.getByRole('dialog'));
  await page.keyboard.press('Enter');
  await expect(field(page)).toBeFocused();
  await page.keyboard.type('fire');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByTestId('picked')).toHaveText('Picked: 🔥');
  await expect(trigger).toBeFocused();
});

test('is accessible, full and empty', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await openStory(page, 'data-emojipicker--playground', { theme });
    await expectNoAxeViolations(page);
    await field(page).fill('qqq');
    await settle(page);
    await expectNoAxeViolations(page);
  }
  await openStory(page, 'data-emojipicker--playground');
  await expectTargetSize(page.getByRole('button'));
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('nothing moves', async ({ page }) => {
    await smooth(page, () => field(page).fill('rocket'), { reducedMotion: true });
  });
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('fits, also right to left', async ({ page }) => {
    await openStory(page, 'data-emojipicker--playground', { dir: 'rtl' });
    await expectNoHorizontalScroll(page);
  });
});

test.describe('a narrow screen', () => {
  test.use(emulate.reflow);

  test('fits in its popover', async ({ page }) => {
    await openStory(page, 'data-emojipicker--in-popover');
    await page.getByRole('button', { name: 'Pick an emoji' }).click();
    await settle(page);
    await expectNoHorizontalScroll(page);
    await expect(emoji(page, 'rocket')).toBeInViewport({ ratio: 1 });
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('works with taps', async ({ page }) => {
    await emoji(page, 'rocket').tap();
    await expect(page.getByTestId('picked')).toHaveText('Picked: 🚀');
  });

  test('gives an emoji the whole width of its column', async ({ page }) => {
    const row = page.locator(picker).getByRole('row').first();
    const column = (await row.boundingBox())!.width / 7;
    for (const button of await row.getByRole('button').all()) {
      const box = (await button.boundingBox())!;
      expect(box.width).toBeCloseTo(column, 0);
      // No narrower than under a mouse.
      expect(box.width).toBeGreaterThanOrEqual(34);
      expect(box.height).toBe(44);
    }
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);

  test('marks the emoji that holds the focus', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours');
    await openStory(page, 'data-emojipicker--playground', { forcedColors: true });
    await tabTo(page, field(page));
    await page.keyboard.press('ArrowDown');
    await expectFocusVisible(emoji(page, 'thumbs up'));
  });
});
