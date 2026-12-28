// A divider is not interactive: it has no keys, focus ring, target size, popup,
// form value or state of its own, so those points of docs/quality.md do not
// apply. Only a label that arrives, changes or leaves animates.
import type { ElementHandle, Locator, Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectNoHorizontalScroll,
  expectSmooth,
  openStory,
  recordMotion,
  tabSequence,
  test,
} from '../../../test/browser';

const id = (story: string) => `data-divider--${story}`;

const size = async (locator: Locator) => {
  const box = (await locator.boundingBox())!;
  return [box.width, box.height];
};

// The line of a full or inset divider is its ::before.
const lineWidth = (separator: Locator) =>
  separator.evaluate((element) => parseFloat(getComputedStyle(element, '::before').width));

/** The divider a label is in. */
const dividerOf = (label: Locator) => label.locator('xpath=ancestor::*[@data-orientation][1]');

/** The two lines beside a label. */
const labelLines = (label: Locator) => dividerOf(label).locator('> [aria-hidden]');

/** Hiding the element changes what is on screen, so it was drawing something. */
async function expectPainted(locator: Locator) {
  const page = locator.page();
  await locator.scrollIntoViewIfNeeded();
  const box = (await locator.boundingBox())!;
  // A pixel around: a line on a half pixel is painted to one side of its box.
  const clip = {
    x: Math.floor(box.x) - 1,
    y: Math.floor(box.y) - 1,
    width: Math.ceil(box.width) + 2,
    height: Math.ceil(box.height) + 2,
  };
  const shot = () => page.screenshot({ clip });
  // A handle: a hidden element drops out of a locator by role.
  const element = (await locator.elementHandle()) as ElementHandle<HTMLElement>;
  const shown = await shot();
  await element.evaluate((node) => (node.style.visibility = 'hidden'));
  const hidden = await shot();
  await element.evaluate((node) => (node.style.visibility = ''));
  expect(shown.equals(hidden), `${locator} paints nothing`).toBe(false);
}

test('has the sizes of the design', async ({ page }) => {
  await openStory(page, id('variants'));
  const separators = page.getByRole('separator');
  const [full, inset, vertical] = [separators.nth(0), separators.nth(1), separators.nth(2)];
  expect(await size(full)).toEqual([240, 1]);
  expect(await lineWidth(full)).toBe(240);
  expect(await size(inset)).toEqual([240, 1]);
  expect(await lineWidth(inset)).toBe(208);
  expect(await size(vertical)).toEqual([1, 40]);

  const label = page.getByText('Label', { exact: true }).last();
  const [width, height] = await size(dividerOf(label));
  expect([width, height]).toEqual([240, 20]);
  const [first, second] = await labelLines(label).all();
  const lineBox = await size(first!);
  expect(lineBox[1]).toBe(1);
  // Firefox rounds the two halves to layout units, 1/60px apart.
  expect((await size(second!))[0]).toBeCloseTo(lineBox[0]!, 1);
  // Design: 92px beside a 32px word. Font rendering moves it by a pixel or so.
  expect(Math.abs(lineBox[0]! - 92)).toBeLessThan(3);
});

test('is not a Tab stop', async ({ page }) => {
  await openStory(page, id('examples'));
  expect(await tabSequence(page, 5)).toEqual([
    'button "Sign in with email"',
    'button "GitHub"',
    'button "Copy"',
    'button "Share"',
    'button "Delete"',
  ]);
});

for (const theme of ['light', 'dark'] as const) {
  test(`paints every line in ${theme}`, async ({ page }) => {
    await openStory(page, id('variants'), { theme });
    for (const separator of await page.getByRole('separator').all()) await expectPainted(separator);
    for (const line of await labelLines(page.getByText('Label', { exact: true }).last()).all()) {
      await expectPainted(line);
    }
  });
}

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  for (const theme of ['light', 'dark'] as const) {
    test(`keeps every line in ${theme}`, async ({ page }) => {
      await openStory(page, id('variants'), { theme });
      for (const separator of await page.getByRole('separator').all()) {
        await expectPainted(separator);
      }
      for (const line of await labelLines(page.getByText('Label', { exact: true }).last()).all()) {
        await expectPainted(line);
      }
    });
  }
});

test('mirrors in right-to-left', async ({ page }) => {
  await openStory(page, id('variants'), { dir: 'rtl' });
  expect(await lineWidth(page.getByRole('separator').nth(1))).toBe(208);
  const label = page.getByText('Label', { exact: true }).last();
  const [first, second] = await labelLines(label).all();
  expect((await size(first!))[0]).toBeCloseTo((await size(second!))[0]!, 1);
  // The first line now starts at the right.
  expect((await first!.boundingBox())!.x).toBeGreaterThan((await second!.boundingBox())!.x);
});

