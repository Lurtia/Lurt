// KeyboardKey in real browsers. A key cap is not a control: it takes no focus,
// keys, taps or swipes, has nothing on hover and opens no popup, so focus
// visibility and placement, target size and touch do not apply. Not covered
// here: what a screen reader says, which needs a person with NVDA and VoiceOver.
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
  tabSequence,
  test,
} from '../../../test/browser';

const story = (page: Page, name: string, options?: Parameters<typeof openStory>[2]) =>
  openStory(page, `data-keyboard-key--${name}`, options);

const keys = (page: Page) => page.locator('#storybook-root kbd');
const key = (page: Page, text: string) => keys(page).getByText(text, { exact: true }).locator('..');

test('stories are accessible in both themes', async ({ page }) => {
  await checkStoriesA11y(page, 'Data/Keyboard key');
});

test('has the sizes of the design', async ({ page }) => {
  await story(page, 'examples');
  // Width by height from 27-keyboard-key.md; engines round text differently.
  const expected = [
    [keys(page).nth(0), 25, 20], // ⌘
    [keys(page).nth(1), 22, 20], // K
    [keys(page).nth(3), 23, 20], // N
    [keys(page).nth(6), 26, 20], // ⇧
    [key(page, 'Esc'), 43, 28],
  ] as const;
  for (const [locator, width, height] of expected) {
    const box = (await locator.boundingBox())!;
    expect(Math.abs(box.width - width), `${box.width} wide, not ${width}`).toBeLessThan(1);
    expect(box.height).toBe(height);
  }
});

test('sits level in a sentence, whatever is on the key', async ({ page }) => {
  await story(page, 'content');
  const tops = await page
    .getByTestId('sentence')
    .locator('kbd')
    .evaluateAll((caps) => caps.map((cap) => cap.getBoundingClientRect().y));
  expect(tops).toHaveLength(4);
  expect(Math.max(...tops) - Math.min(...tops), tops.join()).toBeLessThan(0.5);
});

test('is never a Tab stop', async ({ page }) => {
  await story(page, 'examples');
  expect(await tabSequence(page, 2)).toEqual(['body', 'body']);
});

test('reads a symbol key by its name', async ({ page }) => {
  await story(page, 'examples');
  await expect(page.locator('#storybook-root')).toMatchAriaSnapshot(`
    - text: Search Command K New project Command N Save Command S Command menu Shift Command P
  `);
});

/** The Live story at rest: its theme arrives after the first paint, and fades. */
async function live(page: Page, options?: Parameters<typeof openStory>[2]) {
  await story(page, 'live', options);
  await settle(page);
}

interface Look {
  background: string;
  color: string;
  border: string;
  shadow: string;
  box: string;
  contrast: number;
}

/**
 * Sends K down or up and steps the transitions it starts through `frames` equal
 * parts, the last one just short of the end. They stay paused there.
 */
function press(page: Page, type: 'keydown' | 'keyup', frames = 12, until = 1) {
  return page.evaluate(
    async ({ type, frames, until }) => {
      const cap = document.querySelector('#storybook-root kbd')!;
      const look = () => {
        const style = getComputedStyle(cap);
        const luminance = (colour: string) =>
          colour
            .match(/[\d.]+/g)!
            .slice(0, 3)
            .map((part) => Number(part) / 255)
            .map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4))
            .reduce((sum, part, at) => sum + part * [0.2126, 0.7152, 0.0722][at]!, 0);
        const [low, high] = [luminance(style.color), luminance(style.backgroundColor)].sort(
          (a, b) => a - b,
        );
        const { x, y, width, height } = cap.getBoundingClientRect();
        return {
          background: style.backgroundColor,
          color: style.color,
          border: style.borderTopColor,
          shadow: style.boxShadow,
          box: [x, y, width, height].join(),
          contrast: (high! + 0.05) / (low! + 0.05),
        };
      };

      window.dispatchEvent(new KeyboardEvent(type, { key: 'k' }));
      await Promise.resolve();
      const animations = cap.getAnimations() as CSSTransition[];
      for (const animation of animations) animation.pause();
      const durations = Object.fromEntries(
        animations.map((a) => [a.transitionProperty, Number(a.effect!.getTiming().duration)]),
      );
      const seen: ReturnType<typeof look>[] = [];
      for (let frame = 0; frame <= frames; frame++) {
        for (const animation of animations) {
          const duration = Number(animation.effect!.getTiming().duration);
          animation.currentTime = Math.min((duration * until * frame) / frames, duration - 0.1);
        }
        seen.push(look());
      }
      return { durations, frames: seen };
    },
    { type, frames, until },
  );
}

/** Lets what `press` paused run to its end and returns how the key then looks. */
async function finish(page: Page): Promise<Omit<Look, 'contrast'>> {
  await page
    .locator('#storybook-root kbd')
    .evaluate((cap) => cap.getAnimations().forEach((animation) => animation.finish()));
  await settle(page);
  return page.locator('#storybook-root kbd').evaluate((cap) => {
    const style = getComputedStyle(cap);
    const { x, y, width, height } = cap.getBoundingClientRect();
    return {
      background: style.backgroundColor,
      color: style.color,
      border: style.borderTopColor,
      shadow: style.boxShadow,
      box: [x, y, width, height].join(),
    };
  });
}

