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
  pressTab,
  recordMotion,
  settle,
  tabTo,
  test,
  type AnalyzeOptions,
} from '../../../test/browser';

/** The variants of the Figma page. */
const designed = ['primary', 'secondary', 'outline', 'ghost', 'soft', 'danger'];
const variants = [...designed, 'ghost-neutral', 'ghost-danger'];
const themes = ['light', 'dark'] as const;

const targets = {
  plain: '[data-testid=plain]',
  plainSlot: '[data-testid=plain] .motion-collapse-x',
  withIcon: '[data-testid=with-icon]',
  icon: '[data-testid=with-icon] > span > .motion-swap:first-child',
  spinner: '[data-testid=with-icon] > span > .motion-swap + .motion-swap',
  optional: '[data-testid=optional-icons]',
  left: '[data-testid=optional-icons] > .motion-collapse-x:first-child',
  right: '[data-testid=optional-icons] > .motion-collapse-x:last-child',
  iconOnly: '[data-testid=icon-only]',
};

// A change of mind halfway goes back the way it came, on purpose. Jumps, a
// wrong last frame and anything appearing or vanishing at once still fail.
const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward', 'flicker', 'missing'] };

const toggles = (page: Page) => ({
  loading: page.getByRole('button', { name: 'Toggle loading' }),
  icons: page.getByRole('button', { name: 'Toggle icons' }),
});

/** Clicks and records; targets that are not there during this transition are fine. */
async function expectSmoothClicks(page: Page, button: Locator, options?: AnalyzeOptions) {
  const recording = await recordMotion(page, { targets, action: () => button.click() });
  await expectSmooth(recording, { ...options, ignore: ['missing', ...(options?.ignore ?? [])] });
}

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

test.describe('motion', () => {
  test('the spinner and the icons join and leave smoothly', async ({ page }) => {
    await openStory(page, 'forms-button--motion');
    const { loading, icons } = toggles(page);
    for (const button of [loading, loading, icons, icons]) {
      await expectSmoothClicks(page, button);
    }
  });

  test('reverses halfway and takes rapid toggling', async ({ page }) => {
    await openStory(page, 'forms-button--motion');
    for (const button of Object.values(toggles(page))) {
      for (const [times, pause] of [
        [2, 250],
        [7, 60],
        [6, 30],
      ]) {
        const recording = await recordMotion(page, {
          targets,
          action: async () => {
            for (let index = 0; index < times!; index++) {
              await button.click();
              await page.waitForTimeout(pause!);
            }
          },
        });
        await expectSmooth(recording, reversed);
      }
    }
    // Fifteen clicks each, so both are on at the end.
    await settle(page);
    await expect(page.locator(targets.plain)).toHaveAttribute('aria-busy', 'true');
    await expect(page.locator(targets.spinner)).toHaveCSS('opacity', '1');
    await expect(page.locator('[data-testid=optional-icons] > .motion-collapse-x')).toHaveCount(2);
  });

  for (const reducedMotion of [false, true]) {
    const still = reducedMotion ? ', also under reduced motion' : '';

    test(`one icon cross-fades into another${still}`, async ({ page }) => {
      await openStory(page, 'forms-button--motion', { reducedMotion });
      const swap = page.getByRole('button', { name: 'Swap icon' });
      const layer = (button: string, icon: string) =>
        `[data-testid=${button}] [data-icon-layer]:has(> .lucide-${icon})`;
      const layers = {
        plus: layer('with-icon', 'plus'),
        check: layer('with-icon', 'check'),
        onlyPlus: layer('icon-only', 'plus'),
        onlyCheck: layer('icon-only', 'check'),
      };
      for (let time = 0; time < 2; time++) {
        const recording = await recordMotion(page, { targets: layers, action: () => swap.click() });
        await expectSmooth(recording, { reducedMotion });
      }
      // And back again before the first fade has ended.
      const recording = await recordMotion(page, {
        targets: layers,
        action: async () => {
          await swap.click();
          await page.waitForTimeout(150);
          await swap.click();
        },
      });
      await expectSmooth(recording, { ...reversed, reducedMotion });
    });
  }

  test('is smooth at the real speed', async ({ page }) => {
    await openStory(page, 'forms-button--motion');
    const recording = await recordMotion(page, {
      targets,
      slowDown: 1,
      action: () => toggles(page).loading.click(),
    });
    await expectSmooth(recording, { ignore: ['missing'] });
  });

  for (const variant of variants) {
    test(`${variant}: hover, press and focus change gradually`, async ({ page }) => {
      await openStory(page, 'forms-button--playground', { args: { variant } });
      await page.evaluate(() => {
        for (const name of ['instant', 'quick']) {
          document.documentElement.style.setProperty(`--lurt-duration-${name}`, '400ms');
        }
      });
      const button = page.getByRole('button');
      const properties = ['background-color', 'color', 'border-top-color', 'box-shadow'];
      const steps = [
        () => button.hover(),
        () => page.mouse.down(),
        () => page.mouse.up(),
        () => page.mouse.move(600, 400),
        async () => {
          await button.blur();
          await page.mouse.click(600, 400);
          await pressTab(page);
        },
        () => button.blur(),
      ];
      for (const [step, action] of steps.entries()) {
        const frames = await framesOf(button, properties, action);
        for (const [index, property] of properties.entries()) {
          const values = frames.map((frame) => frame[index]);
          if (values[0] === values.at(-1)) continue;
          expect(new Set(values).size, `${property} in step ${step}`).toBeGreaterThan(4);
        }
        await settle(page);
      }
    });
  }

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('nothing moves or resizes by degrees', async ({ page }) => {
      await openStory(page, 'forms-button--motion');
      const { loading, icons } = toggles(page);
      for (const button of [loading, loading, icons, icons]) {
        await expectSmoothClicks(page, button, { reducedMotion: true });
      }
    });

    test('a leaving icon fades at its full size', async ({ page }) => {
      await openStory(page, 'forms-button--motion');
      const { icons } = toggles(page);
      await icons.click();
      await settle(page);
      const slot = page.locator(targets.right);
      const properties = ['width', 'opacity', 'margin-inline-end'];
      const frames = await framesOf(slot, properties, () => icons.click());
      const leaving = frames.filter(([, opacity]) => opacity !== '' && opacity !== '1');
      expect(leaving.length).toBeGreaterThan(2);
      for (const [width, , margin] of leaving) expect([width, margin]).toEqual(['16px', '0px']);
    });
  });
});

