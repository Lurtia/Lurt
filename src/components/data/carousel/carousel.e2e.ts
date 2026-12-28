import type { Locator, Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectFocusVisible,
  expectNoHorizontalScroll,
  expectSmooth,
  expectTargetSize,
  openStory,
  recordMotion,
  settle,
  swipe,
  tabTo,
  test,
  type AnalyzeOptions,
} from '../../../test/browser';

const playground = 'data-carousel--playground';
const peek = 'data-carousel--peek';
const gallery = 'data-carousel--gallery';
const motion = 'data-carousel--motion';
const content = 'data-carousel--content';

const region = (page: Page) => page.getByRole('region', { name: 'Highlights' });
const viewport = (page: Page) => page.getByRole('group', { name: 'Slides' });
const next = (page: Page) => page.getByRole('button', { name: 'Next slide' });
const previous = (page: Page) => page.getByRole('button', { name: 'Previous slide' });
const pick = (page: Page, slide: number) =>
  page.getByRole('button', { name: `Go to slide ${slide}` });
const slide = (page: Page, number: number) => page.getByTestId(`slide-${number}`);
const box = async (locator: Locator) => (await locator.boundingBox())!;
const current = (page: Page) =>
  region(page).locator('[data-carousel-slide][data-current]').getAttribute('data-testid');

/** How far a slide is from the left of the area, once it has stopped. */
const left = async (page: Page, number: number) =>
  Math.round((await box(slide(page, number))).x - (await box(viewport(page))).x);

const targets = {
  one: '[data-testid=slide-1]',
  two: '[data-testid=slide-2]',
  three: '[data-testid=slide-3]',
  four: '[data-testid=slide-4]',
  viewport: '[data-carousel-viewport]',
  mark1: '[data-carousel-indicator] > span:nth-child(1) [data-carousel-mark]',
  mark2: '[data-carousel-indicator] > span:nth-child(2) [data-carousel-mark]',
  mark3: '[data-carousel-indicator] > span:nth-child(3) [data-carousel-mark]',
};

async function smooth(
  page: Page,
  action: () => Promise<unknown>,
  { ignore = [], ...options }: AnalyzeOptions = {},
  watched: Record<string, string> = targets,
) {
  const recording = await recordMotion(page, { targets: watched, action });
  await expectSmooth(recording, { ...options, ignore: ['missing', ...ignore] });
}

const drag = async (page: Page, dx: number, { dy = 0, steps = 8, release = true } = {}) => {
  const area = await box(viewport(page));
  const x = area.x + area.width / 2;
  const y = area.y + area.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps });
  if (release) await page.mouse.up();
};

test('is laid out as the design is', async ({ page }) => {
  await openStory(page, playground);
  expect(await box(viewport(page))).toMatchObject({ width: 360, height: 220 });
  expect((await box(next(page))).width).toBe(32);
  expect(await left(page, 2)).toBe(372);

  await openStory(page, peek);
  expect(await box(viewport(page))).toMatchObject({ width: 360, height: 200 });
  expect((await box(slide(page, 2))).width).toBe(288);
  expect(await left(page, 2)).toBe(36);
  expect(await left(page, 1)).toBe(-264);
  expect(await left(page, 3)).toBe(336);
  expect((await box(pick(page, 1).locator('[data-carousel-mark]'))).width).toBe(32);

  await openStory(page, gallery);
  const thumbnail = await box(pick(page, 2));
  expect(thumbnail).toMatchObject({ width: 65, height: 56 });
  const counter = await box(page.locator('[data-carousel-indicator=counter]'));
  const area = await box(viewport(page));
  expect(area.x + area.width - counter.x - counter.width).toBe(12);
});

for (const [name, story] of [
  ['single', playground],
  ['peek', peek],
  ['gallery', gallery],
] as const) {
  test(`changes slide smoothly: ${name}`, async ({ page }) => {
    await openStory(page, story);
    await viewport(page).focus();
    await settle(page);
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'End', 'Home']) {
      await smooth(page, () => page.keyboard.press(key));
    }
  });
}

test('turns round smoothly halfway', async ({ page }) => {
  await openStory(page, playground);
  await smooth(
    page,
    async () => {
      await next(page).click();
      await page.waitForTimeout(100);
      await previous(page).click();
    },
    { ignore: ['jitter', 'backward'] },
  );
  await expect.poll(() => current(page)).toBe('slide-1');
});

test('follows the mouse, and goes on or back when let go', async ({ page }) => {
  await openStory(page, playground);
  await drag(page, -150, { release: false });
  // With the pointer, not behind it.
  await page.evaluate(() => new Promise((frame) => requestAnimationFrame(frame)));
  expect(await left(page, 1)).toBe(-150);
  await smooth(page, () => page.mouse.up());
  expect(await current(page)).toBe('slide-2');
  expect(await left(page, 2)).toBe(0);

  // Too little, and slowly: it goes back.
  await drag(page, 40, { release: false });
  await page.waitForTimeout(150);
  await smooth(page, () => page.mouse.up());
  expect(await current(page)).toBe('slide-2');

  await drag(page, 150);
  await expect.poll(() => current(page)).toBe('slide-1');
  await settle(page);
  // Past the end it gives way by a third.
  await drag(page, 90, { release: false });
  await page.evaluate(() => new Promise((frame) => requestAnimationFrame(frame)));
  expect(await left(page, 1)).toBe(30);
  await smooth(page, () => page.mouse.up());
  expect(await current(page)).toBe('slide-1');
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('');
});

