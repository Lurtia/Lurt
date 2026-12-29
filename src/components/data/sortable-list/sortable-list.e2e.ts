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
  swipe,
  tabTo,
  test,
  type AnalyzeOptions,
} from '../../../test/browser';

const id = (name: string) => `[data-testid="${name}"]`;
const names = ['design', 'notes', 'upload', 'tokens'];
const targets = {
  ...Object.fromEntries(names.map((name) => [name, id(name)])),
  below: id('below'),
};

const handle = (page: Page, item: string) => page.getByTestId(item).getByRole('button');
const order = (page: Page) =>
  page
    .getByRole('listitem')
    .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-testid')));

async function smooth(
  page: Page,
  recorded: Record<string, string>,
  action: () => Promise<unknown>,
  options?: AnalyzeOptions,
) {
  await expectSmooth(await recordMotion(page, { targets: recorded, action }), options);
}

/** Drags a handle down by `by` pixels and keeps hold of it. */
async function drag(page: Page, item: string, by: number) {
  const box = (await handle(page, item).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + by, { steps: 8 });
}

test.beforeEach(async ({ page }) => {
  await openStory(page, 'data-sortablelist--playground');
  await settle(page);
});

test('a drag moves an item, and the others make room', async ({ page }) => {
  await drag(page, 'design', 140);
  await settle(page);
  await expect(page.getByTestId('design')).toHaveAttribute('data-lifted', '');
  await page.mouse.up();
  await expect.poll(() => order(page)).toEqual(['notes', 'upload', 'design', 'tokens']);
  await expect(page.getByTestId('design')).not.toHaveAttribute('data-lifted');
});

test('a drag upwards', async ({ page }) => {
  await drag(page, 'tokens', -300);
  await page.mouse.up();
  await expect.poll(() => order(page)).toEqual(['tokens', 'design', 'notes', 'upload']);
});

test('the others glide as an item is dragged past them', async ({ page }) => {
  const others = { notes: id('notes'), upload: id('upload'), below: id('below') };
  await smooth(page, others, () => drag(page, 'design', 100));
  await page.mouse.up();
});

test('a drop glides into place', async ({ page }) => {
  await drag(page, 'design', 120);
  await settle(page);
  await smooth(page, targets, () => page.mouse.up());
});

test('a drag that is given up goes back smoothly', async ({ page }) => {
  await drag(page, 'design', 120);
  await settle(page);
  await smooth(page, targets, () => page.keyboard.press('Escape'));
  await page.mouse.up();
  expect(await order(page)).toEqual(names);
});

test('keys work right after a drag that is given up', async ({ page }) => {
  await drag(page, 'design', 120);
  await page.keyboard.press('Escape');
  // Over another place than the handle, which has gone back: no click follows.
  await page.mouse.up();
  await handle(page, 'design').focus();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('design')).toHaveAttribute('data-lifted', '');
  await expect(page.getByRole('status')).toHaveText(/Picked up/);
});

test('keys move an item, smoothly, and keep focus on it', async ({ page }) => {
  const notes = handle(page, 'notes');
  await tabTo(page, notes);
  await expectFocusVisible(notes);
  await smooth(page, targets, () => page.keyboard.press('Space'));
  await expect(page.getByRole('status')).toHaveText(/Picked up .*position 2 of 4/);
  await smooth(page, targets, () => page.keyboard.press('ArrowDown'));
  await smooth(page, targets, () => page.keyboard.press('End'));
  await smooth(page, targets, () => page.keyboard.press('Space'));
  await expect.poll(() => order(page)).toEqual(['design', 'upload', 'tokens', 'notes']);
  await expect(notes).toBeFocused();

  await page.keyboard.press('Enter');
  await smooth(page, targets, () => page.keyboard.press('Home'));
  await smooth(page, targets, () => page.keyboard.press('Escape'));
  await expect.poll(() => order(page)).toEqual(['design', 'upload', 'tokens', 'notes']);
  await expect(notes).toBeFocused();
});

