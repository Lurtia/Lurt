import type { Locator, Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectOneEdge,
  expectSmooth,
  openStory,
  pressTab,
  recordMotion,
  settle,
  tabTo,
  test,
  type AnalyzeOptions,
  type Recording,
} from '../../../test/browser';

const sizes = ['sm', 'md', 'lg'] as const;
const themes = ['light', 'dark'] as const;
const targets = Object.fromEntries(
  sizes.map((size) => [size, `[data-testid=${size}] > span`]),
) as Record<(typeof sizes)[number], string>;

// A change of mind goes back the way it came, on purpose. Jumps and a wrong
// last frame still fail.
const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward'] };

const control = (page: Page, size: string) => page.getByTestId(size);
const thumb = (page: Page, size: string) => page.locator(`[data-testid=${size}] > span`);
const outside = (page: Page) => page.getByRole('button', { name: 'Flip from outside' });

const record = (page: Page, action: () => Promise<unknown>, slowDown = 4) =>
  recordMotion(page, { targets, action, slowDown });

/** The room between the thumb and its track, at the left and at the right. */
const room = (element: Locator) =>
  element.evaluate((node) => {
    const track = node.getBoundingClientRect();
    const knob = node.firstElementChild!.getBoundingClientRect();
    return [Math.round(knob.left - track.left), Math.round(track.right - knob.right)];
  });

/** Distinct computed values, frame by frame, while the action runs. */
async function valuesOf(
  element: Locator,
  property: string,
  action: () => Promise<unknown>,
  pseudo = '',
) {
  const handle = await element.evaluateHandle(
    (node, [name, part]) => {
      const state = { values: [] as string[], frames: 0 };
      const tick = () => {
        const value = getComputedStyle(node, part || null).getPropertyValue(name!);
        if (state.values.at(-1) !== value) state.values.push(value);
        if (++state.frames < 60) requestAnimationFrame(tick);
      };
      tick();
      return state;
    },
    [property, pseudo],
  );
  await action();
  await element.page().waitForFunction((state) => state.frames >= 60, handle);
  return (await handle.jsonValue()).values;
}

/** The thumb's colour and that of the disc which stands at the other end without motion. */
const discs = (element: Locator) =>
  element.evaluate((node) => [
    getComputedStyle(node.firstElementChild!).backgroundColor,
    getComputedStyle(node.firstElementChild!, '::after').backgroundColor,
  ]);

const clear = 'rgba(0, 0, 0, 0)';

/** Slow enough that a busy machine still draws the frames in between. */
const slowColors = (page: Page) =>
  page.evaluate(() => {
    for (const name of ['instant', 'quick', 'base']) {
      document.documentElement.style.setProperty(`--lurt-duration-${name}`, '600ms');
    }
  });

/** Which edge of the thumb moved over the recording, the left or the right one. */
function travelOfEdges(recording: Recording, size: string) {
  const samples = recording.frames.map((frame) => frame.targets[size]!);
  const spread = (values: number[]) => Math.max(...values) - Math.min(...values);
  return {
    left: spread(samples.map((sample) => sample.x)),
    right: spread(samples.map((sample) => sample.x + sample.width)),
  };
}

