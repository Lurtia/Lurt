import type { Locator, Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectFocusVisible,
  expectSmooth,
  expectTargetSize,
  openStory,
  recordMotion,
  settle,
  swipe,
  tabTo,
  test,
} from '../../../test/browser';

const playground = 'layout-resizehandle--playground';
const height = 'layout-resizehandle--height';
const fromOutside = 'layout-resizehandle--from-outside';
const sidebar = 'layout-resizehandle--sidebar-width';

const handle = (page: Page) => page.getByRole('separator');
const panel = (page: Page) => page.getByTestId('panel');
const grip = (page: Page) => handle(page).locator('> span');
const box = async (locator: Locator) => (await locator.boundingBox())!;
const width = async (page: Page) => (await box(panel(page))).width;

const middle = async (page: Page) => {
  const { x, y, width, height } = await box(handle(page));
  return { x: x + width / 2, y: y + height / 2 };
};

const targets = {
  panel: '[data-testid=panel]',
  handle: '[role=separator]',
  grip: '[role=separator] > span',
};

async function smooth(page: Page, action: () => Promise<unknown>, reducedMotion = false) {
  await expectSmooth(await recordMotion(page, { targets, action }), { reducedMotion });
}

test('lies over the edge of its panel, 24px to aim at', async ({ page }) => {
  for (const side of ['start', 'end', 'top', 'bottom'] as const) {
    await openStory(page, playground, { args: { side } });
    const outer = await box(panel(page));
    const inner = await box(handle(page));
    const horizontal = side === 'start' || side === 'end';
    expect(horizontal ? inner.width : inner.height).toBe(24);
    const edge = {
      start: outer.x,
      end: outer.x + outer.width,
      top: outer.y,
      bottom: outer.y + outer.height,
    }[side];
    const centre = horizontal ? inner.x + inner.width / 2 : inner.y + inner.height / 2;
    expect(centre).toBeCloseTo(edge, 0);
    await expectTargetSize(handle(page));
  }
});

for (const [side, dx, dy] of [
  ['end', 40, 0],
  ['start', -40, 0],
  ['bottom', 0, 40],
  ['top', 0, -40],
] as const) {
  test(`grows the panel as the ${side} edge is dragged outwards`, async ({ page }) => {
    await openStory(page, playground, { args: { side } });
    const dimension = dx ? 'width' : 'height';
    const before = (await box(panel(page)))[dimension];
    const from = await middle(page);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + dx, from.y + dy, { steps: 4 });
    // At once: nothing eases behind the pointer.
    await page.evaluate(() => new Promise((frame) => requestAnimationFrame(frame)));
    expect((await box(panel(page)))[dimension]).toBe(before + 40);
    await expect(page.getByTestId('stored')).toHaveText('—');
    await page.mouse.up();
    await expect(page.getByTestId('stored')).toHaveText(String(before + 40));
    expect(await page.evaluate(() => getSelection()?.toString())).toBe('');
  });
}

test('stops at its limits and gives up a drag on Escape', async ({ page }) => {
  await openStory(page, playground);
  const from = await middle(page);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 400, from.y);
  await expect(handle(page)).toHaveAttribute('aria-valuenow', '320');
  await page.mouse.move(from.x - 400, from.y);
  await expect(handle(page)).toHaveAttribute('aria-valuenow', '200');
  await page.keyboard.press('Escape');
  await settle(page);
  await expect(handle(page)).not.toHaveAttribute('data-resizing');
  expect(await width(page)).toBe(240);
  await page.mouse.up();
  await expect(page.getByTestId('stored')).toHaveText('—');
});

test('eases the panel to what a key, a reset or the caller asks for', async ({ page }) => {
  await openStory(page, playground);
  await handle(page).focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await settle(page);
  for (const key of ['End', 'Home', 'PageUp', 'Enter']) {
    await smooth(page, () => page.keyboard.press(key));
  }
  expect(await width(page)).toBe(240);
  await openStory(page, height);
  await handle(page).focus();
  await settle(page);
  await smooth(page, () => page.keyboard.press('End'));
  expect((await box(panel(page))).height).toBe(320);
  await openStory(page, fromOutside);
  const change = page.getByRole('button', { name: 'Change width' });
  await smooth(page, () => change.click());
  await smooth(page, () => change.click());
});