test('presses nothing at the end of a drag, and follows a link pressed', async ({ page }) => {
  await openStory(page, content);
  const link = page.getByRole('link', { name: 'Getting started' });
  const at = await box(link);
  await page.mouse.move(at.x + 10, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + 40, at.y + at.height / 2, { steps: 4 });
  await page.mouse.up();
  await settle(page);
  expect(page.url()).not.toContain('#start');
  await link.click();
  expect(page.url()).toContain('#start');
});

test('forgets a press that is let go outside', async ({ page }) => {
  await openStory(page, playground);
  const area = await box(viewport(page));
  const y = area.y + 50;
  await page.mouse.move(area.x + area.width - 3, y);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width + 3, y);
  await page.mouse.up();
  await page.mouse.move(area.x + 200, y);
  await page.mouse.move(area.x + 100, y);
  await expect(viewport(page)).not.toHaveAttribute('data-dragging');
  expect(await left(page, 1)).toBe(0);
});

test('swipes with a trackpad', async ({ page }) => {
  await openStory(page, playground);
  await viewport(page).hover();
  await page.mouse.wheel(120, 0);
  await expect.poll(() => current(page)).toBe('slide-2');
  await page.waitForTimeout(200);
  await page.mouse.wheel(-120, 0);
  await expect.poll(() => current(page)).toBe('slide-1');
});

test('goes to a neighbour in view that is pressed', async ({ page }) => {
  await openStory(page, peek);
  const area = await box(viewport(page));
  const y = area.y + 60;
  await smooth(page, () => page.mouse.click(area.x + area.width - 8, y));
  expect(await current(page)).toBe('slide-3');
  await smooth(page, () => page.mouse.click(area.x + 8, y));
  expect(await current(page)).toBe('slide-2');
});

test('picks a slide by its thumbnail', async ({ page }) => {
  await openStory(page, gallery);
  await smooth(page, () => pick(page, 4).click());
  expect(await current(page)).toBe('slide-4');
  await expect(pick(page, 4)).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('[data-carousel-indicator=counter]')).toContainText('4 / 5');
});

test('adds and removes slides smoothly, and takes a value from outside', async ({ page }) => {
  await openStory(page, motion);
  const add = page.getByRole('button', { name: 'Add slide' });
  const remove = page.getByRole('button', { name: 'Remove slide' });
  const third = page.getByRole('button', { name: 'Show the third' });
  await smooth(page, () => add.click());
  await smooth(page, () => remove.click());
  await smooth(page, () => third.click());
  expect(await current(page)).toBe('slide-3');
  // The one shown goes: the one before it takes its place.
  await smooth(page, () => remove.click());
  expect(await current(page)).toBe('slide-2');
  await smooth(page, () => remove.click());
  await smooth(page, () => add.click());
});

test('has 24px targets that show keyboard focus', async ({ page, browserName }) => {
  for (const options of [
    { theme: 'light' as const },
    { theme: 'dark' as const },
    { forcedColors: true },
  ]) {
    if (options.forcedColors && browserName === 'webkit') continue;
    await openStory(page, gallery, options);
    for (const target of [viewport(page), pick(page, 2)]) {
      await tabTo(page, target);
      await settle(page);
      await expectFocusVisible(target);
    }
    await openStory(page, playground, options);
    for (const target of [viewport(page), next(page)]) {
      await tabTo(page, target);
      await settle(page);
      await expectFocusVisible(target);
      await expectTargetSize(target);
    }
  }
  await openStory(page, peek);
  await expectTargetSize(pick(page, 1));
});

test('cuts off no focus ring and no shadow of its controls', async ({ page }) => {
  for (const story of [playground, peek]) {
    await openStory(page, story);
    const clipped = await region(page)
      .locator('button')
      .evaluateAll((buttons) =>
        buttons.some((button) => {
          for (let box = button.parentElement; box; box = box.parentElement) {
            if (box.hasAttribute('data-carousel')) return false;
            if (getComputedStyle(box).overflow !== 'visible') return true;
          }
          return false;
        }),
      );
    expect(clipped).toBe(false);
  }
});

test('mirrors right to left', async ({ page }) => {
  await openStory(page, playground, { dir: 'rtl' });
  expect(await left(page, 2)).toBe(-372);
  await drag(page, 150);
  await expect.poll(() => current(page)).toBe('slide-2');
  await viewport(page).focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => current(page)).toBe('slide-3');
});

test('keeps its width on a narrow page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const story of [playground, peek, gallery, content]) {
    await openStory(page, story);
    await expectNoHorizontalScroll(page);
  }
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  for (const [name, story] of [
    ['single', playground],
    ['peek', peek],
    ['gallery', gallery],
  ] as const) {
    test(`fades with nothing travelling: ${name}`, async ({ page }) => {
      await openStory(page, story);
      await viewport(page).focus();
      await settle(page);
      for (const key of ['ArrowRight', 'ArrowLeft']) {
        await smooth(page, () => page.keyboard.press(key), { reducedMotion: true });
      }
    });
  }
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('is swiped with a finger, and lets the page scroll', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium can be sent touches.');
    await openStory(page, playground);
    const area = await box(viewport(page));
    const from = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
    await swipe(page, from, { x: from.x - 150, y: from.y });
    await expect.poll(() => current(page)).toBe('slide-2');
    await swipe(page, from, { x: from.x + 150, y: from.y });
    await expect.poll(() => current(page)).toBe('slide-1');
    await swipe(page, from, { x: from.x - 30, y: from.y - 120 });
    await settle(page);
    expect(await current(page)).toBe('slide-1');
    expect(await left(page, 1)).toBe(0);
  });
});

test('has no axe violations in both themes', async ({ page }) => {
  await checkStoriesA11y(page, 'Data/Carousel');
});