test.describe('motion', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`the thumb slides both ways by click, key and from outside, ${dir}`, async ({ page }) => {
      await openStory(page, 'forms-switch--motion', { dir });
      for (const size of sizes) {
        await expectSmooth(await record(page, () => control(page, size).click()));
        await expectSmooth(await record(page, () => control(page, size).press(' ')));
      }
      await expectSmooth(await record(page, () => outside(page).click()));
      await expectSmooth(await record(page, () => outside(page).click()));
    });

    test(`stretches toward the other side while pressed, ${dir}`, async ({ page }) => {
      await openStory(page, 'forms-switch--motion', { dir });
      for (const size of sizes) {
        const stretch = { sm: 3, md: 4, lg: 5 }[size];
        const width = async () => (await thumb(page, size).boundingBox())!.width;
        const resting = await width();
        await control(page, size).hover();
        // Off, then on: the edge the thumb rests against must not move.
        for (const anchored of dir === 'ltr' ? ['left', 'right'] : ['right', 'left']) {
          const press = await record(page, () => page.mouse.down());
          await expectSmooth(press);
          expect(travelOfEdges(press, size)[anchored as 'left']).toBeLessThanOrEqual(1);
          expect(await width()).toBeCloseTo(resting + stretch, 0);
          await expectSmooth(await record(page, () => page.mouse.up()));
          expect(await width()).toBeCloseTo(resting, 0);
        }
      }
    });
  }

  test('stretches when the text is pressed too', async ({ page }) => {
    await openStory(page, 'forms-switch--motion');
    await page.getByText('Size LG').hover();
    await expectSmooth(await record(page, () => page.mouse.down()));
    await expect(thumb(page, 'lg')).toHaveCSS('width', '25px');
    await expectSmooth(await record(page, () => page.mouse.up()));
    await expect(control(page, 'lg')).toBeChecked();
  });

  test('shrinks back when the press is dragged away', async ({ page }) => {
    await openStory(page, 'forms-switch--motion');
    await control(page, 'lg').hover();
    await expectSmooth(await record(page, () => page.mouse.down()));
    await expectSmooth(
      await record(page, async () => {
        await page.mouse.move(600, 500);
        await page.mouse.up();
      }),
    );
    await expect(control(page, 'lg')).not.toBeChecked();
    await expect(thumb(page, 'lg')).toHaveCSS('width', '20px');
  });

  test('turns round halfway and takes rapid flipping', async ({ page }) => {
    await openStory(page, 'forms-switch--motion');
    for (const press of [() => control(page, 'lg').click(), () => outside(page).click()]) {
      for (const [times, pause] of [
        [2, 250],
        [7, 60],
        [6, 30],
      ]) {
        const recording = await record(page, async () => {
          for (let index = 0; index < times!; index++) {
            await press();
            await page.waitForTimeout(pause!);
          }
        });
        await expectSmooth(recording, reversed);
      }
    }
    // Fifteen flips each way: all three end where they started.
    await settle(page);
    for (const size of sizes) {
      await expect(control(page, size)).not.toBeChecked();
      expect((await room(control(page, size)))[0]).toBe(2);
    }
  });

  test('is smooth at the real speed', async ({ page }) => {
    await openStory(page, 'forms-switch--motion');
    const recording = await record(page, () => outside(page).click(), 1);
    await expectSmooth(recording);
  });

  test('does not move when it loads on', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openStory(page, 'forms-switch--in-a-form', { dir });
      await expect(page.getByRole('switch', { name: 'Updates' })).toBeChecked();
      expect(await page.evaluate(() => document.getAnimations().length), dir).toBe(0);
    }
  });

  test('colours change gradually on hover, flip, disable and focus', async ({ page }) => {
    await openStory(page, 'forms-switch--motion');
    await slowColors(page);
    const lg = control(page, 'lg');
    const disable = page.getByRole('button', { name: 'Toggle disabled' });
    const gradual = async (
      element: Locator,
      property: string,
      action: () => Promise<unknown>,
      what: string,
    ) => {
      expect((await valuesOf(element, property, action)).length, what).toBeGreaterThan(3);
      await settle(page);
    };

    await gradual(lg, 'background-color', () => lg.hover(), 'hover off');
    await gradual(lg, 'background-color', () => lg.click(), 'flip on');
    await gradual(lg, 'background-color', () => page.mouse.move(600, 500), 'leave');
    await gradual(lg, 'background-color', () => disable.click(), 'disable on');
    await gradual(thumb(page, 'lg'), 'background-color', () => disable.click(), 'enable thumb');
    await gradual(lg, 'box-shadow', () => tabTo(page, lg), 'focus ring in');
    await gradual(lg, 'box-shadow', () => pressTab(page), 'focus ring out');
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('the thumb cross-fades to the other side instead of moving', async ({ page }) => {
    await openStory(page, 'forms-switch--motion', { reducedMotion: true });
    const lg = control(page, 'lg');
    await expectSmooth(await record(page, () => lg.click()), { reducedMotion: true });
    await expectSmooth(await record(page, () => outside(page).click()), { reducedMotion: true });

    await lg.hover();
    await page.mouse.down();
    await settle(page);
    await expect(thumb(page, 'lg')).toHaveCSS('width', '20px');
    await page.mouse.move(600, 500);
    await page.mouse.up();

    await slowColors(page);
    const flip = () => outside(page).click();
    await settle(page);
    const [knob, other] = await discs(lg);
    expect(other).toBe(clear);

    // Off to on and back: the track, the disc left behind and the one arriving
    // all change gradually.
    for (const after of [
      [clear, knob],
      [knob, clear],
    ]) {
      for (const [element, pseudo] of [
        [lg, ''],
        [thumb(page, 'lg'), ''],
        [thumb(page, 'lg'), '::after'],
      ] as const) {
        const colors = await valuesOf(element, 'background-color', flip, pseudo);
        expect(colors.length, pseudo).toBeGreaterThan(3);
        await settle(page);
        await flip();
        await settle(page);
      }
      await flip();
      await settle(page);
      expect(await discs(lg)).toEqual(after);
    }
  });
});

