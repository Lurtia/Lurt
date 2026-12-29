// Text and Heading are not interactive: keyboard, focus, target size, popups,
// touch and form values do not apply to them. Only a change of their props moves
// anything.
import type { Locator, Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectNoHorizontalScroll,
  expectSmooth,
  openStory,
  recordMotion,
  settle,
  test,
} from '../../../test/browser';

const text = (story: string) => `typography-text--${story}`;
const heading = (story: string) => `typography-heading--${story}`;

const box = async (locator: Locator) => (await locator.boundingBox())!;

const style = (locator: Locator, property: string) =>
  locator.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

/** What is transitioning on the element right now. */
const transitioning = (locator: Locator) =>
  locator.evaluate((element) =>
    element
      .getAnimations()
      .map((animation) => (animation as CSSTransition).transitionProperty)
      .sort(),
  );

/** A CSS colour as the page computes it, to compare with what is painted. */
const token = (page: Page, name: string) =>
  page.evaluate((variable) => {
    const probe = document.body.appendChild(document.createElement('div'));
    probe.style.color = `var(${variable})`;
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, name);

// Design page 81: line height and width of "Calm interfaces" at every level.
const levels = [
  [72, 471],
  [64, 413],
  [56, 354],
  [48, 295],
  [44, 265],
  [40, 236],
  [38, 221],
  [32, 184],
  [28, 153],
  [26, 138],
  [24, 123],
  [20, 107],
] as const;

test('draws the heading levels as designed', async ({ page }) => {
  await openStory(page, heading('levels'));
  const headings = page.getByRole('heading');
  await expect(headings).toHaveCount(levels.length);
  for (const [index, [height, width]] of levels.entries()) {
    const size = await box(headings.nth(index));
    expect(size.height).toBe(height);
    // Font rendering moves a word by a few pixels between engines.
    const painted = await headings.nth(index).evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect().width;
    });
    expect(Math.abs(painted - width), `level ${index}: ${painted}`).toBeLessThan(width * 0.02);
  }
});

test('draws the text sizes and weights as designed', async ({ page }) => {
  await openStory(page, text('sizes'));
  const sample = page.getByText('Few borders, depth from shadows.');
  await expect(sample).toHaveCount(18);
  const heights = [30, 24, 20, 18, 16, 14];
  const sizes = [20, 16, 14, 13, 12, 11];
  for (let index = 0; index < 18; index++) {
    const row = Math.floor(index / 3);
    const cell = sample.nth(index);
    expect(await style(cell, 'font-size')).toBe(`${sizes[row]}px`);
    expect(await style(cell, 'line-height')).toBe(`${heights[row]}px`);
    expect(await style(cell, 'font-weight')).toBe(String([400, 500, 600][index % 3]));
  }
});

const tones = {
  default: '--lurt-text',
  muted: '--lurt-text-muted',
  subtle: '--lurt-text-subtle',
  accent: '--lurt-accent-text',
  success: '--lurt-success',
  warning: '--lurt-warning',
  danger: '--lurt-danger',
  disabled: '--lurt-disabled-text',
};