test('keeps easing smoothly when an arrow is held down', async ({ page }) => {
  await openStory(page, playground);
  await handle(page).focus();
  await settle(page);
  await smooth(page, async () => {
    for (let press = 0; press < 5; press++) {
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(60);
    }
  });
  expect(await width(page)).toBe(280);
});

test('grows its grip under the pointer, on focus and in a drag, smoothly', async ({ page }) => {
  await openStory(page, playground);
  expect((await box(grip(page))).height).toBe(32);
  await smooth(page, () => handle(page).hover());
  expect((await box(grip(page))).height).toBe(48);
  await smooth(page, () => page.mouse.down());
  expect((await box(grip(page))).height).toBe(64);
  await smooth(page, () => page.mouse.up());
  await smooth(page, () => page.mouse.move(5, 5));
});

test('shows keyboard focus on the grip, in both themes and in forced colours', async ({
  page,
  browserName,
}) => {
  for (const options of [
    { theme: 'light' as const },
    { theme: 'dark' as const },
    { forcedColors: true },
  ]) {
    if (options.forcedColors && browserName === 'webkit') continue;
    await openStory(page, playground, options);
    await tabTo(page, handle(page));
    await settle(page);
    await expectFocusVisible(handle(page));
  }
});

test('shows no focus ring for a press of the mouse', async ({ page }) => {
  await openStory(page, playground);
  const from = await middle(page);
  await page.mouse.click(from.x, from.y);
  await page.mouse.move(5, 5);
  await settle(page);
  await expect(handle(page)).toBeFocused();
  await expect(grip(page)).toHaveCSS('box-shadow', 'none');
});

test('mirrors right to left', async ({ page }) => {
  await openStory(page, playground, { dir: 'rtl' });
  const outer = await box(panel(page));
  const from = await middle(page);
  expect(from.x).toBeCloseTo(outer.x, 0);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 40, from.y);
  await page.mouse.up();
  await expect.poll(() => width(page)).toBe(280);
  await handle(page).focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => width(page)).toBe(272);
});

test('sets the width of a Sidebar, at once in a drag', async ({ page }) => {
  await openStory(page, sidebar);
  const nav = page.getByRole('complementary', { name: 'Workspace' });
  const main = page.getByRole('main');
  const from = await middle(page);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y, { steps: 4 });
  await page.evaluate(() => new Promise((frame) => requestAnimationFrame(frame)));
  expect((await box(nav)).width).toBe(280);
  await page.mouse.up();
  await handle(page).focus();
  await settle(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: {
        sidebar: '[data-sidebar]',
        card: '[data-sidebar-content]',
        handle: '[role=separator]',
      },
      action: () => page.keyboard.press('Home'),
    }),
  );
  expect((await box(nav)).width).toBe(200);
  expect((await box(main)).x - (await box(nav)).x).toBe(208);
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('changes size at once and keeps its grip', async ({ page }) => {
    await openStory(page, playground);
    await handle(page).focus();
    await settle(page);
    await smooth(page, () => page.keyboard.press('End'), true);
    await smooth(page, () => handle(page).hover(), true);
    expect((await box(grip(page))).height).toBe(32);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('is dragged with a finger', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium can be sent touches.');
    await openStory(page, playground);
    const from = await middle(page);
    await swipe(page, from, { x: from.x + 50, y: from.y });
    await expect.poll(() => width(page)).toBe(290);
    await expect(page.getByTestId('stored')).toHaveText('290');
    await expect(handle(page)).not.toHaveAttribute('data-resizing');
  });
});

test('has no axe violations in both themes', async ({ page }) => {
  await checkStoriesA11y(page, 'Layout/ResizeHandle');
});