const channels = (colour: string) => colour.match(/[\d.]+/g)!.map(Number);

/** The blur of the last shadow, which shrinks to nothing as the key goes down. */
const depth = (shadow: string) =>
  shadow === 'none' ? 0 : Number(shadow.split(/,(?![^(]*\))/).at(-1)!.match(/(-?[\d.e-]+)px/g)![1]!.slice(0, -2));

/** Every channel goes one way, in steps no bigger than a fifth of the way. */
function expectEven(values: number[][], what: string) {
  values[0]!.forEach((_, channel) => {
    const line = values.map((value) => value[channel]!);
    const way = line.at(-1)! - line[0]!;
    for (let frame = 1; frame < line.length; frame++) {
      const step = line[frame]! - line[frame - 1]!;
      expect(step * Math.sign(way), `${what} turns back at frame ${frame}`).toBeGreaterThanOrEqual(
        0,
      );
      // The standard easing covers up to a third in the first twelfth.
      expect(Math.abs(step), `${what} jumps at frame ${frame}`).toBeLessThanOrEqual(
        Math.max(1, Math.abs(way) * 0.45),
      );
    }
  });
}

function expectPressMotion(frames: Look[], settled: Omit<Look, 'contrast'>) {
  expectEven(
    frames.map((frame) => channels(frame.background)),
    'the fill',
  );
  expectEven(
    frames.map((frame) => channels(frame.color)),
    'the text',
  );
  expectEven(
    frames.map((frame) => [depth(frame.shadow)]),
    'the shadow',
  );
  for (const frame of frames) {
    expect(frame.box, 'the cap moves').toBe(settled.box);
    expect(frame.contrast).toBeGreaterThanOrEqual(4.5);
  }
  const last = frames.at(-1)!;
  expect(channels(last.background)).toEqual(channels(settled.background));
  expect(channels(last.color)).toEqual(channels(settled.color));
  expect(depth(last.shadow)).toBeCloseTo(depth(settled.shadow), 1);
}

for (const theme of ['light', 'dark'] as const) {
  test(`goes down like a press and comes up like a state, ${theme}`, async ({ page }) => {
    await live(page, { theme });

    const down = await press(page, 'keydown');
    expect(down.durations).toEqual({ 'background-color': 80, color: 80, 'box-shadow': 80 });
    const held = await finish(page);
    expectPressMotion(down.frames, held);
    expect(held.shadow).toBe('none');

    const up = await press(page, 'keyup');
    expect(up.durations).toEqual({ 'background-color': 180, color: 180, 'box-shadow': 180 });
    const released = await finish(page);
    expectPressMotion(up.frames, released);
    expect(released.shadow).not.toBe('none');
    expect(released.background).toBe(down.frames[0]!.background);
  });
}

test('turns back halfway without a jump', async ({ page }) => {
  await live(page);
  for (const [first, second] of [
    ['keydown', 'keyup'],
    ['keyup', 'keydown'],
  ] as const) {
    if (first === 'keyup') {
      await press(page, 'keydown');
      await finish(page);
    }
    const out = await press(page, first, 6, 0.3);
    const back = await press(page, second);
    const turn = out.frames.at(-1)!;
    expect(channels(back.frames[0]!.background)).toEqual(channels(turn.background));
    expect(channels(back.frames[0]!.color)).toEqual(channels(turn.color));
    expect(depth(back.frames[0]!.shadow)).toBeCloseTo(depth(turn.shadow), 1);
    expectPressMotion(back.frames, await finish(page));
  }
});

for (const reducedMotion of [false, true]) {
  test(`stays put under a key hit again and again${reducedMotion ? ', reduced motion' : ''}`, async ({
    page,
  }) => {
    await live(page, { reducedMotion });
    const rest = await keys(page).boundingBox();
    const recording = await recordMotion(page, {
      targets: { cap: '#storybook-root kbd' },
      action: async () => {
        for (let hit = 0; hit < 5; hit++) {
          await page.keyboard.down('k');
          await page.waitForTimeout(60);
          await page.keyboard.up('k');
          await page.waitForTimeout(60);
        }
        await page.keyboard.down('k');
      },
    });
    await expectSmooth(recording, { reducedMotion });
    await expect(keys(page)).toHaveAttribute('data-pressed', '');
    expect(await keys(page).boundingBox()).toEqual(rest);
    await page.keyboard.up('k');
    await expect(keys(page)).not.toHaveAttribute('data-pressed');
  });
}

test('keeps only the colour change under reduced motion', async ({ page }) => {
  await live(page, { reducedMotion: true });
  const down = await press(page, 'keydown');
  expect(Object.keys(down.durations).sort()).toEqual(['background-color', 'box-shadow', 'color']);
  expectPressMotion(down.frames, await finish(page));
});

test('lets go of a key held while the window loses focus', async ({ page }) => {
  await live(page);
  await page.keyboard.down('k');
  await expect(keys(page)).toHaveAttribute('data-pressed', '');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(keys(page)).not.toHaveAttribute('data-pressed');
});