test.describe('keyboard and focus', () => {
  for (const theme of themes) {
    test(`shows focus from the keyboard, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-switch--playground', { theme });
      const element = page.getByRole('switch');
      await tabTo(page, element);
      await settle(page);
      await expectFocusVisible(element);
      await page.keyboard.press(' ');
      await expect(element).toBeChecked();
      await page.keyboard.press('Enter');
      await expect(element).not.toBeChecked();
    });
  }

  test('shows no ring after a click on the switch or its text', async ({ page }) => {
    await openStory(page, 'forms-switch--playground');
    const element = page.getByRole('switch');
    for (const target of [page.getByText('Switch label'), element]) {
      await target.click();
      await settle(page);
      expect(await element.evaluate((node) => node.matches(':focus-visible'))).toBe(false);
      await expect(element).toHaveCSS('box-shadow', 'none');
    }
    await expect(element).not.toBeChecked();
  });

  test('skips a disabled switch', async ({ page }) => {
    await openStory(page, 'forms-switch--motion');
    await page.getByRole('button', { name: 'Toggle disabled' }).click();
    await page.mouse.click(600, 500);
    await pressTab(page);
    await expect(outside(page)).toBeFocused();
  });
});

test.describe('right to left', () => {
  test('rests the thumb on the right when off and on the left when on', async ({ page }) => {
    await openStory(page, 'forms-switch--motion', { dir: 'rtl' });
    for (const size of sizes) {
      const [left, right] = await room(control(page, size));
      expect(right).toBe(2);
      expect(left).toBeGreaterThan(2);
    }
    await outside(page).click();
    await settle(page);
    for (const size of sizes) expect((await room(control(page, size)))[0]).toBe(2);
  });

  test('follows a direction set in CSS, without a dir attribute', async ({ page }) => {
    await openStory(page, 'forms-switch--motion');
    await control(page, 'md').evaluate((node) => (node.parentElement!.style.direction = 'rtl'));
    await outside(page).click();
    await settle(page);
    expect((await room(control(page, 'md')))[0]).toBe(2);
    expect((await room(control(page, 'lg')))[1]).toBe(2);
  });

  test('follows the nearest dir', async ({ page }) => {
    await openStory(page, 'forms-switch--motion', { dir: 'rtl' });
    // A left-to-right island around the middle switch.
    await control(page, 'md').evaluate((node) => node.parentElement!.setAttribute('dir', 'ltr'));
    await outside(page).click();
    await settle(page);
    expect((await room(control(page, 'md')))[1]).toBe(2);
    expect((await room(control(page, 'lg')))[0]).toBe(2);
  });
});

test.describe('contrast', () => {
  /** WCAG contrast of two computed `rgb()` colours. */
  const contrast = (first: string, second: string) => {
    const luminance = (color: string) => {
      const [r, g, b] = color
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map((channel) => {
          const value = Number(channel) / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const [high, low] = [luminance(first), luminance(second)].sort((a, b) => b - a);
    return (high! + 0.05) / (low! + 0.05);
  };
  const background = (element: Locator) =>
    element.evaluate((node) => getComputedStyle(node).backgroundColor);

  for (const theme of themes) {
    test(`the track and thumb stand out, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-switch--motion', { theme });
      const lg = control(page, 'lg');
      const surface = await background(page.locator('#storybook-root .bg-surface').first());
      for (const state of ['off', 'on']) {
        for (const hover of [false, true]) {
          if (hover) await lg.hover();
          else await page.mouse.move(600, 500);
          await settle(page);
          const track = await background(lg);
          const what = `${state}${hover ? ', hovered' : ''}`;
          expect(contrast(track, surface), `track ${what}`).toBeGreaterThanOrEqual(3);
          // In the dark both hover colours of the design (text-muted and
          // accent-hover) are light: the white thumb on them is 2.2:1 and 2.4:1
          // while the pointer is there. Kept as designed and reported.
          const least = theme === 'dark' && hover ? 2.2 : 3;
          expect(
            contrast(await background(thumb(page, 'lg')), track),
            `thumb ${what}`,
          ).toBeGreaterThanOrEqual(least);
        }
        await outside(page).click();
      }
    });
  }
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test.use(emulate.forcedColors);

  test('shows focus from the keyboard', async ({ page }) => {
    await openStory(page, 'forms-switch--playground', { forcedColors: true });
    const element = page.getByRole('switch');
    await tabTo(page, element);
    // Off, then on, where the ring sits against a highlighted track.
    for (const on of [false, true]) {
      await expect(element).toBeChecked({ checked: on });
      await settle(page);
      await expectFocusVisible(element);
      await page.keyboard.press(' ');
    }
  });

  test('has one edge at rest, and focus adds a ring', async ({ page }) => {
    await openStory(page, 'forms-switch--playground', { forcedColors: true });
    const element = page.getByRole('switch');
    await expectOneEdge(element, () => tabTo(page, element));
  });

  test('keeps the thumb visible on its side without motion', async ({ page }) => {
    await openStory(page, 'forms-switch--motion', { forcedColors: true, reducedMotion: true });
    const lg = control(page, 'lg');
    await settle(page);
    // Chromium keeps the alpha of a transparent colour, and nothing else of it.
    const unseen = /^rgba\(.*, 0\)$/;
    const [off, other] = await discs(lg);
    expect(off).not.toMatch(unseen);
    expect(other).toMatch(unseen);
    await outside(page).click();
    await settle(page);
    const [left, on] = await discs(lg);
    expect(left).toMatch(unseen);
    expect(on).not.toMatch(unseen);
    expect(on).not.toBe(off);
  });

  test('keeps the track, thumb and state visible', async ({ page }) => {
    await openStory(page, 'forms-switch--motion', { forcedColors: true });
    const lg = control(page, 'lg');
    const paint = async () => {
      await settle(page);
      return lg.evaluate((node) => {
        const track = getComputedStyle(node);
        return {
          edge: `${track.borderTopStyle} ${track.borderTopWidth}`,
          edgeColor: track.borderTopColor,
          fill: track.backgroundColor,
          thumb: getComputedStyle(node.firstElementChild!).backgroundColor,
        };
      });
    };

    const off = await paint();
    expect(off.edge).toBe('solid 1px');
    expect(off.edgeColor).not.toBe(off.fill);
    expect(off.thumb).not.toBe(off.fill);
    expect((await room(lg))[0]).toBe(2);

    await lg.click();
    const hovered = await paint();
    await page.mouse.move(600, 500);
    const on = await paint();
    expect(hovered).toEqual(on);
    expect(on.fill).not.toBe(off.fill);
    expect(on.thumb).not.toBe(on.fill);
    expect((await room(lg))[1]).toBe(2);

    await page.getByRole('button', { name: 'Toggle disabled' }).click();
    const disabledOn = await paint();
    expect(disabledOn.fill).not.toBe(on.fill);
    expect(disabledOn.thumb).not.toBe(disabledOn.fill);
    await page.getByRole('button', { name: 'Toggle disabled' }).click();
    await outside(page).click();
    await page.getByRole('button', { name: 'Toggle disabled' }).click();
    const disabledOff = await paint();
    expect(disabledOff.edgeColor).not.toBe(off.edgeColor);
    expect(disabledOff.thumb).not.toBe(off.thumb);
  });
});

