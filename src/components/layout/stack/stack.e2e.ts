import type { Locator, Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  openStory,
  pressTab,
  recordMotion,
  settle,
  test,
} from '../../../test/browser';

// A stack paints nothing, holds no state, takes no focus and has nothing to
// hover or tap: forced colours, focus rings, target size and touch belong to
// what is put in it. What it does is place items, mirror them right to left,
// reflow them, and ease a gap that changes.

const boxes = (stack: Locator) =>
  stack.locator(':scope > *').evaluateAll((items) =>
    items.map((item) => {
      const { x, y, width, height } = item.getBoundingClientRect();
      return { x, y, width, height };
    }),
  );

const box = async (locator: Locator) => (await locator.boundingBox())!;

test('matches the Figma matrix', async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 700 });
  await openStory(page, 'layout-stack--variants');
  for (const gap of [4, 8, 12, 16, 24, 32]) {
    const column = page.getByTestId(`vertical-${gap}`);
    const [a, b, c] = await boxes(column);
    expect([b!.y - a!.y - a!.height, c!.y - b!.y - b!.height]).toEqual([gap, gap]);
    expect(await box(column)).toMatchObject({ width: 120, height: 96 + 2 * gap });

    const row = page.getByTestId(`horizontal-${gap}`);
    const [d, e, f] = await boxes(row);
    expect([e!.x - d!.x - d!.width, f!.x - e!.x - e!.width]).toEqual([gap, gap]);
    expect(await box(row)).toMatchObject({ width: 144 + 2 * gap, height: 48 });
  }
});

test('aligns and justifies', async ({ page }) => {
  await openStory(page, 'layout-stack--alignment');
  /** Where the three items are, from the padding edge of their 200×120 box. */
  const places = async (name: string) => {
    const stack = page.getByTestId(name);
    const outer = await box(stack);
    return (await boxes(stack)).map((item) => [item.x - outer.x - 12, item.y - outer.y - 12]);
  };
  // The content box is 176×96, the items 32 wide and 24, 40 and 32 high.
  expect(await places('Align start')).toEqual([
    [0, 0],
    [40, 0],
    [80, 0],
  ]);
  expect(await places('Align center')).toEqual([
    [0, 36],
    [40, 28],
    [80, 32],
  ]);
  expect(await places('Align end')).toEqual([
    [0, 72],
    [40, 56],
    [80, 64],
  ]);
  expect(await places('Justify center')).toEqual([
    [32, 36],
    [72, 28],
    [112, 32],
  ]);
  expect(await places('Space between')).toEqual([
    [0, 36],
    [72, 28],
    [144, 32],
  ]);
});

test('fills a column and hugs a row by default', async ({ page }) => {
  await openStory(page, 'layout-stack--examples');
  const header = await box(page.getByTestId('header'));
  const field = await box(page.locator('form > *').first());
  expect(field.width).toBe(header.width);
  const save = await box(page.getByRole('button', { name: 'Save' }));
  expect(save.width).toBeLessThan(header.width / 2);
});

test('follows the reading order with Tab', async ({ page }) => {
  await openStory(page, 'layout-stack--examples');
  for (const locator of [
    page.getByRole('button', { name: 'Export' }),
    page.getByRole('button', { name: 'New report' }),
    page.getByRole('textbox', { name: 'Name' }),
    page.getByRole('textbox', { name: 'Email' }),
    page.getByRole('button', { name: 'Save' }),
    page.getByRole('button', { name: 'Reset' }),
  ]) {
    await pressTab(page);
    await expect(locator).toBeFocused();
  }
});

test('mirrors a row right to left', async ({ page }) => {
  await openStory(page, 'layout-stack--playground', {
    dir: 'rtl',
    args: { orientation: 'horizontal', gap: 16 },
  });
  const stack = page.getByTestId('stack');
  const outer = await box(stack);
  const [a, b, c] = await boxes(stack);
  expect(a!.x + a!.width).toBe(outer.x + outer.width);
  expect(a!.x - b!.x - b!.width).toBe(16);
  expect(b!.x - c!.x - c!.width).toBe(16);
});