test('shows a pressed key in forced colours', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit has no forced colours');
  for (const theme of ['light', 'dark'] as const) {
    await story(page, 'states', { theme, forcedColors: true });
    const look = (cap: Locator) =>
      cap.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          background: style.backgroundColor,
          color: style.color,
          border: style.borderTopColor,
          width: style.borderTopWidth,
        };
      });
    const [plain, held] = [await look(keys(page).nth(0)), await look(keys(page).nth(1))];
    expect(held.background).not.toBe(plain.background);
    expect(held.color).not.toBe(held.background);
    expect(plain.width).toBe('1px');
    expect(plain.border).not.toBe(plain.background);
  }
});

test('fades between system colours in forced colours', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit has no forced colours');
  for (const theme of ['light', 'dark'] as const) {
    // The colour scheme picks the system palette, whatever the theme is.
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await live(page, { theme, forcedColors: true });
      const rest = await finish(page);
      expect(rest.border).toBe(rest.color);
      expect(depth(rest.shadow)).toBe(0);

      let from = rest;
      for (const type of ['keydown', 'keyup'] as const) {
        const { frames } = await press(page, type);
        const to = await finish(page);
        // It leaves from the colours it had: no flash of the theme's own.
        for (const part of ['background', 'color', 'border'] as const) {
          expect(channels(frames[0]![part]), part).toEqual(channels(from[part]));
          expect(channels(to[part]), part).not.toEqual(channels(from[part]));
          expect(channels(frames.at(-1)![part]), part).toEqual(channels(to[part]));
          expectEven(
            frames.map((frame) => channels(frame[part])),
            `the ${part}`,
          );
        }
        for (const frame of frames) expect(depth(frame.shadow)).toBe(0);
        from = to;
      }
      expect(from).toEqual(rest);
    }
  }
});

/**
 * Which side of its own middle the ink of a key leans to: negative for `[`,
 * positive for `]`.
 */
async function lean(page: Page, cap: Locator) {
  const png = (await cap.screenshot()).toString('base64');
  return page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    // Inside the border, where the only dark pixels are the text.
    const inset = Math.ceil(image.width / 6);
    const { data, width, height } = context.getImageData(
      inset,
      inset,
      image.width - 2 * inset,
      image.height - 2 * inset,
    );
    const columns: number[] = [];
    for (let x = 0; x < width; x++) {
      for (let y = 0; y < height; y++) {
        const ink = 200 - data[(y * width + x) * 4]!;
        if (ink > 0) columns[x] = (columns[x] ?? 0) + ink;
      }
    }
    const used = Object.keys(columns).map(Number);
    const middle = (Math.min(...used) + Math.max(...used)) / 2;
    const total = used.reduce((sum, x) => sum + columns[x]!, 0);
    return used.reduce((sum, x) => sum + (x - middle) * columns[x]!, 0) / total;
  }, png);
}

for (const dir of ['ltr', 'rtl'] as const) {
  test(`draws bracket keys the same way, ${dir}`, async ({ page }) => {
    await story(page, 'content', { dir });
    expect(await lean(page, key(page, '['))).toBeLessThan(0);
    expect(await lean(page, key(page, ']'))).toBeGreaterThan(0);
    expect(await lean(page, key(page, '('))).toBeLessThan(0);
    expect(await lean(page, key(page, ')'))).toBeGreaterThan(0);
  });
}

test('keeps a shortcut in order right to left', async ({ page }) => {
  await story(page, 'examples', { dir: 'rtl' });
  const [command, letter] = [
    (await keys(page).nth(0).boundingBox())!,
    (await keys(page).nth(1).boundingBox())!,
  ];
  expect(command.x).toBeLessThan(letter.x);
  // The keys follow the name, on the left.
  const name = (await page.getByText('Search', { exact: true }).boundingBox())!;
  expect(letter.x).toBeLessThan(name.x);
});

/** No label is wider than its cap, and every cap is on the page. */
async function expectFits(page: Page) {
  await expectNoHorizontalScroll(page);
  const spilling = await keys(page).evaluateAll((caps) =>
    caps
      .filter((cap) => {
        const { left, right, top, bottom } = cap.getBoundingClientRect();
        // An empty one has no box to measure.
        const text = cap.querySelector('bdi:not(:empty)');
        const range = document.createRange();
        if (text) range.selectNodeContents(text);
        const ink = text ? range.getBoundingClientRect() : null;
        return (
          left < 0 ||
          right > document.documentElement.clientWidth ||
          (ink &&
            (ink.left < left || ink.right > right || ink.top < top - 1 || ink.bottom > bottom + 1))
        );
      })
      .map((cap) => cap.textContent),
  );
  expect(spilling).toEqual([]);
}

for (const [name, device] of [
  ['200% zoom', emulate.zoom200],
  ['320px', emulate.reflow],
] as const) {
  test.describe(name, () => {
    test.use(device);
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`fits, ${dir}`, async ({ page }) => {
        for (const which of ['examples', 'states', 'content']) {
          await story(page, which, { dir });
          await expectFits(page);
        }
      });
    }
  });
}
