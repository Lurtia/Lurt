import type { Page } from '@playwright/test';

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

const field = '[data-testid=field]';
const control = `${field} [data-field-control]`;
const targets = {
  control,
  input: `${field} [data-input-group-input]`,
  leading: `${control} > [data-field-addon]:first-child`,
  trailing: `${control} > [data-field-addon]:last-child`,
  helper: `${field} p.text-text-muted > span`,
  error: `${field} p.text-danger`,
  below: '[data-testid=below]',
};

const themes = ['light', 'dark'] as const;
const toggle = (page: Page, name: string) =>
  page.getByRole('button', { name: `Toggle ${name}`, exact: true });

async function smoothToggle(page: Page, name: string, options: AnalyzeOptions = {}) {
  const recording = await recordMotion(page, { targets, action: () => toggle(page, name).click() });
  await expectSmooth(recording, { ...options, ignore: ['missing', ...(options.ignore ?? [])] });
}

// A change of mind halfway goes back the way it came, on purpose. Jumps, a
// wrong last frame and anything appearing or vanishing at once still fail.
const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward', 'flicker', 'missing'] };

/** Flips `name` twice or more, faster than one transition takes. */
async function hammer(page: Page, name: string, times: number) {
  for (let i = 0; i < times; i++) {
    await toggle(page, name).click();
    await page.waitForTimeout(60);
  }
}

// What changes the width of an addon, or takes it away.
const changes: [name: string, first?: string][] = [
  ['leading'],
  ['trailing'],
  ['kind'],
  ['text'],
  ['label'],
  ['value', 'kind'],
  ['error'],
  ['disabled'],
];

test.describe('motion', () => {
  for (const [name, first] of changes) {
    test(`${name} changes smoothly there and back`, async ({ page }) => {
      await openStory(page, 'forms-inputgroup--motion');
      if (first) {
        await toggle(page, first).click();
        await settle(page);
      }
      await smoothToggle(page, name);
      await smoothToggle(page, name);
    });

    test(`${name} is calm when it is toggled fast`, async ({ page }) => {
      await openStory(page, 'forms-inputgroup--motion');
      if (first) {
        await toggle(page, first).click();
        await settle(page);
      }
      const recording = await recordMotion(page, { targets, action: () => hammer(page, name, 5) });
      await expectSmooth(recording, reversed);
    });
  }

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);
    for (const [name, first] of changes) {
      test(`${name} changes without moving`, async ({ page }) => {
        await openStory(page, 'forms-inputgroup--motion');
        if (first) {
          await toggle(page, first).click();
          await settle(page);
        }
        await smoothToggle(page, name, { reducedMotion: true });
        await smoothToggle(page, name, { reducedMotion: true });
      });
    }
  });

  test('the addon menu opens and closes smoothly', async ({ page }) => {
    await openStory(page, 'forms-inputgroup--examples');
    const select = page.getByRole('combobox', { name: 'Currency' });
    const popup = { popup: '[data-select-menu]' };
    await expectSmooth(
      await recordMotion(page, {
        targets: popup,
        action: async () => {
          await select.click();
          await page.getByRole('listbox').waitFor();
        },
      }),
    );
    await expectSmooth(
      await recordMotion(page, {
        targets: popup,
        action: async () => {
          await page.keyboard.press('Escape');
          await page.getByRole('listbox').waitFor({ state: 'hidden' });
        },
      }),
    );
  });

  test('a choice in the addon select eases to its width', async ({ page }) => {
    await openStory(page, 'forms-inputgroup--examples');
    const select = page.getByRole('combobox', { name: 'Period' });
    for (const choice of ['months', 'days']) {
      await select.click();
      await settle(page);
      const recording = await recordMotion(page, {
        targets: { trigger: '[aria-label=Period]' },
        action: () => page.getByRole('option', { name: choice }).click(),
      });
      await expectSmooth(recording);
    }
  });
});

test('a press on the padding or a text goes to the input', async ({ page }) => {
  await openStory(page, 'forms-inputgroup--playground');
  const input = page.getByRole('textbox');
  await page.getByText('https://').click();
  await expect(input).toBeFocused();
  await input.blur();
  const box = (await page.locator('[data-field-control]').boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + 1.5);
  await expect(input).toBeFocused();
});

test('an addon button keeps the caret in the field usable in Safari', async ({ page }) => {
  await openStory(page, 'forms-inputgroup--playground');
  const input = page.getByRole('textbox');
  await input.click();
  await page.getByRole('button', { name: 'Copy address' }).click();
  // Chromium and Firefox focus the button; Safari gives the input its focus back.
  await expect
    .poll(() =>
      page.evaluate(() =>
        document.activeElement === document.body ? 'body' : document.activeElement?.tagName,
      ),
    )
    .not.toBe('body');
});