/** Every item ends inside the stack, at both sides. */
async function expectInside(page: Page, id: string) {
  const stack = page.getByTestId(id);
  const outer = await box(stack);
  for (const item of await boxes(stack)) {
    expect(item.x).toBeGreaterThanOrEqual(outer.x - 0.5);
    expect(item.x + item.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
  }
}

for (const [name, setting] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(setting);

    for (const dir of ['ltr', 'rtl'] as const) {
      test(`reflows long content and many items, ${dir}`, async ({ page }) => {
        await openStory(page, 'layout-stack--long-content', { dir });
        await expectNoHorizontalScroll(page);
        for (const id of ['column', 'row', 'beside']) await expectInside(page, id);
        // An item with flex-1 stays beside its neighbour.
        const [picture, text] = await boxes(page.getByTestId('beside'));
        expect(text!.y).toBeLessThan(picture!.y + picture!.height);
      });

      test(`wraps the example rows, ${dir}`, async ({ page }) => {
        await openStory(page, 'layout-stack--examples', { dir });
        await expectNoHorizontalScroll(page);
        await expectInside(page, 'header');
      });
    }
  });
}

/** The space after the first item, which is what a gap moves. */
const third = (direction: string) => `[data-testid=${direction}] > :nth-child(3)`;

const gapOf = (locator: Locator, direction: 'horizontal' | 'vertical') =>
  locator.evaluate(
    (element, property) => parseFloat(getComputedStyle(element)[property]),
    direction === 'horizontal' ? ('columnGap' as const) : ('rowGap' as const),
  );

for (const direction of ['horizontal', 'vertical'] as const) {
  const story =
    direction === 'horizontal'
      ? 'layout-stack--changing-gap'
      : 'layout-stack--changing-gap-in-a-column';

  test(`eases a new gap in a ${direction} stack, there, back and halfway`, async ({ page }) => {
    await openStory(page, story);
    const stack = page.getByTestId(direction);
    const gap = (value: number) =>
      page.getByRole('button', { name: `Gap ${value}`, exact: true }).click();
    const targets = { item: third(direction), stack: `[data-testid=${direction}]` };

    for (const value of [32, 4]) {
      await expectSmooth(await recordMotion(page, { targets, action: () => gap(value) }));
      expect(await gapOf(stack, direction)).toBe(value);
    }

    // Turned back before it arrived, then asked for the same again.
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: async () => {
          await gap(32);
          await page.waitForTimeout(300);
          await gap(4);
          await gap(4);
        },
      }),
      { allowReturn: true },
    );
    await settle(page);
    expect(await gapOf(stack, direction)).toBe(4);
  });

  test(`changes a ${direction} gap at once under reduced motion`, async ({ page }) => {
    await openStory(page, story, { reducedMotion: true });
    await expectSmooth(
      await recordMotion(page, {
        targets: { item: third(direction) },
        action: () => page.getByRole('button', { name: 'Gap 32', exact: true }).click(),
      }),
      { reducedMotion: true },
    );
    expect(await gapOf(page.getByTestId(direction), direction)).toBe(32);
  });
}

test('closes the gap of a dismissed item as it folds', async ({ page }) => {
  await openStory(page, 'layout-stack--dismissing-an-item');
  const dismiss = page.getByRole('button', { name: 'Dismiss' });
  const after = page.getByTestId('after');
  const start = await box(after);

  for (const left of [1, 0]) {
    const before = await box(after);
    const item = await box(page.getByRole('status').first());
    await expectSmooth(
      await recordMotion(page, {
        targets: { after: '[data-testid=after]' },
        action: () => dismiss.first().click(),
      }),
    );
    await expect(dismiss).toHaveCount(left);
    // The item and its gap, no more and no less.
    expect((await box(after)).y).toBeCloseTo(before.y - item.height - 24, 0);
  }
  expect((await box(after)).y).toBeLessThan(start.y);
});

test('closes the gap of an item folding out of a row, and opens it again', async ({ page }) => {
  await openStory(page, 'layout-stack--folding-an-item-in-a-row');
  const toggle = page.getByRole('button', { name: 'Toggle the middle item' });
  const after = page.getByTestId('after');
  const start = (await box(after)).x;

  for (const x of [start - 48 - 16, start]) {
    await expectSmooth(
      await recordMotion(page, {
        targets: { after: '[data-testid=after]' },
        action: () => toggle.click(),
      }),
    );
    expect((await box(after)).x).toBeCloseTo(x, 0);
  }
});

test('stories are accessible in the dark', async ({ page }) => {
  for (const id of ['examples', 'alignment', 'long-content']) {
    await openStory(page, `layout-stack--${id}`, { theme: 'dark' });
    await expectNoAxeViolations(page);
  }
});