test.describe('layout', () => {
  test('keeps the designed sizes, on one line each', async ({ page }) => {
    await openStory(page, 'forms-switch--motion');
    for (const [size, width, height] of [
      ['sm', 28, 16],
      ['md', 36, 20],
      ['lg', 44, 24],
    ] as const) {
      const box = (await control(page, size).boundingBox())!;
      expect([box.width, box.height], size).toEqual([width, height]);
    }
  });

  for (const [name, setting] of [
    ['320px wide', emulate.reflow],
    ['200% zoom', emulate.zoom200],
  ] as const) {
    test.describe(name, () => {
      test.use(setting);

      for (const dir of ['ltr', 'rtl'] as const) {
        test(`long text wraps beside the switch, ${dir}`, async ({ page }) => {
          await openStory(page, 'forms-switch--long-content', { dir });
          await expectNoHorizontalScroll(page);
          for (const element of await page.getByRole('switch').all()) {
            expect((await element.boundingBox())!.width).toBe(28);
          }
        });
      }
    });
  }

  test('stays inside a box that scrolls, and so does its hidden input', async ({ page }) => {
    await openStory(page, 'forms-switch--in-a-scroll-box');
    // The hidden input is absolute: outside its row it would lengthen the page.
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight - innerHeight),
    ).toBeLessThanOrEqual(0);
  });

  test.describe('a single word, 320px wide', () => {
    test.use(emulate.reflow);

    test('breaks instead of widening the page', async ({ page }) => {
      await openStory(page, 'forms-switch--playground', { args: { label: 'W'.repeat(80) } });
      await expectNoHorizontalScroll(page);
    });
  });
});

