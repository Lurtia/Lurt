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

const chip = (page: Page, name: string) =>
  page.locator('[data-slot=filter-chip]').filter({ hasText: name });
const trigger = (page: Page, name: string) => chip(page, name).locator('[data-chip-body]');
const option = (page: Page, name: string) =>
  page.getByRole('menuitemcheckbox', { name: new RegExp(`^${name}`) });

// The items of the row, which the chips and "Clear all" sit in.
const item = (index: number) => `[role=group] > [data-tag-item]:nth-of-type(${index})`;
const targets = {
  status: item(1),
  assignee: item(2),
  due: item(3),
  statusChip: `${item(1)} [data-slot=filter-chip]`,
  clear: item(4),
  below: '[data-testid=below]',
};

async function smooth(
  page: Page,
  recorded: Record<string, string>,
  action: () => Promise<unknown>,
  options?: AnalyzeOptions,
) {
  await expectSmooth(await recordMotion(page, { targets: recorded, action }), options);
}

test.beforeEach(async ({ page }) => {
  await openStory(page, 'data-filterbar--playground');
  await settle(page);
});

test('a chip grows as it is set, and "Clear all" joins the row', async ({ page }) => {
  await trigger(page, 'Status').click();
  await settle(page);
  await smooth(page, targets, () => option(page, 'In progress').click());
  await expect(trigger(page, 'Status')).toHaveAccessibleName('Status In progress');
  await settle(page);
  // A longer value, then a shorter one again.
  await smooth(page, targets, () => option(page, 'Backlog').click());
  await smooth(page, targets, () => option(page, 'Backlog').click());
  // Nothing set: the chip shrinks and "Clear all" leaves.
  await smooth(page, targets, () => option(page, 'In progress').click());
  await expect(page.getByRole('button', { name: 'Clear all' })).toHaveCount(0);
});

test('the X empties its filter smoothly and leaves focus on the chip', async ({ page }) => {
  await openStory(page, 'data-filterbar--active');
  await settle(page);
  await smooth(page, targets, () =>
    page.getByRole('button', { name: 'Remove Status filter' }).click(),
  );
  await expect(trigger(page, 'Status')).toBeFocused();
});

test('"Clear all" empties every chip smoothly', async ({ page }) => {
  await openStory(page, 'data-filterbar--active');
  await settle(page);
  await smooth(page, targets, () => page.getByRole('button', { name: 'Clear all' }).click());
  await expect(page.getByRole('button', { name: /^Remove/ })).toHaveCount(0);
});

/**
 * Where a chip is drawn on each frame. The row follows a change of line from a
 * frame callback of its own, which `recordMotion` reads a frame early, so this
 * samples from one that is registered after it.
 */
async function path(page: Page, selector: string, action: () => Promise<unknown>) {
  await action();
  return page.evaluate(
    (css) =>
      new Promise<{ x: number; y: number }[]>((resolve) => {
        const points: { x: number; y: number }[] = [];
        const tick = () => {
          const { x, y } = document.querySelector(css)!.getBoundingClientRect();
          points.push({ x, y });
          if (points.length < 40) requestAnimationFrame(tick);
          else resolve(points);
        };
        setTimeout(() => requestAnimationFrame(tick));
      }),
    selector,
  );
}

test('a chip that no longer fits its line glides to the next one', async ({ page }) => {
  await openStory(page, 'data-filterbar--narrow');
  await trigger(page, 'Status').click();
  await settle(page);
  const before = (await page.locator(targets.due).boundingBox())!;
  const points = await path(page, targets.due, () => option(page, 'In progress').click());
  const after = points.at(-1)!;
  expect(after.y).toBeGreaterThan(before.y);
  const distance = Math.hypot(after.x - before.x, after.y - before.y);
  points.reduce((last, point) => {
    expect(Math.hypot(point.x - last.x, point.y - last.y)).toBeLessThan(distance / 2);
    return point;
  });
});

test('a value with no room for it ends in an ellipsis, but not while the chip grows', async ({
  page,
}) => {
  await page.setViewportSize({ width: 240, height: 640 });
  await trigger(page, 'Status').click();
  await option(page, 'Backlog').click();
  await option(page, 'In progress').click();
  const value = chip(page, 'Status').getByText('Backlog, In progress');
  const overflow = () => value.evaluate((element) => getComputedStyle(element).textOverflow);
  expect(await value.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  await expect.poll(overflow).toBe('ellipsis');

  const growing = await chip(page, 'Status').evaluate((element) => {
    element.animate({ width: ['100px', '200px'], '--chip-text-overflow': ['clip', 'clip'] }, 9999);
    return getComputedStyle(element.querySelector('.max-w-60')!).textOverflow;
  });
  expect(growing).toBe('clip');
});

test('works by keyboard, and focus comes back to the chip', async ({ page }) => {
  const status = trigger(page, 'Status');
  await tabTo(page, status);
  await expectFocusVisible(status, chip(page, 'Status'));
  await expectFocusReturns(status, page.getByRole('menu'));
  await page.keyboard.press('Enter');
  await expect(option(page, 'Backlog')).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('Escape');
  await expect(status).toBeFocused();
  await expect(status).toHaveAccessibleName('Status Backlog');
  // The chip has grown: its X is where it stays.
  await settle(page);
  const x = page.getByRole('button', { name: 'Remove Status filter' });
  await tabTo(page, x);
  await expectFocusVisible(x);
});

test('is accessible, at rest and with a menu open', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await openStory(page, 'data-filterbar--active', { theme });
    await expectNoAxeViolations(page);
    await trigger(page, 'Status').click();
    await page.getByRole('menu').waitFor();
    await expectNoAxeViolations(page);
  }
  await openStory(page, 'data-filterbar--active');
  await expectTargetSize(page.getByRole('button'));
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('nothing moves or grows', async ({ page }) => {
    await trigger(page, 'Status').click();
    await settle(page);
    await smooth(page, targets, () => option(page, 'In progress').click(), {
      reducedMotion: true,
    });
  });
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('fits, also right to left', async ({ page }) => {
    await openStory(page, 'data-filterbar--active', { dir: 'rtl' });
    await expectNoHorizontalScroll(page);
  });
});

test.describe('a narrow screen', () => {
  test.use(emulate.reflow);

  test('fits', async ({ page }) => {
    await openStory(page, 'data-filterbar--active');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('works with taps', async ({ page }) => {
    await trigger(page, 'Status').tap();
    await option(page, 'Done').tap();
    await expect(trigger(page, 'Status')).toHaveAccessibleName('Status Done');
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);

  test('the chips keep their edges and their focus', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours');
    await openStory(page, 'data-filterbar--active', { forcedColors: true });
    await tabTo(page, trigger(page, 'Status'));
    await expect(chip(page, 'Status')).toHaveCSS('outline-style', 'solid');
  });
});
