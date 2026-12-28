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
  tabTo,
  test,
  type AnalyzeOptions,
} from '../../../test/browser';

const themes = ['light', 'dark'] as const;

const targets = {
  pressing: '[data-testid=pressing]',
  counting: '[data-testid=counting]',
  swapping: '[data-testid=swapping]',
  optional: '[data-testid=optional-icon]',
  icon: '[data-testid=optional-icon] > .motion-collapse-x',
};

// A change of mind halfway goes back the way it came, on purpose. Jumps, a
// wrong last frame and anything appearing or vanishing at once still fail.
const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward', 'flicker', 'missing'] };

/** A computed style on every frame while the action runs. */
async function framesOf(element: Locator, properties: string[], action: () => Promise<unknown>) {
  const handle = await element.evaluateHandle((node, names) => {
    const frames: string[][] = [];
    const tick = () => {
      const style = getComputedStyle(node);
      frames.push(names.map((name) => style.getPropertyValue(name)));
      if (frames.length < 60) requestAnimationFrame(tick);
    };
    tick();
    return frames;
  }, properties);
  await action();
  await element.page().waitForFunction((frames) => frames.length >= 60, handle);
  return handle.jsonValue();
}

async function smoothClicks(page: Page, name: string, options?: AnalyzeOptions) {
  const button = page.getByRole('button', { name });
  const recording = await recordMotion(page, { targets, action: () => button.click() });
  await expectSmooth(recording, { ...options, ignore: ['missing', ...(options?.ignore ?? [])] });
  return recording;
}

test('matches the sizes of the design', async ({ page }) => {
  await openStory(page, 'forms-toggle--all-states');
  for (const [size, height] of [
    ['xs', 24],
    ['sm', 32],
    ['md', 40],
    ['lg', 48],
  ] as const) {
    const row = page.getByText(`ghost · ${size} · off`);
    const toggle = row.locator('xpath=following-sibling::div[1]/button');
    await expect(toggle).toHaveCSS('height', `${height}px`);
  }
  await openStory(page, 'forms-toggle--examples');
  // An icon or a single letter alone is a circle.
  for (const [name, size] of [
    ['List', 32],
    ['Monday', 40],
    ['Wednesday', 40],
  ] as const) {
    const box = (await page.getByRole('button', { name }).boundingBox())!;
    expect([Math.round(box.width), Math.round(box.height)]).toEqual([size, size]);
  }
});

test('pressing does not change the size', async ({ page }) => {
  await openStory(page, 'forms-toggle--motion');
  const toggle = page.getByTestId('pressing');
  const before = await toggle.boundingBox();
  await toggle.click();
  await settle(page);
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(await toggle.boundingBox()).toEqual(before);
});

for (const theme of themes) {
  test(`fades its fill in and out (${theme})`, async ({ page }) => {
    await openStory(page, 'forms-toggle--motion', { theme });
    const toggle = page.getByTestId('pressing');
    await toggle.hover();
    await settle(page);
    for (let time = 0; time < 2; time++) {
      const frames = await framesOf(toggle, ['background-color'], () =>
        // By key, so that the pointer stays put and only the state changes.
        toggle.press('Space'),
      );
      // Colours between the two ends: it did not switch at once.
      expect(new Set(frames.map(String)).size).toBeGreaterThan(2);
    }
  });

  test(`shows focus (${theme})`, async ({ page }) => {
    await openStory(page, 'forms-toggle--motion', { theme });
    const toggle = page.getByTestId('pressing');
    await tabTo(page, toggle);
    await expectFocusVisible(toggle);
    await page.keyboard.press('Space');
    await expectFocusVisible(toggle);
  });
}

test.describe('motion', () => {
  test('a new label eases the width', async ({ page }) => {
    await openStory(page, 'forms-toggle--motion');
    for (const name of ['Change count', 'Change count', 'Toggle label', 'Toggle label']) {
      await smoothClicks(page, name);
    }
    await expect(page.getByTestId('swapping')).toHaveText('Notify me');
  });

  test('an icon changes, leaves and comes back smoothly', async ({ page }) => {
    await openStory(page, 'forms-toggle--motion');
    for (const name of ['Change icon', 'Change icon', 'Toggle icon', 'Toggle icon']) {
      await smoothClicks(page, name);
    }
  });

  test('takes changes halfway', async ({ page }) => {
    await openStory(page, 'forms-toggle--motion');
    for (const name of ['Change count', 'Change icon', 'Toggle icon', 'Toggle label']) {
      const button = page.getByRole('button', { name });
      await expectSmooth(
        await recordMotion(page, {
          targets,
          action: async () => {
            await button.click();
            await page.waitForTimeout(150);
            await button.click();
          },
        }),
        reversed,
      );
    }
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('nothing moves or resizes on the way', async ({ page }) => {
    await openStory(page, 'forms-toggle--motion', { reducedMotion: true });
    for (const name of ['Change count', 'Change icon', 'Toggle icon', 'Toggle icon']) {
      const button = page.getByRole('button', { name });
      await expectSmooth(await recordMotion(page, { targets, action: () => button.click() }), {
        reducedMotion: true,
        ignore: ['missing'],
      });
    }
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('a pressed toggle and focus stay visible', async ({ page }) => {
    await openStory(page, 'forms-toggle--motion', { forcedColors: true });
    const toggle = page.getByTestId('pressing');
    const fill = () => toggle.evaluate((element) => getComputedStyle(element).backgroundColor);
    await expect(toggle).toHaveCSS('outline-style', 'solid');
    const off = await fill();
    await tabTo(page, toggle);
    await expectFocusVisible(toggle);
    await page.keyboard.press('Space');
    await settle(page);
    expect(await fill()).not.toBe(off);
    await expectFocusVisible(toggle);
  });
});

test.describe('reflow', () => {
  test.use(emulate.reflow);

  test('long content wraps without scrolling sideways', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openStory(page, 'forms-toggle--long-content', { dir });
      await expectNoHorizontalScroll(page);
      await expectTargetSize(page.getByRole('button'));
    }
  });
});

test('puts the icon on the right in right-to-left text', async ({ page }) => {
  await openStory(page, 'forms-toggle--playground', { dir: 'rtl' });
  const toggle = page.getByRole('button');
  const icon = (await toggle.locator('svg').boundingBox())!;
  const label = (await toggle.getByText('Favorite').boundingBox())!;
  expect(icon.x).toBeGreaterThan(label.x);
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('presses and releases by tap', async ({ page }) => {
    await openStory(page, 'forms-toggle--playground');
    const toggle = page.getByRole('button');
    await toggle.tap();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await toggle.tap();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expectTargetSize(toggle);
  });
});

test('has no accessibility violations', async ({ page }) => {
  await checkStoriesA11y(page, 'Forms/Toggle');
});
