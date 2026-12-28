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
  tabTo,
  test,
  type AnalyzeOptions,
  type StoryOptions,
} from '../../../test/browser';

// Of docs/quality.md, a checkbox group has no popup (focus placement, return,
// Escape), no arrow keys or directional icons, no loading state and no swipe.
const themes = ['light', 'dark'] as const;
const id = (story: string) => `forms-checkboxgroup--${story}`;

const tile = (page: Page, name: string) =>
  page.locator('.checkbox-tile').filter({ has: page.getByRole('checkbox', { name, exact: true }) });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** What recordMotion measures: the group, its parts and what follows it. */
const targets = {
  group: '[role=group]',
  first: '[role=group] .checkbox-tile:nth-of-type(1)',
  last: '[role=group] .checkbox-tile:nth-of-type(3)',
  below: '[data-below]',
};
const message = '[data-field-error]';
// The group's own, not that of a tile.
const description = '[role=group] .pt-0\\.5 > [id$=description]';

/** `targets`, and the message where the step has one: it must be found. */
const withMessage = (step: string) => (step.endsWith('error') ? { ...targets, message } : targets);

// Turned round halfway, a size goes back the way it came, on purpose.
const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward', 'flicker', 'missing'] };

/**
 * Storybook adds the theme's class after the story has rendered, which fades the
 * colours over: wait for that to end.
 */
async function open(page: Page, story: string, options: StoryOptions = {}) {
  await openStory(page, id(story), options);
  await expect(page.locator('html')).toHaveClass(new RegExp(options.theme ?? 'light'));
  await settle(page);
}

/** One channel of a colour of an element on every frame, for `frames` frames. */
async function film(element: Locator, action: () => Promise<unknown>, property: string) {
  await element.evaluate((node, css) => {
    const seen: string[] = [];
    (node as HTMLElement & { seen: string[] }).seen = seen;
    let left = 90;
    const read = () => {
      seen.push(getComputedStyle(node).getPropertyValue(css));
      if (--left > 0) requestAnimationFrame(read);
    };
    read();
  }, property);
  await action();
  await element.evaluate(
    () => new Promise((done) => setTimeout(done, 1600)), // 90 frames at 60Hz
  );
  return element.evaluate((node) => (node as HTMLElement & { seen: string[] }).seen);
}

const colorOf = (element: Locator, property = 'background-color') =>
  element.evaluate((node, css) => getComputedStyle(node).getPropertyValue(css), property);

/** A token as the browser computes it. */
const token = (page: Page, name: string) =>
  page.evaluate((variable) => {
    const probe = document.body.appendChild(document.createElement('div'));
    probe.style.backgroundColor = `var(${variable})`;
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  }, name);

for (const theme of themes) {
  test.describe(`${theme} theme`, () => {
    test('fills a tile for its state, and the hover stays in that family', async ({ page }) => {
      await open(page, 'playground', { theme, args: { layout: 'tiles' } });
      const email = tile(page, 'Email');
      const push = tile(page, 'Push');
      await expect(email).toHaveCSS('background-color', await token(page, '--lurt-row-selected'));
      await expect(push).toHaveCSS('background-color', await token(page, '--lurt-row'));
      await push.hover();
      await expect(push).toHaveCSS('background-color', await token(page, '--lurt-row-hover'));
      await email.hover();
      await expect(email).toHaveCSS(
        'background-color',
        await token(page, '--lurt-row-selected-hover'),
      );
    });

    test('shows focus on the box of an option and of a tile', async ({ page }) => {
      await open(page, 'playground', { theme });
      const box = page.getByRole('checkbox', { name: 'Email' });
      await tabTo(page, box);
      await expectFocusVisible(box);

      await open(page, 'playground', { theme, args: { layout: 'tiles' } });
      const tiled = page.getByRole('checkbox', { name: 'Email' });
      await tabTo(page, tiled);
      await expectFocusVisible(tiled);
    });

    test('has no axe violations, hovered tiles and invalid ones included', async ({ page }) => {
      for (const story of ['all-states', 'tiles', 'examples', 'long-content']) {
        await open(page, story, { theme });
        await expectNoAxeViolations(page);
      }
      await open(page, 'motion', { theme });
      await button(page, 'Show error').click();
      await settle(page);
      await tile(page, 'Email').hover();
      await settle(page);
      await expectNoAxeViolations(page);
    });
  });
}