for (const theme of ['light', 'dark'] as const) {
  test(`paints every tone in ${theme}`, async ({ page }) => {
    await openStory(page, text('tones'), { theme });
    // Storybook puts the theme on after the story, and the colours ease into it.
    await settle(page);
    const samples = page.getByText('Saved two minutes ago');
    for (const [index, variable] of Object.values(tones).entries()) {
      expect(await style(samples.nth(index), 'color')).toBe(await token(page, variable));
    }
  });

  test(`is accessible in ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'The rules give the same answer in every engine');
    test.setTimeout(120_000);
    await checkStoriesA11y(page, 'Typography/Text', { themes: [theme] });
    await checkStoriesA11y(page, 'Typography/Heading', { themes: [theme] });
  });
}

test('draws the examples as designed', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStory(page, text('examples'));
  const card = (name: string) =>
    page.getByRole('heading', { name, exact: true }).locator('xpath=..');
  const article = await box(card('Designing with fewer borders'));
  expect(article.width).toBe(520);
  expect(Math.abs(article.height - 452)).toBeLessThanOrEqual(2);
  const billing = await box(card('Billing'));
  expect(billing.width).toBe(360);
  expect(Math.abs(billing.height - 300)).toBeLessThanOrEqual(2);
  const truncated = await box(card('Truncated lines'));
  expect(truncated.width).toBe(360);
  expect(Math.abs(truncated.height - 244)).toBeLessThanOrEqual(2);

  // The long lines are cut off with an ellipsis, on one line each.
  const line = page.getByText('Quarterly report, final version with all the comments');
  expect(await style(line, 'text-overflow')).toBe('ellipsis');
  expect((await box(line)).height).toBe(20);
  expect(await line.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
});

test.describe('motion', () => {
  const change = async (page: Page, story: string, name: string, target: string) => {
    const button = page.getByRole('button', { name });
    for (const way of ['there', 'back']) {
      await test.step(way, async () => {
        await expectSmooth(
          await recordMotion(page, {
            targets: { [story]: target },
            action: () => button.click(),
          }),
        );
      });
    }
  };

  test('eases a change of size, weight and tone', async ({ page }) => {
    await openStory(page, text('motion'));
    const element = page.getByTestId('text');
    expect(await transitioning(element)).toEqual([]);
    await change(page, 'text', 'Change style', '[data-testid=text]');

    await page.getByRole('button', { name: 'Change style' }).click();
    await expect
      .poll(() => transitioning(element))
      .toEqual(['color', 'font-size', 'font-weight', 'line-height']);
  });

  test('eases a change of level', async ({ page }) => {
    await openStory(page, heading('motion'));
    await change(page, 'heading', 'Change level', '[data-testid=heading]');
  });

  test('turns round from where it is when pressed again', async ({ page }) => {
    await openStory(page, heading('motion'));
    const button = page.getByRole('button', { name: 'Change level' });
    await expectSmooth(
      await recordMotion(page, {
        targets: { heading: '[data-testid=heading]' },
        action: async () => {
          await button.click();
          await page.waitForTimeout(300);
          await button.click();
        },
      }),
      // It goes back the way it came.
      { allowReturn: true },
    );
    expect((await box(page.getByTestId('heading'))).height).toBe(26);
  });

  test('gives way to a motion utility of the caller', async ({ page }) => {
    await openStory(page, heading('motion'));
    const element = page.getByTestId('heading');
    await element.evaluate((node) => node.classList.add('motion-fade'));
    expect(await style(element, 'transition-property')).toBe('opacity');
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('changes size at once and still eases the colour', async ({ page }) => {
    await openStory(page, text('motion'));
    const element = page.getByTestId('text');
    await expectSmooth(
      await recordMotion(page, {
        targets: { text: '[data-testid=text]' },
        action: () => page.getByRole('button', { name: 'Change style' }).click(),
      }),
      // It takes its new size in one step, as it should.
      { reducedMotion: true, ignore: ['jump', 'moved'] },
    );
    await page.getByRole('button', { name: 'Change style' }).click();
    await expect.poll(() => transitioning(element)).toEqual(['color']);
    expect(await style(element, 'font-size')).toBe('13px');
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('tells disabled text apart', async ({ page }) => {
    await openStory(page, text('tones'));
    await settle(page);
    const samples = page.getByText('Saved two minutes ago');
    const plain = await style(samples.first(), 'color');
    const disabled = await style(samples.last(), 'color');
    expect(disabled).not.toBe(plain);
    const grey = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('div'));
      probe.style.color = 'GrayText';
      return getComputedStyle(probe).color;
    });
    expect(disabled).toBe(grey);
  });
});

const stories = [
  text('playground'),
  text('sizes'),
  text('tones'),
  text('examples'),
  text('long-content'),
  heading('playground'),
  heading('levels'),
  heading('long-content'),
];

for (const [name, settings] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);

    for (const dir of ['ltr', 'rtl'] as const) {
      test(`fits ${dir}`, async ({ page }) => {
        for (const id of stories) {
          await openStory(page, id, { dir });
          await expectNoHorizontalScroll(page);
        }
      });
    }
  });
}

test('starts from the right in right-to-left', async ({ page }) => {
  await openStory(page, heading('long-content'), { dir: 'rtl' });
  expect(await style(page.getByRole('heading').first(), 'direction')).toBe('rtl');
  expect(await style(page.getByRole('heading').first(), 'text-align')).toBe('start');
});
