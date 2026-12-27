// A divider is not interactive: it has no keys, focus ring, target size, popup,
// form value or state of its own, so those points of docs/quality.md do not
// apply. It does not animate either, which is checked below.
import type { ElementHandle, Locator } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectNoHorizontalScroll,
  openStory,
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

/** The two lines beside a label. */
const labelLines = (label: Locator) => label.locator('xpath=..').locator('[aria-hidden]');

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
  const [width, height] = await size(label.locator('xpath=..'));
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
        const parent = (await label.locator('xpath=..').boundingBox())!;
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

// Nothing appears, moves or fades, with or without reduced motion, so there is
// no recording to analyse.
for (const reducedMotion of [false, true]) {
  test(`does not animate${reducedMotion ? ' with reduced motion' : ''}`, async ({ page }) => {
    await openStory(page, id('variants'), { reducedMotion });
    const moving = await page.locator('#storybook-root').evaluate((root) =>
      [root, ...root.querySelectorAll('*')].flatMap((element) =>
        [null, '::before'].flatMap((pseudo) => {
          const style = getComputedStyle(element, pseudo);
          return style.transitionDuration === '0s' && style.animationName === 'none'
            ? []
            : [`${element.outerHTML.slice(0, 80)} ${pseudo ?? ''}`];
        }),
      ),
    );
    expect(moving).toEqual([]);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });
}

test('is accessible in both themes', async ({ page }) => {
  await checkStoriesA11y(page, 'Data/Divider');
});
