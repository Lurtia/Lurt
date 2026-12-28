import type { Locator } from '@playwright/test';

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

// A grid paints nothing, holds no state, takes no focus and has nothing to
// hover or tap: forced colours, focus rings, target size and touch belong to
// what is put in it. What it does is place cells, mirror them right to left,
// change its columns with the window, and ease a gap that changes.

const boxes = (grid: Locator) =>
  grid.locator(':scope > *').evaluateAll((cells) =>
    cells.map((cell) => {
      const { x, y, width, height } = cell.getBoundingClientRect();
      return { x, y, width, height };
    }),
  );

const box = async (locator: Locator) => (await locator.boundingBox())!;

const columnsOf = async (grid: Locator) => new Set((await boxes(grid)).map((cell) => cell.x)).size;

test('matches the Figma matrix', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 800 });
  await openStory(page, 'layout-grid--variants');
  for (const columns of [1, 2, 3, 4, 6, 12]) {
    for (const gap of [8, 16, 24]) {
      const grid = page.getByTestId(`${columns}-${gap}`);
      const cells = await boxes(grid);
      const width = (360 - gap * (columns - 1)) / columns;
      for (const cell of cells) expect(cell.width).toBeCloseTo(width, 0);
      expect(await columnsOf(grid)).toBe(columns);
      // Two rows, or two cells under each other.
      const next = cells[columns]!;
      expect(next.y - cells[0]!.y - cells[0]!.height).toBeCloseTo(gap, 0);
      expect((await box(grid)).height).toBeCloseTo(80 + gap, 0);
    }
  }
});

test('changes its columns with the width of the window', async ({ page }) => {
  await openStory(page, 'layout-grid--responsive');
  const grid = page.getByTestId('grid');
  for (const [width, columns] of [
    [320, 1],
    [639, 1],
    [640, 2],
    [1023, 2],
    [1024, 4],
    [1600, 4],
  ] as const) {
    await page.setViewportSize({ width, height: 700 });
    expect(await columnsOf(grid), `at ${width}px`).toBe(columns);
    await expectNoHorizontalScroll(page);
  }
});

test('mirrors its columns right to left', async ({ page }) => {
  await openStory(page, 'layout-grid--playground', { dir: 'rtl', args: { columns: 3 } });
  const grid = page.getByTestId('grid');
  const outer = await box(grid);
  const [a, b] = await boxes(grid);
  expect(a!.x + a!.width).toBeCloseTo(outer.x + outer.width, 0);
  expect(b!.x).toBeLessThan(a!.x);
});

for (const [name, setting] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(setting);

    for (const dir of ['ltr', 'rtl'] as const) {
      test(`keeps long content inside its columns, ${dir}`, async ({ page }) => {
        await openStory(page, 'layout-grid--long-content', { dir });
        await expectNoHorizontalScroll(page);
        const words = await boxes(page.getByTestId('words'));
        expect(words[1]!.width).toBeCloseTo(words[0]!.width, 0);
        expect(await columnsOf(page.getByTestId('many'))).toBe(6);
        // The long word breaks inside its cell.
        expect(
          await page
            .getByTestId('words')
            .locator(':scope > *')
            .evaluateAll((cells) => cells.every((cell) => cell.scrollWidth <= cell.clientWidth)),
        ).toBe(true);
      });

      test(`fits the dashboard example, ${dir}`, async ({ page }) => {
        await openStory(page, 'layout-grid--dashboard', { dir });
        await expectNoHorizontalScroll(page);
      });
    }
  });
}

const targets = { cell: '[data-testid=grid] > :nth-child(6)', grid: '[data-testid=grid]' };

test('eases a new gap, there, back and halfway', async ({ page }) => {
  await openStory(page, 'layout-grid--changing-gap');
  const grid = page.getByTestId('grid');
  const gap = (value: number) =>
    page.getByRole('button', { name: `Gap ${value}`, exact: true }).click();

  for (const value of [24, 8]) {
    await expectSmooth(await recordMotion(page, { targets, action: () => gap(value) }));
    await expect(grid).toHaveCSS('column-gap', `${value}px`);
  }
  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: async () => {
        await gap(24);
        await page.waitForTimeout(300);
        await gap(8);
        await gap(8);
      },
    }),
    { allowReturn: true },
  );
  await settle(page);
  await expect(grid).toHaveCSS('column-gap', '8px');
});

test('changes its gap at once under reduced motion', async ({ page }) => {
  await openStory(page, 'layout-grid--changing-gap', { reducedMotion: true });
  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: () => page.getByRole('button', { name: 'Gap 24', exact: true }).click(),
    }),
    { reducedMotion: true },
  );
  await expect(page.getByTestId('grid')).toHaveCSS('column-gap', '24px');
});

test('stories are accessible in the dark', async ({ page }) => {
  for (const id of ['dashboard', 'long-content']) {
    await openStory(page, `layout-grid--${id}`, { theme: 'dark' });
    await expectNoAxeViolations(page);
  }
});