test('a click on a handle, then on an item, moves without a drag', async ({ page }) => {
  await handle(page, 'design').click();
  await expect(page.getByTestId('design')).toHaveAttribute('data-lifted', '');
  await settle(page);
  await smooth(page, targets, () => page.getByTestId('upload').click());
  await expect.poll(() => order(page)).toEqual(['notes', 'upload', 'design', 'tokens']);
});

test.describe('items from outside', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'data-sortablelist--controlled');
    await settle(page);
  });

  const extra = { ...targets, sprint: id('sprint') };

  test('an item is added and removed smoothly', async ({ page }) => {
    const toggle = page.getByRole('button', { name: 'Toggle item' });
    await smooth(page, extra, () => toggle.click());
    await settle(page);
    await smooth(page, extra, () => toggle.click());
  });

  test('a new order glides', async ({ page }) => {
    await smooth(page, targets, () => page.getByRole('button', { name: 'Reverse' }).click());
    await expect.poll(() => order(page)).toEqual([...names].reverse());
  });
});

test('dragging near the edge of a scrolling box scrolls it', async ({ page }) => {
  await openStory(page, 'data-sortablelist--long');
  const scroller = page.getByTestId('scroller');
  const box = (await scroller.boundingBox())!;
  const grip = (await handle(page, 'item-0').boundingBox())!;
  await page.mouse.move(grip.x + 20, grip.y + 20);
  await page.mouse.down();
  await page.mouse.move(grip.x + 20, box.y + box.height - 8, { steps: 8 });
  await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(200);
  await page.mouse.up();
  expect((await order(page)).indexOf('item-0')).toBeGreaterThan(5);
});

test('keys keep the item in sight in a scrolling box', async ({ page }) => {
  await openStory(page, 'data-sortablelist--long');
  const item = handle(page, 'item-0');
  await item.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('End');
  await expect(page.getByTestId('item-0')).toBeInViewport();
  // Dropped once it is there: Firefox then kept the rows above in place instead.
  await settle(page);
  await page.keyboard.press('Space');
  await settle(page);
  await expect(item).toBeFocused();
  await expect(item).toBeInViewport();
});

test('is accessible at rest and with an item picked up', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await openStory(page, 'data-sortablelist--rich-rows', { theme });
    await expectNoAxeViolations(page);
    await page.getByRole('button').first().click();
    await expectNoAxeViolations(page);
  }
  await expectTargetSize(page.getByRole('button'));
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('nothing glides', async ({ page }) => {
    const item = handle(page, 'notes');
    await item.focus();
    await page.keyboard.press('Space');
    await settle(page);
    await smooth(page, targets, () => page.keyboard.press('ArrowDown'), { reducedMotion: true });
    await smooth(page, targets, () => page.keyboard.press('Space'), { reducedMotion: true });
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);

  test('a picked up item is outlined', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours');
    await openStory(page, 'data-sortablelist--playground', { forcedColors: true });
    const item = handle(page, 'notes');
    await tabTo(page, item);
    await expectFocusVisible(item);
    await expect(page.getByTestId('notes')).toHaveCSS('outline-style', 'none');
    await page.keyboard.press('Space');
    await expect(page.getByTestId('notes')).toHaveCSS('outline-style', 'solid');
  });
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('fits, also right to left', async ({ page }) => {
    await openStory(page, 'data-sortablelist--rich-rows', { dir: 'rtl' });
    await expectNoHorizontalScroll(page);
  });
});

test.describe('a narrow screen', () => {
  test.use(emulate.reflow);

  test('fits', async ({ page }) => {
    await openStory(page, 'data-sortablelist--rich-rows');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a finger drags by the handle', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'touch dragging is sent through CDP');
    await openStory(page, 'data-sortablelist--playground');
    const box = (await handle(page, 'design').boundingBox())!;
    const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await swipe(page, from, { x: from.x, y: from.y + 140 });
    await expect.poll(() => order(page)).toEqual(['notes', 'upload', 'design', 'tokens']);
  });
});
