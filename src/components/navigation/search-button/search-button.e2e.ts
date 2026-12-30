// Points of docs/quality.md that a search button has no use for: forms, loading
// and error states, swiping, and popups of its own.
import type { Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectFocusReturns,
  expectFocusVisible,
  expectNoHorizontalScroll,
  expectOutlineOnFocusAlone,
  expectSmooth,
  expectTargetSize,
  openStory,
  recordMotion,
  settle,
  tabTo,
  test,
} from '../../../test/browser';

const playground = 'navigation-searchbutton--playground';
const motion = 'navigation-searchbutton--motion';

const search = (page: Page) => page.getByRole('button', { name: 'Search projects', exact: true });
const parts = {
  button: '#storybook-root button',
  icon: '#storybook-root button > span:first-child',
  text: '#storybook-root button > span:nth-child(2)',
  chip: '#storybook-root button kbd',
};
const wide = { width: 1000, height: 600 };
const narrow = { width: 390, height: 600 };
// Below `sm` with room for the whole pill, so that only the collapse changes it.
const belowSm = { width: 600, height: 600 };

test('is the 360 by 44 pill of the design', async ({ page }) => {
  await page.setViewportSize(wide);
  await openStory(page, playground);
  const box = (await search(page).boundingBox())!;
  expect([box.width, box.height]).toEqual([360, 44]);
  const icon = (await page.locator(parts.icon).boundingBox())!;
  expect([icon.x - box.x, icon.width]).toEqual([16, 18]);
  const chip = (await page.locator(parts.chip).boundingBox())!;
  expect(chip.height).toBe(28);
  expect(box.x + box.width - (chip.x + chip.width)).toBe(8);
});

test('is a round button with the icon alone on a narrow screen', async ({ page }) => {
  for (const dir of ['ltr', 'rtl'] as const) {
    await page.setViewportSize(narrow);
    await openStory(page, playground, { dir });
    const box = (await search(page).boundingBox())!;
    expect([box.width, box.height]).toEqual([44, 44]);
    const icon = (await page.locator(parts.icon).boundingBox())!;
    expect(icon.x + icon.width / 2).toBeCloseTo(box.x + 22, 0);
    await expect(page.locator(parts.text)).toHaveCSS('opacity', '0');
    await expect(page.locator(parts.chip)).toHaveCSS('opacity', '0');
  }
});

test('collapses and widens smoothly', async ({ page }) => {
  await page.setViewportSize(wide);
  await openStory(page, motion);
  for (const size of [belowSm, wide]) {
    const recording = await recordMotion(page, {
      targets: parts,
      action: () => page.setViewportSize(size),
    });
    await expectSmooth(recording);
    await settle(page);
  }
});

test('fades its shortcut out and in', async ({ page }) => {
  await openStory(page, motion);
  const toggle = page.getByRole('button', { name: 'Toggle shortcut' });
  const chip = {
    chip: '#storybook-root button kbd',
    wrapper: '#storybook-root button > span[aria-hidden]:last-child',
  };
  for (const count of [0, 1]) {
    const recording = await recordMotion(page, {
      targets: chip,
      action: async () => {
        await toggle.click();
        await expect(page.locator(chip.chip)).toHaveCount(count);
      },
    });
    await expectSmooth(recording, { ignore: ['missing'] });
    await settle(page);
  }
});

test('shows focus, and gets it back from the palette it opens', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await openStory(page, 'navigation-searchbutton--with-command-palette', { theme });
    await tabTo(page, search(page));
    await expectFocusVisible(search(page));
  }
  await expectFocusReturns(search(page), page.getByRole('dialog'));
});

test('is big enough to press', async ({ page }) => {
  await openStory(page, playground);
  await expectTargetSize(search(page), 44);
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);
  test('fits a header', async ({ page }) => {
    await openStory(page, 'navigation-searchbutton--examples');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('320px', () => {
  test.use(emulate.reflow);
  test('fits a header', async ({ page }) => {
    await openStory(page, 'navigation-searchbutton--examples');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);
  test('opens the palette with a tap', async ({ page }) => {
    await openStory(page, 'navigation-searchbutton--with-command-palette');
    await search(page).tap();
    await expect(page.getByRole('dialog')).toBeVisible();
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);
  test('collapses without moving', async ({ page }) => {
    await page.setViewportSize(wide);
    await openStory(page, motion);
    const recording = await recordMotion(page, {
      targets: parts,
      action: () => page.setViewportSize(belowSm),
    });
    await expectSmooth(recording, { reducedMotion: true });
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('keeps an edge, and outlines on focus alone', async ({ page }) => {
    await openStory(page, playground);
    await expect(search(page)).toHaveCSS('border-top-style', 'solid');
    await expectOutlineOnFocusAlone(search(page), () => tabTo(page, search(page)));
  });
});

test('every story is accessible, light and dark', async ({ page }) => {
  await checkStoriesA11y(page, 'Navigation/SearchButton');
});

// The label has no colour of its own: easing what it inherits would start over
// on every frame of the button's transition, and leave it behind.
test('its label follows its colour on every frame', async ({ page }) => {
  await openStory(page, playground);
  await page.evaluate(() =>
    document.documentElement.style.setProperty('--lurt-duration-quick', '600ms'),
  );
  const frames = search(page).evaluate(
    (element) =>
      new Promise<{ button: string; label: string }[]>((resolve) => {
        const label = element.querySelector(':scope > span:nth-child(2)')!;
        const seen: { button: string; label: string }[] = [];
        const start = performance.now();
        const tick = () => {
          seen.push({
            button: getComputedStyle(element).color,
            label: getComputedStyle(label).color,
          });
          if (performance.now() - start < 1500) requestAnimationFrame(tick);
          else resolve(seen);
        };
        requestAnimationFrame(tick);
      }),
  );
  await search(page).hover();
  const seen = await frames;
  expect(new Set(seen.map((frame) => frame.button)).size).toBeGreaterThan(5);
  const behind = seen.filter((frame) => frame.label !== frame.button);
  expect(behind.slice(0, 3), `${behind.length} of ${seen.length} frames differ`).toEqual([]);
});