test('a focused button that leaves passes focus to the input', async ({ page }) => {
  await openStory(page, 'forms-inputgroup--examples');
  const clear = page.getByRole('button', { name: 'Clear' });
  await tabTo(page, clear);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('searchbox')).toBeFocused();
});

for (const theme of themes) {
  test(`shows focus on the field, its buttons and its select, ${theme}`, async ({ page }) => {
    await openStory(page, 'forms-inputgroup--examples', { theme });
    const website = page.getByRole('textbox', { name: 'Website' });
    await tabTo(page, website);
    await expectFocusVisible(website, website.locator('xpath=..'));
    await pressTab(page);
    const copy = page.getByRole('button', { name: 'Copy address' });
    await expect(copy).toBeFocused();
    await expectFocusVisible(copy);
    const currency = page.getByRole('combobox', { name: 'Currency' });
    await tabTo(page, currency);
    await expectFocusVisible(currency);
  });

  test(`is accessible with the addon menu open, ${theme}`, async ({ page }) => {
    await openStory(page, 'forms-inputgroup--examples', { theme });
    await page.getByRole('combobox', { name: 'Currency' }).click();
    await page.getByRole('listbox').waitFor();
    await settle(page);
    await expectNoAxeViolations(page);
  });
}

test('stories are accessible', async ({ page }) => {
  await checkStoriesA11y(page, 'Forms/InputGroup');
});

test('the addon menu stays on screen and returns focus', async ({ page }) => {
  await openStory(page, 'forms-inputgroup--examples');
  const currency = page.getByRole('combobox', { name: 'Currency' });
  await tabTo(page, currency);
  await page.keyboard.press('Enter');
  const menu = page.locator('[data-select-menu]');
  await menu.waitFor();
  await settle(page);
  const box = (await menu.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(box.width).toBeGreaterThanOrEqual(160);
  await page.keyboard.press('Escape');
  await expect(currency).toBeFocused();
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('keeps edges and focus visible', async ({ page }) => {
    await openStory(page, 'forms-inputgroup--examples');
    const currency = page.getByRole('combobox', { name: 'Currency' });
    await expect(currency).toHaveCSS('outline-style', 'solid');
    // In reading order: Firefox does not wrap back to an earlier one.
    const copy = page.getByRole('button', { name: 'Copy address' });
    await tabTo(page, copy);
    await expectFocusVisible(copy);
    await tabTo(page, currency);
    await expectFocusVisible(currency);
    const email = page.getByRole('textbox', { name: 'Email' });
    await tabTo(page, email);
    await expectFocusVisible(email, email.locator('xpath=..'));
  });
});

test.describe('right to left', () => {
  test('mirrors the addons and keeps a prefix in order', async ({ page }) => {
    await openStory(page, 'forms-inputgroup--playground', { dir: 'rtl' });
    const prefix = (await page.getByText('https://').boundingBox())!;
    const input = (await page.getByRole('textbox').boundingBox())!;
    const button = (await page.getByRole('button').boundingBox())!;
    expect(prefix.x).toBeGreaterThan(input.x);
    expect(button.x).toBeLessThan(input.x);
    await expectNoHorizontalScroll(page);
  });

  test('changes addons smoothly', async ({ page }) => {
    await openStory(page, 'forms-inputgroup--motion', { dir: 'rtl' });
    for (const name of ['leading', 'trailing']) {
      await smoothToggle(page, name);
      await smoothToggle(page, name);
    }
  });
});

for (const [name, settings] of [
  ['200% zoom', emulate.zoom200],
  ['320px', emulate.reflow],
] as const) {
  test.describe(name, () => {
    test.use(settings);
    test('fits', async ({ page }) => {
      for (const story of ['examples', 'content']) {
        await openStory(page, `forms-inputgroup--${story}`);
        await settle(page);
        await expectNoHorizontalScroll(page);
        const overflow = await page.locator('[data-field-control]').evaluateAll(
          (all) =>
            all.filter((node) => {
              const end = node.getBoundingClientRect().right;
              return [...node.children].some(
                (child) => child.getBoundingClientRect().right > end + 0.5,
              );
            }).length,
        );
        expect(overflow).toBe(0);
      }
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);
  test.skip(({ browserName }) => browserName === 'firefox', 'Firefox has no touch emulation');

  test('works with taps and has large enough targets', async ({ page }) => {
    await openStory(page, 'forms-inputgroup--examples');
    await expectTargetSize(page.locator('[data-field-addon] button'));
    await page.getByText('https://').first().tap();
    await expect(page.getByRole('textbox', { name: 'Website' })).toBeFocused();
    await page.getByRole('combobox', { name: 'Currency' }).tap();
    await page.getByRole('option', { name: 'EUR' }).tap();
    await expect(page.getByRole('combobox', { name: 'Currency' })).toHaveText('EUR');
  });
});