test('toggles a tile wherever it is clicked, once', async ({ page }) => {
  await open(page, 'motion');
  const box = page.getByRole('checkbox', { name: 'Email' });
  const email = tile(page, 'Email');
  const size = (await email.boundingBox())!;
  const spots = [
    { x: 4, y: size.height / 2 },
    { x: size.width / 2, y: 3 },
    { x: size.width - 24, y: size.height / 2 }, // The meta.
    { x: size.width / 2, y: size.height - 3 },
  ];
  let checked = false;
  for (const position of spots) {
    await email.click({ position });
    checked = !checked;
    await expect(box).toBeChecked({ checked });
  }
  await box.click();
  await expect(box).toBeChecked({ checked: !checked });
});

test('toggles a tile by tap', async ({ browser }) => {
  const context = await browser.newContext(emulate.touch);
  const page = await context.newPage();
  await open(page, 'motion');
  await tile(page, 'Push').tap({ position: { x: 250, y: 30 } });
  await expect(page.getByRole('checkbox', { name: 'Push' })).toBeChecked();
  await context.close();
});

// The rows are 20px high as designed, 12px apart; the box reaches 6px around.
test('takes a click a little outside a box', async ({ page }) => {
  await open(page, 'playground', { args: { layout: 'nested' } });
  const box = page.getByRole('checkbox', { name: 'Push' });
  const { x, y, width, height } = (await box.boundingBox())!;
  expect(width).toBe(20);
  await page.mouse.click(x + width / 2, y + height + 4);
  await expect(box).toBeChecked();
  await page.mouse.click(x - 4, y - 4);
  await expect(box).not.toBeChecked();
});

test('lays out the tiles 2px apart with small corners between them', async ({ page }) => {
  await open(page, 'motion');
  const tiles = page.locator('.checkbox-tile');
  await expect(tiles.nth(0)).toHaveCSS('border-radius', '20px 20px 6px 6px');
  await expect(tiles.nth(1)).toHaveCSS('border-radius', '6px');
  await expect(tiles.nth(2)).toHaveCSS('border-radius', '6px 6px 20px 20px');
  const first = (await tiles.nth(0).boundingBox())!;
  const second = (await tiles.nth(1).boundingBox())!;
  expect(second.y - first.y - first.height).toBeCloseTo(2, 1);
  // 58px in Figma, whose label is a line 2px lower than the `label/md` style.
  expect(first.height).toBeCloseTo(60, 0);
  await expectTargetSize(page.locator('.checkbox-tile'));
});

test('cross-fades the fill of a tile as it is picked and put back', async ({ page }) => {
  await open(page, 'motion');
  const email = tile(page, 'Email');
  for (const action of ['Pick all', 'Pick none']) {
    const before = await colorOf(email);
    const colors = await film(email, () => button(page, action).click(), 'background-color');
    const after = await colorOf(email);
    expect(after).not.toBe(before);
    expect(new Set(colors).size, `${action}: in-between colours`).toBeGreaterThan(3);
  }
});