test.describe('keyboard and focus', () => {
  for (const theme of themes) {
    test(`shows focus on every variant, ${theme}`, async ({ page }) => {
      for (const variant of variants) {
        await openStory(page, 'forms-button--playground', { theme, args: { variant } });
        const button = page.getByRole('button');
        await tabTo(page, button);
        await settle(page);
        await expectFocusVisible(button);
      }
    });
  }

  // Base UI leaves out the native attribute, so the button stays in the tab order.
  test('a disabled button that stays focusable shows its ring', async ({ page }) => {
    for (const variant of variants) {
      await openStory(page, 'forms-button--playground', { args: { variant } });
      const button = page.getByRole('button');
      await button.evaluate((element) => element.setAttribute('data-disabled', ''));
      await tabTo(page, button);
      await settle(page);
      await expectFocusVisible(button);
    }
  });

  test('keeps focus while loading and after it', async ({ page }) => {
    await openStory(page, 'forms-button--loading');
    const save = page.getByRole('button', { name: 'Save changes' });
    await tabTo(page, save);
    await page.keyboard.press('Enter');
    await expect(save).toHaveAttribute('aria-busy', 'true');
    await expect(save).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await expect(save).not.toHaveAttribute('aria-busy', 'true');
    await expect(save).toBeFocused();
  });

  test('announces that loading started, once', async ({ page }) => {
    await openStory(page, 'forms-button--motion');
    await expect(page.getByRole('status')).toHaveCount(0);
    await toggles(page).loading.click();
    // Three buttons start at once, and each says it.
    await expect(page.getByRole('status')).toHaveText(['Loading', 'Loading', 'Loading']);
    await expect(page.getByRole('status')).toHaveCount(0, { timeout: 10_000 });
  });
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test.use(emulate.forcedColors);

  const outline = (element: Locator) =>
    element.evaluate((node) => {
      const style = getComputedStyle(node);
      return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineOffset} ${style.outlineColor}`;
    });

  for (const title of ['button', 'iconbutton']) {
    test(`${title} keeps its edge and shows focus apart from it`, async ({ page }) => {
      for (const variant of variants) {
        await openStory(page, `forms-${title}--playground`, {
          forcedColors: true,
          args: { variant },
        });
        const button = page.getByRole('button');
        const resting = await outline(button);
        expect(resting).toContain('solid 1px -1px');
        await tabTo(page, button);
        await settle(page);
        const focused = await outline(button);
        expect(focused).toContain('solid 2px 2px');
        // The highlight colour, not only a wider line.
        expect(focused.split('px ').at(-1)).not.toBe(resting.split('px ').at(-1));
        await expectFocusVisible(button);
      }
    });
  }

  test('tells a disabled button from an enabled one', async ({ page }) => {
    await openStory(page, 'forms-button--playground', { forcedColors: true });
    const button = page.getByRole('button');
    const color = () => button.evaluate((element) => getComputedStyle(element).color);
    const enabled = await color();
    await button.evaluate((element) => element.setAttribute('data-disabled', ''));
    await settle(page);
    expect(await color()).not.toBe(enabled);
  });
});

test.describe('layout', () => {
  // The matrix columns are narrower than some loading buttons: a word must not
  // break there.
  test('one line keeps the designed heights in every state', async ({ page }) => {
    await openStory(page, 'forms-button--all-states');
    for (const [size, height] of [
      ['sm', 32],
      ['md', 40],
      ['lg', 48],
    ] as const) {
      const buttons = page.locator(`[data-matrix] > button.min-h-${height / 4}`);
      await expect(buttons, size).toHaveCount(designed.length * 6);
      const heights = await buttons.evaluateAll((all) =>
        all.map((button) => button.getBoundingClientRect().height),
      );
      expect(new Set(heights), size).toEqual(new Set([height]));
    }
  });

  test('the compact sizes are 24 and 28px high, ghosts included', async ({ page }) => {
    await openStory(page, 'forms-button--compact-sizes');
    for (const [size, height] of [
      ['2xs', 24],
      ['xs', 28],
    ] as const) {
      const buttons = page.locator(`button.min-h-${height / 4}, button.size-${height / 4}`);
      await expect(buttons, size).toHaveCount(variants.length + 1);
      for (const button of await buttons.all()) {
        expect((await button.boundingBox())!.height, size).toBe(height);
      }
    }
    await expectNoAxeViolations(page);
  });

  test('right to left puts the left icon on the right', async ({ page }) => {
    await openStory(page, 'forms-button--motion', { dir: 'rtl' });
    const { loading, icons } = toggles(page);
    await expectSmoothClicks(page, icons);
    const button = page.locator(targets.optional);
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    expect((await box(targets.left)).x).toBeGreaterThan((await box(targets.right)).x);
    await expect(button).toHaveCSS('direction', 'rtl');
    await expectSmoothClicks(page, icons);
    await expectSmoothClicks(page, loading);
    await expectSmoothClicks(page, loading);
  });

  test.describe('320px wide', () => {
    test.use(emulate.reflow);

    for (const dir of ['ltr', 'rtl'] as const) {
      test(`long labels wrap inside the button, ${dir}`, async ({ page }) => {
        await openStory(page, 'forms-button--long-content', { dir });
        await expectNoHorizontalScroll(page);
        for (const button of await page.getByRole('button').all()) {
          expect(
            await button.evaluate((element) => element.scrollWidth - element.clientWidth),
          ).toBeLessThanOrEqual(0);
        }
      });
    }

    test('breaks a single word too long for the page', async ({ page }) => {
      await openStory(page, 'forms-button--playground', { args: { children: 'W'.repeat(80) } });
      await expectNoHorizontalScroll(page);
      expect((await page.getByRole('button').boundingBox())!.height).toBeGreaterThan(32);
    });
  });

  test.describe('200% zoom', () => {
    test.use(emulate.zoom200);

    test('fits', async ({ page }) => {
      await openStory(page, 'forms-button--examples');
      await expectNoHorizontalScroll(page);
      await openStory(page, 'forms-button--long-content');
      await expectNoHorizontalScroll(page);
    });
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('works with taps and is big enough to hit', async ({ page }) => {
    await openStory(page, 'forms-button--motion');
    await expectTargetSize(page.getByRole('button'));
    await toggles(page).loading.tap();
    await expect(page.locator(targets.plain)).toHaveAttribute('aria-busy', 'true');
  });
});

test.describe('unavailable', () => {
  const save = (page: Page) => page.getByRole('button', { name: 'Save changes' });
  const hint = (page: Page) => page.locator('[data-unavailable-hint]');

  test('keeps its place in the Tab order and says why', async ({ page }) => {
    await openStory(page, 'forms-button--unavailable');
    await tabTo(page, save(page));
    await expectFocusVisible(save(page));
    await expect(save(page)).toHaveAttribute('aria-disabled', 'true');
    await expect(save(page)).toHaveAccessibleDescription('Needs a connection');
    await expect(hint(page)).toHaveText('Needs a connection');
    await page.keyboard.press('Enter');
    await expect(save(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(hint(page)).toHaveCount(0);
    await pressTab(page);
    await expect(page.getByRole('button', { name: 'Invite' })).toBeFocused();
  });

  test('brings the reason in and out smoothly, by pointer too', async ({ page }) => {
    await openStory(page, 'forms-button--unavailable');
    const bubble = { bubble: '[data-unavailable-hint]' };
    await expectSmooth(
      await recordMotion(page, {
        targets: bubble,
        action: async () => {
          await save(page).hover();
          await hint(page).waitFor();
        },
      }),
    );
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: bubble,
        action: async () => {
          await page.mouse.move(0, 0);
          await hint(page).waitFor({ state: 'detached' });
        },
      }),
    );
  });

  test('is an ordinary button again once it can be used', async ({ page }) => {
    await openStory(page, 'forms-button--unavailable');
    await page.getByRole('button', { name: 'Go online' }).click();
    await expect(save(page)).not.toHaveAttribute('aria-disabled');
    await expect(save(page)).toHaveAccessibleDescription('');
  });

  test.describe('touch', () => {
    test.use(emulate.touch);

    test('says why when tapped', async ({ page }) => {
      await openStory(page, 'forms-button--unavailable');
      await save(page).tap({ force: true });
      await expect(hint(page)).toHaveText('Needs a connection');
      await page.touchscreen.tap(5, 5);
      await expect(hint(page)).toHaveCount(0);
    });
  });

  for (const theme of themes) {
    test(`is accessible with its reason shown, in ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-button--unavailable', { theme });
      await tabTo(page, save(page));
      await expect(hint(page)).toBeVisible();
      await settle(page);
      await expectNoAxeViolations(page);
    });
  }
});
