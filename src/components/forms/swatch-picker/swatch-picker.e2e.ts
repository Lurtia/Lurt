import type { Locator, Page } from '@playwright/test';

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
  systemColor,
  tabTo,
  test,
} from '../../../test/browser';

// Of docs/quality.md: it has no popup, so no focus placement or return and no
// Escape, and no loading state or swipe.
const radio = (page: Page, name: string) => page.getByRole('radio', { name });
const mark = (value: string) => `[data-swatch=${value}] > span + span`;

/** The ring, the lift and the colour of a swatch, as they are painted now. */
const paint = (swatch: Locator) =>
  swatch.evaluate((node) => {
    const style = getComputedStyle(node);
    const colour = getComputedStyle(node.firstElementChild!);
    return {
      ring: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`,
      ringColor: style.outlineColor,
      shadow: style.boxShadow,
      fill: colour.backgroundColor,
    };
  });

/** A token as the page computes it. */
const token = (page: Page, name: string) =>
  page.evaluate((variable) => {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = `var(${variable})`;
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, name);

test('has the sizes and colours of the design', async ({ page }) => {
  await openStory(page, 'forms-swatchpicker--playground');
  const boxes = await page
    .getByRole('radio')
    .evaluateAll((radios) => radios.map((node) => node.getBoundingClientRect().toJSON()));
  expect(boxes).toHaveLength(10);
  for (const box of boxes) expect([box.width, box.height]).toEqual([32, 32]);
  // Five to a row, 20px apart, the rows 10px apart.
  expect(boxes[1]!.x - boxes[0]!.x).toBe(52);
  expect(boxes[4]!.y).toBe(boxes[0]!.y);
  expect(boxes[5]!.x).toBe(boxes[0]!.x);
  expect(boxes[5]!.y - boxes[0]!.y).toBe(42);

  const picked = await paint(radio(page, 'Blue'));
  expect(picked.ring).toBe(`solid 2px ${await token(page, '--lurt-text')}`);
  expect(picked.fill).toBe('rgb(47, 82, 214)');
  expect((await paint(radio(page, 'Teal'))).ringColor).toBe('rgba(0, 0, 0, 0)');
  const check = (await page.locator(`${mark('blue')} svg`).boundingBox())!;
  expect([check.width, check.height]).toEqual([16, 16]);
  await expectTargetSize(page.getByRole('radio'));
});

test('lifts under the pointer', async ({ page }) => {
  await openStory(page, 'forms-swatchpicker--playground');
  const teal = radio(page, 'Teal');
  const rest = (await paint(teal)).shadow;
  await teal.hover();
  await expect.poll(async () => (await paint(teal)).shadow).not.toBe(rest);
});

for (const theme of ['light', 'dark'] as const) {
  test(`shows where focus is, picked and not, ${theme}`, async ({ page }) => {
    await openStory(page, 'forms-swatchpicker--playground', { theme });
    await tabTo(page, radio(page, 'Blue'));
    await expectFocusVisible(radio(page, 'Blue'));
    await page.keyboard.press('ArrowRight');
    await expect(radio(page, 'Violet')).toBeChecked();
    await expectFocusVisible(radio(page, 'Violet'));
  });

  test(`has no violations in any state, ${theme}`, async ({ page }) => {
    await openStory(page, 'forms-swatchpicker--all-states', { theme });
    await expectNoAxeViolations(page);
  });
}

test.describe('motion', () => {
  test('brings the check of a pick in and takes the old one out', async ({ page }) => {
    await openStory(page, 'forms-swatchpicker--motion');
    for (const [from, to, pick] of [
      [null, 'teal', () => radio(page, 'Teal').click()],
      ['teal', 'sky', () => page.keyboard.press('ArrowRight')],
      ['sky', 'teal', () => page.getByRole('button', { name: 'Pick teal' }).click()],
      ['teal', null, () => page.getByRole('button', { name: 'Clear' }).click()],
    ] as const) {
      await settle(page);
      const targets = {
        ...(from && { leaving: mark(from) }),
        ...(to && { entering: mark(to) }),
      };
      const recording = await recordMotion(page, { targets, action: pick });
      await expectSmooth(recording);
    }
  });

  test('eases the ring from one colour to the next', async ({ page }) => {
    await openStory(page, 'forms-swatchpicker--motion');
    await settle(page);
    const seen = await radio(page, 'Teal').evaluate(async (node) => {
      const values = new Set<string>();
      (node as HTMLElement).click();
      const start = performance.now();
      while (performance.now() - start < 400) {
        values.add(getComputedStyle(node).outlineColor);
        await new Promise(requestAnimationFrame);
      }
      return values.size;
    });
    expect(seen).toBeGreaterThan(3);
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('only fades the check', async ({ page }) => {
      await openStory(page, 'forms-swatchpicker--playground', { reducedMotion: true });
      const recording = await recordMotion(page, {
        targets: { leaving: mark('blue'), entering: mark('teal') },
        action: () => radio(page, 'Teal').click(),
      });
      await expectSmooth(recording, { reducedMotion: true });
    });
  });
});

test('submits with a form, and goes back on reset', async ({ page }) => {
  await openStory(page, 'forms-swatchpicker--in-form');
  const output = page.locator('output');
  await radio(page, 'Green').click();
  await page.getByRole('button', { name: 'Create label' }).click();
  await expect(output).toHaveText('name=Design&colour=green');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(radio(page, 'Blue')).toBeChecked();
});

test('says why a Lurt form was not sent, smoothly, and sends once picked', async ({ page }) => {
  await openStory(page, 'forms-swatchpicker--in-lurt-form');
  const save = page.getByRole('button', { name: 'Save' });
  await settle(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: { save: 'button[type=submit]' },
      action: () => save.click(),
    }),
  );
  const red = await token(page, '--lurt-danger');
  await expect(radio(page, 'Blue')).toHaveCSS('outline-color', red);
  await expectNoAxeViolations(page);
  await radio(page, 'Teal').click();
  await save.click();
  await expect(page.locator('output')).toHaveText('teal');
});

test('runs from the right in right-to-left', async ({ page }) => {
  await openStory(page, 'forms-swatchpicker--playground', { dir: 'rtl' });
  const first = (await radio(page, 'Blue').boundingBox())!;
  const second = (await radio(page, 'Violet').boundingBox())!;
  expect(second.x).toBeLessThan(first.x);
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('fits', async ({ page }) => {
    await openStory(page, 'forms-swatchpicker--playground');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('a narrow screen', () => {
  test.use(emulate.reflow);

  test('fits', async ({ page }) => {
    await openStory(page, 'forms-swatchpicker--in-form');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('picks by a tap', async ({ page }) => {
    await openStory(page, 'forms-swatchpicker--playground');
    await radio(page, 'Teal').tap();
    await expect(radio(page, 'Teal')).toBeChecked();
  });
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test.use(emulate.forcedColors);

  test('keeps the colours, and rings the pick, the focus and an error', async ({ page }) => {
    await openStory(page, 'forms-swatchpicker--playground', { forcedColors: true });
    const canvas = await systemColor(page, 'Canvas');
    const text = await systemColor(page, 'CanvasText');
    const highlight = await systemColor(page, 'Highlight');
    const blue = radio(page, 'Blue');
    const teal = radio(page, 'Teal');
    expect((await paint(blue)).ring).toBe(`solid 2px ${text}`);
    expect((await paint(teal)).ring).toBe(`solid 4px ${canvas}`);
    expect((await paint(blue)).fill).toBe('rgb(47, 82, 214)');
    expect((await paint(teal)).fill).toBe('rgb(26, 156, 138)');
    await tabTo(page, blue);
    await expectFocusVisible(blue);
    await expect.poll(async () => (await paint(blue)).ring).toBe(`solid 4px ${highlight}`);

    await openStory(page, 'forms-swatchpicker--all-states', { forcedColors: true });
    const invalid = page.locator("[data-state-cell='invalid'] [role=radio]");
    expect((await paint(invalid.first())).ring).toBe(`solid 3px ${text}`);
    expect((await paint(invalid.last())).ring).toBe(`solid 1px ${text}`);
  });
});
