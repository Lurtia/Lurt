import type { Locator, Page } from '@playwright/test';

import {
  checkStoriesA11y,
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

const motion = 'forms-passwordinput--motion';
const field = '[data-testid=field]';
const targets = {
  control: `${field} [data-field-control]`,
  input: `${field} input`,
  helper: `${field} [data-field] p.text-text-muted > span`,
  error: `${field} [data-field] p.text-danger`,
  lock: `${field} [data-field-control] > span:has(.lucide-lock)`,
  button: `${field} button`,
  meter: `${field} [data-level]`,
  list: `${field} ul`,
  first: `${field} li:first-of-type`,
  last: `${field} li:last-of-type`,
  below: '[data-testid=below]',
};

const toggle = (page: Page, name: string) =>
  page.getByRole('button', { name: `Toggle ${name}`, exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const eye = (page: Page) => page.locator(field).getByRole('button', { name: 'Show password' });
const password = (page: Page) => page.locator(targets.input);

const themes = ['light', 'dark'] as const;

/** A computed style on every frame while the action runs. */
async function framesOf(element: Locator, property: string, action: () => Promise<unknown>) {
  const handle = await element.evaluateHandle((node, name) => {
    const frames: string[] = [];
    const tick = () => {
      frames.push(getComputedStyle(node).getPropertyValue(name));
      if (frames.length < 60) requestAnimationFrame(tick);
    };
    tick();
    return frames;
  }, property);
  await action();
  await element.page().waitForFunction((frames) => frames.length >= 60, handle);
  return handle.jsonValue();
}

/** Makes the transitions long enough to sample, on a machine of any speed. */
const slow = (page: Page, time = '400ms') =>
  page.evaluate((value) => {
    for (const name of ['instant', 'quick', 'fast', 'base']) {
      document.documentElement.style.setProperty(`--lurt-duration-${name}`, value);
    }
  }, time);

/**
 * How much ink is painted over the start of the text, on each frame it can be
 * caught. Read from the screen: a computed colour does not show whether an
 * engine draws its password dots in it.
 */
async function inkOf(page: Page, action: () => Promise<unknown>) {
  const box = (await password(page).boundingBox())!;
  const clip = { x: box.x, y: box.y + 8, width: 90, height: box.height - 16 };
  const ink = async () => {
    const png = await page.screenshot({ clip, caret: 'initial' });
    return page.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      [canvas.width, canvas.height] = [image.width, image.height];
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      const red = pixels.filter((_, index) => index % 4 === 0);
      // The corner is the field's own colour.
      return Math.max(...red.map((value) => Math.abs(value - red[0]!)));
    }, png.toString('base64'));
  };
  const shades = [await ink()];
  await action();
  const end = Date.now() + 2800;
  while (Date.now() < end) shades.push(await ink());
  return shades;
}

async function smoothToggle(page: Page, name: string, options: AnalyzeOptions = {}) {
  const recording = await recordMotion(page, { targets, action: () => toggle(page, name).click() });
  await expectSmooth(recording, { ...options, ignore: ['missing', ...(options.ignore ?? [])] });
}

// A change of mind halfway goes back the way it came, on purpose. Jumps, a
// wrong last frame and anything appearing or vanishing at once still fail.
const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward', 'flicker', 'missing'] };

const switches = [
  'error',
  'disabled',
  'lock',
  'met',
  'long rule',
  'extra rule',
  'long advice',
  'no advice',
];

test.describe('motion', () => {
  for (const name of switches) {
    test(`${name} comes and goes smoothly`, async ({ page }) => {
      await openStory(page, motion);
      await smoothToggle(page, name);
      await smoothToggle(page, name);
    });
  }

  test('the meter goes through its levels and back smoothly', async ({ page }) => {
    await openStory(page, motion);
    for (const name of ['Next level', 'Next level', 'Next level', 'Next level', 'Previous level']) {
      const recording = await recordMotion(page, {
        targets,
        action: () => button(page, name).click(),
      });
      await expectSmooth(recording, { ignore: ['missing'] });
    }
  });

  test('bars and words change colour gradually', async ({ page }) => {
    await openStory(page, motion);
    await slow(page);
    const bar = page.locator(`${field} [role=meter] > span[class]`).first();
    for (const name of ['Next level', 'Next level', 'Previous level', 'Previous level']) {
      const colors = await framesOf(bar, 'background-color', () => button(page, name).click());
      expect(new Set(colors).size, name).toBeGreaterThan(4);
      await settle(page);
    }
  });

  test('the old words fade out under the new ones', async ({ page }) => {
    await openStory(page, motion);
    await slow(page);
    const meter = page.locator(targets.meter);
    await button(page, 'Next level').click();
    await expect(meter.getByText('Use 8 characters or more.')).toBeVisible();
    await expect(meter.getByText('Weak: easy to guess.')).toBeVisible();
    await expect(meter.getByText('Use 8 characters or more.')).toHaveCount(0);
  });

  test('the eye and the crossed eye cross-fade', async ({ page }) => {
    await openStory(page, motion);
    const layers = {
      first: `${field} [data-icon-layer]:has(.lucide-eye)`,
      second: `${field} [data-icon-layer]:has(.lucide-eye-off)`,
      control: targets.control,
      input: targets.input,
      button: targets.button,
    };
    for (let index = 0; index < 3; index++) {
      const recording = await recordMotion(page, {
        targets: layers,
        action: () => eye(page).click(),
      });
      // The icon that left has no content, so its selector no longer finds it.
      await expectSmooth(recording, { ignore: ['missing', 'abrupt-exit'] });
    }
  });

  test('takes rapid toggling and reverses halfway', async ({ page }) => {
    test.slow();
    await openStory(page, motion);
    for (const name of [...switches, 'revealed']) {
      for (const [times, pause] of [
        [2, 120],
        [6, 40],
      ]) {
        const recording = await recordMotion(page, {
          targets,
          action: async () => {
            for (let index = 0; index < times!; index++) {
              await toggle(page, name).click();
              await page.waitForTimeout(pause!);
            }
          },
        });
        await test.step(`${name} x${times}`, () => expectSmooth(recording, reversed));
      }
    }
  });

  test('levels in quick succession settle without a jump', async ({ page }) => {
    await openStory(page, motion);
    const recording = await recordMotion(page, {
      targets,
      action: async () => {
        for (let index = 0; index < 4; index++) {
          await button(page, 'Next level').click();
          await page.waitForTimeout(40);
        }
        await button(page, 'Previous level').click();
      },
    });
    await expectSmooth(recording, reversed);
  });

  test.describe('the text of the password', () => {
    // Long enough for a screenshot, which takes a while, to catch it several times.
    for (const state of ['dots', 'letters']) {
      test(`fades in as ${state === 'dots' ? 'letters turn into dots' : 'dots turn into letters'}`, async ({
        page,
      }) => {
        await openStory(page, motion);
        if (state === 'dots') await eye(page).click();
        await settle(page);
        await slow(page, '2000ms');
        const shades = await inkOf(page, () => eye(page).click());
        const full = shades.at(-1)!;
        expect(full).toBeGreaterThan(60);
        const faint = shades.filter((shade) => shade < full * 0.8);
        const between = shades.filter((shade) => shade > full * 0.15 && shade < full * 0.85);
        expect(faint.length, `ink ${shades.join(' ')}`).toBeGreaterThan(0);
        expect(between.length, `ink ${shades.join(' ')}`).toBeGreaterThan(1);
      });
    }
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('nothing moves or resizes by degrees', async ({ page }) => {
      await openStory(page, motion);
      for (const name of [...switches, 'revealed']) {
        await smoothToggle(page, name, { reducedMotion: true });
        await smoothToggle(page, name, { reducedMotion: true });
      }
      for (const name of ['Next level', 'Previous level']) {
        const recording = await recordMotion(page, {
          targets,
          action: () => button(page, name).click(),
        });
        await expectSmooth(recording, { reducedMotion: true, ignore: ['missing'] });
      }
    });
  });
});

test.describe('keyboard and focus', () => {
  for (const theme of themes) {
    test(`shows focus on the input and the button, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-passwordinput--playground', { theme });
      const input = page.locator('input');
      await tabTo(page, input);
      await settle(page);
      await expectFocusVisible(input, input.locator('..'));
      await pressTab(page);
      const show = page.getByRole('button', { name: 'Show password' });
      await expect(show).toBeFocused();
      await settle(page);
      await expectFocusVisible(show);
      await page.keyboard.press('Enter');
      await expect(input).toHaveAttribute('type', 'text');
      await page.keyboard.press(' ');
      await expect(input).toHaveAttribute('type', 'password');
      await expect(show).toBeFocused();
    });

    test(`shows focus on the button of an invalid field, ${theme}`, async ({ page }) => {
      await openStory(page, motion, { theme });
      await toggle(page, 'error').click();
      await password(page).focus();
      await pressTab(page);
      await expect(eye(page)).toBeFocused();
      await settle(page);
      await expectFocusVisible(eye(page));
    });
  }

  test('a click on the button keeps the caret where it was', async ({ page }) => {
    await openStory(page, 'forms-passwordinput--playground');
    const input = page.locator('input');
    await input.click();
    await page.keyboard.type('abc');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(input).toBeFocused();
    await page.keyboard.type('X');
    await expect(input).toHaveValue('aXbc');
    await page.getByRole('button', { name: 'Show password' }).click();
    await page.keyboard.type('Y');
    await expect(input).toHaveValue('aXYbc');
  });

  test('submitting hides the password and keeps the value', async ({ page }) => {
    await openStory(page, 'forms-passwordinput--in-form');
    const input = page.locator('input');
    await input.fill('long enough');
    await page.getByRole('button', { name: 'Show password' }).click();
    await input.press('Enter');
    await expect(input).toHaveAttribute('type', 'password');
    await expect(page.locator('output')).toHaveText('Sent 11');
  });

  test('a description of your own is read with the helper text', async ({ page }) => {
    await openStory(page, 'forms-passwordinput--examples');
    const input = page.getByLabel('Password', { exact: true }).first();
    await expect(input).toHaveAccessibleDescription(
      /Use 8 characters or more\..*Missing: At least 8 characters/,
    );
  });
});

test('announces the strength once the typing pauses', async ({ page }) => {
  await openStory(page, 'forms-passwordinput--examples');
  const input = page.getByLabel('Password', { exact: true }).first();
  await input.pressSequentially('Abc1', { delay: 30 });
  await expect(page.getByRole('status').filter({ hasText: 'Fair' })).toHaveCount(1);
  await expect(page.getByRole('status').filter({ hasText: 'Met: A number' })).toHaveCount(1);
  await expect(page.getByRole('status').filter({ hasText: 'Weak' })).toHaveCount(0);
});

test.describe('accessibility', () => {
  test('stories pass axe in both themes', async ({ page }) => {
    test.slow();
    await checkStoriesA11y(page, 'Forms/PasswordInput');
  });

  for (const theme of themes) {
    test(`every level and state passes axe, ${theme}`, async ({ page }) => {
      await openStory(page, motion, { theme });
      for (let level = 0; level < 5; level++) {
        await settle(page);
        await expectNoAxeViolations(page);
        await button(page, 'Next level').click();
      }
      await toggle(page, 'revealed').click();
      await toggle(page, 'error').click();
      await settle(page);
      await expectNoAxeViolations(page);
    });
  }
});

test('targets are at least 24px', async ({ page }) => {
  await openStory(page, 'forms-passwordinput--all-states');
  await expectTargetSize(page.getByRole('button', { name: 'Show password' }));
});

test('the sizes are those of the design', async ({ page }) => {
  await openStory(page, 'forms-passwordinput--all-states');
  for (const [index, [control, eyeSize]] of [
    [32, 24],
    [40, 32],
    [48, 40],
  ].entries()) {
    const box = page.locator('[data-state-cell=default] [data-field-control]').nth(index);
    const outer = (await box.boundingBox())!;
    const inner = (await box.getByRole('button').boundingBox())!;
    expect(outer.height).toBe(control);
    expect(inner.height).toBe(eyeSize);
    expect(inner.width).toBe(eyeSize);
    expect(outer.x + outer.width - (inner.x + inner.width)).toBe(4);
  }
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('shows focus, the filled bars and the icons', async ({ page }) => {
    await openStory(page, motion);
    await password(page).focus();
    await pressTab(page);
    await expect(eye(page)).toBeFocused();
    await settle(page);
    await expectFocusVisible(eye(page));

    await button(page, 'Next level').click();
    await button(page, 'Next level').click();
    await settle(page);
    const bars = page.locator(`${field} [role=meter] > span[class]`);
    const fills = await bars.evaluateAll((nodes) =>
      nodes.map((node) => getComputedStyle(node).backgroundColor),
    );
    expect(fills[0]).toBe(fills[1]);
    expect(fills[2]).toBe(fills[3]);
    expect(fills[0]).not.toBe(fills[2]);
    for (const bar of await bars.all()) {
      await expect(bar).toHaveCSS('outline-style', 'solid');
    }
  });
});

test.describe('right to left', () => {
  test('mirrors the field, the bars and the rules', async ({ page }) => {
    await openStory(page, motion, { dir: 'rtl' });
    await button(page, 'Next level').click();
    await settle(page);
    const control = (await page.locator(targets.control).boundingBox())!;
    const show = (await eye(page).boundingBox())!;
    expect(show.x - control.x).toBe(4);
    const bars = page.locator(`${field} [role=meter] > span[class]`);
    const first = (await bars.first().boundingBox())!;
    const last = (await bars.last().boundingBox())!;
    expect(first.x).toBeGreaterThan(last.x);
    const rule = page.locator(targets.first);
    const icon = (await rule.locator('svg').boundingBox())!;
    const item = (await rule.boundingBox())!;
    expect(icon.x + icon.width).toBeCloseTo(item.x + item.width, 0);
  });
});

for (const [name, device] of [
  ['200% zoom', emulate.zoom200],
  ['320px', emulate.reflow],
] as const) {
  test.describe(name, () => {
    test.use(device);
    test('nothing scrolls sideways, however long the content', async ({ page }) => {
      for (const story of ['playground', 'long-content', 'motion', 'in-form']) {
        await openStory(page, `forms-passwordinput--${story}`);
        await expectNoHorizontalScroll(page);
      }
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap shows and hides the password', async ({ page }) => {
    await openStory(page, 'forms-passwordinput--playground');
    const input = page.locator('input');
    const show = page.getByRole('button', { name: 'Show password' });
    await show.tap();
    await expect(input).toHaveAttribute('type', 'text');
    await show.tap();
    await expect(input).toHaveAttribute('type', 'password');
  });
});