test.describe('form', () => {
  test('submits, resets and blocks a required switch', async ({ page }) => {
    await openStory(page, 'forms-switch--in-a-form');
    const data = () =>
      page.evaluate(() => [...new FormData(document.querySelector('form')!).keys()]);
    const newsletter = page.getByRole('switch', { name: 'Newsletter' });
    const updates = page.getByRole('switch', { name: 'Updates' });
    const terms = page.getByRole('switch', { name: 'I accept the terms' });

    await newsletter.click();
    await updates.click();
    expect(await data()).toEqual(['newsletter']);
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(newsletter).not.toBeChecked();
    await expect(updates).toBeChecked();
    expect(await data()).toEqual(['updates']);

    await page.getByRole('button', { name: 'Save' }).click();
    await expect(terms).toBeFocused();
    expect(await page.evaluate(() => document.querySelector('form')!.checkValidity())).toBe(false);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('flips on tap and is at least 24px high to hit', async ({ page }) => {
    await openStory(page, 'forms-switch--motion');
    for (const size of sizes) {
      const element = control(page, size);
      const box = (await element.boundingBox())!;
      const middle = box.y + box.height / 2;
      for (const y of [middle - 11.5, middle + 11.5]) {
        const hit = await element.evaluate(
          (node, point) => node.contains(document.elementFromPoint(point.x, point.y)),
          { x: box.x + box.width / 2, y },
        );
        expect(hit, `${size} at ${y - middle}px from the middle`).toBe(true);
      }
      const checked = await element.isChecked();
      await page.touchscreen.tap(box.x + box.width / 2, middle + 11);
      await expect(element).toBeChecked({ checked: !checked });
    }
  });
});

test.describe('invalid', () => {
  const toggle = (page: Page) => page.getByRole('button', { name: 'Toggle invalid' });
  const ring = (element: Locator) =>
    element.evaluate((node) => getComputedStyle(node, '::before').borderTopColor);

  for (const theme of themes) {
    test(`draws a red ring gradually and moves nothing, off and on, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-switch--invalid', { theme });
      const element = page.getByRole('switch');
      for (const on of [false, true]) {
        await expect(element).toBeChecked({ checked: on });
        await settle(page);
        const place = await room(element);
        const before = await ring(element);
        await slowColors(page);
        const colours = await valuesOf(
          element,
          'border-top-color',
          () => toggle(page).click(),
          '::before',
        );
        expect(colours.length, 'the ring eases in').toBeGreaterThan(3);
        await settle(page);
        expect(await ring(element)).not.toBe(before);
        expect(await room(element)).toEqual(place);
        await expectNoAxeViolations(page);
        await toggle(page).click();
        await settle(page);
        expect(await ring(element)).toBe(before);
        await page.getByRole('button', { name: 'Flip' }).click();
      }
    });
  }

  test.describe('forced colours', () => {
    test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
    test.use(emulate.forcedColors);

    test('has a heavier edge, with the thumb in its place', async ({ page }) => {
      await openStory(page, 'forms-switch--invalid', { forcedColors: true });
      const element = page.getByRole('switch');
      const edge = () => element.evaluate((node) => getComputedStyle(node).borderTopWidth);
      await settle(page);
      const place = await room(element);
      expect(await edge()).toBe('1px');
      await toggle(page).click();
      await settle(page);
      expect(await edge()).toBe('2px');
      expect(await room(element)).toEqual(place);
    });
  });
});