test.describe('long labels', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`wrap between lines that stay, ${dir}`, async ({ page }) => {
      await openStory(page, id('long-content'), { dir });
      for (const text of [/organisation/, /Donaudampf/]) {
        const label = page.getByText(text);
        const box = (await label.boundingBox())!;
        const parent = (await dividerOf(label).boundingBox())!;
        expect(box.height).toBeGreaterThan(20);
        expect(box.x).toBeGreaterThanOrEqual(parent.x);
        expect(box.x + box.width).toBeLessThanOrEqual(parent.x + parent.width);
        for (const line of await labelLines(label).all()) {
          expect((await size(line))[0]).toBeGreaterThanOrEqual(16);
        }
      }
    });
  }
});

for (const [name, device] of [
  ['200% zoom', emulate.zoom200],
  ['320px', emulate.reflow],
  ['touch screen', emulate.touch],
] as const) {
  test.describe(name, () => {
    test.use(device);
    test('fits', async ({ page }) => {
      for (const story of ['variants', 'examples', 'long-content', 'empty-label']) {
        for (const dir of ['ltr', 'rtl'] as const) {
          await openStory(page, id(story), { dir });
          await expectNoHorizontalScroll(page);
        }
      }
    });
  });
}

// A wrapped label is taller than one line: a column short of room must not
// squeeze it under what comes next.
test('keeps its height in a column that is too short', async ({ page }) => {
  await openStory(page, id('long-content'));
  const dividers = page.locator('#storybook-root [data-orientation]');
  const heights = () =>
    dividers.evaluateAll((all) => all.map((element) => element.getBoundingClientRect().height));
  const free = await heights();
  await dividers.first().evaluate((element) => {
    const column = element.parentElement!;
    column.style.height = '80px';
    column.style.overflow = 'auto';
  });
  expect(await heights()).toEqual(free);
});

test('does not animate on its first render', async ({ page }) => {
  await openStory(page, id('variants'));
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

const parts = {
  divider: '#storybook-root [data-orientation]',
  first: '#storybook-root [data-orientation] > span:first-child',
  room: '#storybook-root [data-orientation] > span:nth-child(2)',
  last: '#storybook-root [data-orientation] > span:last-child',
  below: '#storybook-root p',
};

const choose = (page: Page, name: string) => page.getByRole('button', { name }).click();

// From a plain line and through every kind of change, ending without a label.
const changes = ['Short', 'Long', 'Wrapped', 'Short', 'None', 'Wrapped', 'None'];

for (const dir of ['ltr', 'rtl'] as const) {
  test(`eases a label that arrives, changes and leaves, ${dir}`, async ({ page }) => {
    await openStory(page, id('changing-label'), { dir });
    const divider = page.locator(parts.divider);
    await divider.evaluate((element) => (element.dataset.kept = ''));
    for (const [index, name] of changes.entries()) {
      // The two lines come with the first label: there is nothing to measure before.
      const { divider: own, below, room } = parts;
      const targets = index === 0 ? { divider: own, below } : { ...parts, room };
      await test.step(`to ${name}`, async () => {
        await expectSmooth(await recordMotion(page, { targets, action: () => choose(page, name) }));
      });
    }
    // Still the same element, and a separator again.
    await expect(divider).toHaveAttribute('data-kept', '');
    await expect(divider).toHaveRole('separator');
    expect((await size(divider))[1]).toBe(1);
  });
}

test('turns round halfway', async ({ page }) => {
  await openStory(page, id('changing-label'));
  await choose(page, 'Short');
  await page.waitForFunction(() => document.getAnimations().length === 0);
  for (const [to, back] of [
    ['Wrapped', 'Short'],
    ['None', 'Short'],
  ] as const) {
    await expectSmooth(
      await recordMotion(page, {
        targets: parts,
        action: async () => {
          await choose(page, to);
          await page.waitForTimeout(150);
          await choose(page, back);
        },
      }),
      // It goes back the way it came.
      { allowReturn: true },
    );
  }
});

test('only fades under reduced motion', async ({ page }) => {
  await openStory(page, id('changing-label'), { reducedMotion: true });
  await choose(page, 'Short');
  await page.waitForFunction(() => document.getAnimations().length === 0);
  for (const name of ['Wrapped', 'None', 'Long']) {
    const animated = await page.evaluate(() => document.getAnimations().length);
    expect(animated).toBe(0);
    await choose(page, name);
    const properties = await page.evaluate(() =>
      document
        .getAnimations()
        .map((animation) =>
          animation instanceof CSSTransition ? animation.transitionProperty : 'size',
        ),
    );
    expect(properties).not.toContain('size');
    expect(properties).not.toEqual([]);
    await page.waitForFunction(() => document.getAnimations().length === 0);
  }
});

test('is accessible in both themes', async ({ page }) => {
  await checkStoriesA11y(page, 'Data/Divider');
});