test.describe('motion', () => {
  const steps = [
    'Show error',
    'Longer error',
    'Clear error',
    'Toggle long description',
    'Toggle long description',
    'Toggle description',
    'Toggle description',
    'Change meta',
    'Toggle meta',
    'Toggle meta',
    'Pick all',
    'Toggle disabled',
    'Toggle disabled',
  ];

  test('eases every change of the group, and what follows it', async ({ page }) => {
    await open(page, 'motion');
    for (const step of steps) {
      await test.step(step, async () => {
        const recording = await recordMotion(page, {
          targets: withMessage(step),
          action: () => button(page, step).click(),
        });
        await expectSmooth(recording);
      });
    }
  });

  test('eases the height of a tile whose text wraps anew', async ({ page }) => {
    await page.setViewportSize(emulate.reflow.viewport);
    await open(page, 'motion');
    const height = async () => (await tile(page, 'Email').boundingBox())!.height;
    const heights = [await height()];
    for (const step of ['Change meta', 'Change meta', 'Toggle meta', 'Toggle meta']) {
      await test.step(step, async () => {
        const recording = await recordMotion(page, {
          targets,
          action: () => button(page, step).click(),
        });
        await expectSmooth(recording);
        heights.push(await height());
      });
    }
    // Or the text never wrapped, and nothing was checked.
    expect(new Set(heights).size).toBeGreaterThan(1);
  });

  test('turns round halfway without a jump', async ({ page }) => {
    await open(page, 'motion');
    for (const [there, back] of [
      ['Show error', 'Clear error'],
      ['Toggle description', 'Toggle description'],
      ['Toggle meta', 'Toggle meta'],
    ] as const) {
      await test.step(there, async () => {
        const recording = await recordMotion(page, {
          targets: withMessage(back),
          action: async () => {
            await button(page, there).click();
            await page.waitForTimeout(150);
            await button(page, back).click();
          },
        });
        await expectSmooth(recording, reversed);
      });
    }
  });

  test('only fades with reduced motion', async ({ page }) => {
    await open(page, 'motion', { reducedMotion: true });
    for (const [step, target] of [
      ['Show error', message],
      ['Clear error', message],
      ['Toggle description', description],
      ['Toggle description', description],
      ['Toggle meta', '.checkbox-tile span.text-end'],
      ['Pick all', '.checkbox-tile [role=checkbox]'],
    ] as const) {
      await test.step(step, async () => {
        const recording = await recordMotion(page, {
          targets: { target },
          action: () => button(page, step).click(),
        });
        await expectSmooth(recording, { reducedMotion: true });
      });
    }
  });
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('outlines the tiles and marks the picked ones', async ({ page }) => {
    await open(page, 'motion', { forcedColors: true });
    const email = tile(page, 'Email');
    await expect(email).toHaveCSS('outline-style', 'solid');
    await expect(email).toHaveCSS('outline-width', '1px');
    await button(page, 'Pick all').click();
    await expect(email).toHaveCSS('outline-width', '2px');
    await button(page, 'Toggle disabled').click();
    await expect(email).toHaveCSS('outline-width', '1px');
    await button(page, 'Toggle disabled').click();
    await button(page, 'Show error').click();
    await expect(page.locator('[data-field-error] svg')).toBeVisible();
  });

  test('shows focus', async ({ page }) => {
    await open(page, 'playground', { forcedColors: true, args: { layout: 'tiles' } });
    const box = page.getByRole('checkbox', { name: 'Email' });
    await tabTo(page, box);
    await expectFocusVisible(box);
  });
});

test('mirrors in a right-to-left page', async ({ page }) => {
  await open(page, 'playground', { dir: 'rtl', args: { layout: 'nested' } });
  const right = async (name: string) => {
    const box = (await page.getByRole('checkbox', { name }).boundingBox())!;
    return box.x + box.width;
  };
  expect((await right('All channels')) - (await right('Email'))).toBeCloseTo(30, 0);

  await open(page, 'motion', { dir: 'rtl' });
  const meta = (await tile(page, 'Email').getByText('Free').boundingBox())!;
  const box = (await page.getByRole('checkbox', { name: 'Email' }).boundingBox())!;
  expect(meta.x).toBeLessThan(box.x);
});

for (const [name, size] of [
  ['200% zoom', emulate.zoom200],
  ['320px', emulate.reflow],
] as const) {
  test(`fits at ${name}`, async ({ page }) => {
    await page.setViewportSize(size.viewport);
    for (const story of ['playground', 'examples', 'long-content', 'motion']) {
      await open(page, story);
      await expectNoHorizontalScroll(page);
    }
  });
}

test('sends, resets and reports in a form', async ({ page }) => {
  await open(page, 'in-form');
  await button(page, 'Send').click();
  const terms = page.getByRole('checkbox', { name: 'I accept the terms' });
  // The browser holds the form back for the required box.
  await expect(terms).toHaveAttribute('data-invalid', '');
  await terms.click();
  await button(page, 'Send').click();
  await expect(page.getByText('Pick at least one day.')).toBeVisible();
  await page.getByRole('checkbox', { name: 'Friday' }).click();
  await expect(page.getByText('Pick at least one day.')).toBeHidden();
  await button(page, 'Send').click();
  await expect(page.locator('output')).toHaveText('days=fri&terms=yes');
  await button(page, 'Reset').click();
  await expect(page.getByRole('checkbox', { name: 'Friday' })).not.toBeChecked();
  await expect(terms).not.toBeChecked();
});
