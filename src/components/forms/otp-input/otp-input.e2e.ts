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
  systemColor,
  tabTo,
  test,
} from '../../../test/browser';

const circles = (page: Page) => page.locator('[data-otp-cell] > input');
const circle = (page: Page, index: number) => circles(page).nth(index);
const waves = (page: Page) => page.locator('[data-otp-wave]');
const caret = (page: Page) => page.locator('[data-otp-caret]');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

const code = (page: Page) =>
  circles(page).evaluateAll((inputs) =>
    inputs.map((input) => (input as HTMLInputElement).value).join(''),
  );

/** The digit drawn over the circle at `index`, the one that fades and grows. */
const digit = (index: number) =>
  `[role=group] > [data-otp-cell]:nth-child(${index < 3 ? index + 1 : index + 2}) [data-otp-digit] > span`;

/** A token as the browser computes it. */
const token = (page: Page, name: string) =>
  page.evaluate((name) => {
    const probe = document.createElement('i');
    probe.style.color = `var(--lurt-${name})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, name);

const paste = (page: Page, index: number, text: string) =>
  circle(page, index).evaluate((input, text) => {
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } });
    input.dispatchEvent(event);
  }, text);

/** Stops the wave `time` into its loop and reads what each circle shows. */
const waveAt = (page: Page, time: number) =>
  waves(page).evaluateAll((elements, time) => {
    const alpha = (color: string) => {
      if (color === 'transparent') return 0;
      const [, , , a] = color.match(/[\d.]+/g) ?? [];
      // color() notation puts the alpha after a slash.
      const slash = color.match(/\/\s*([\d.]+)/)?.[1];
      return slash !== undefined
        ? Number(slash)
        : a !== undefined && color.startsWith('rgba')
          ? Number(a)
          : 1;
    };
    return elements.map((element) => {
      for (const animation of element.getAnimations()) {
        animation.pause();
        animation.currentTime = time;
      }
      const style = getComputedStyle(element);
      return {
        border: style.borderTopColor,
        shadow: style.boxShadow,
        borderAlpha: alpha(style.borderTopColor),
        shadowAlpha: alpha(
          style.boxShadow.match(/(rgba?|color|oklab|oklch)\([^)]*\)/)?.[0] ?? 'transparent',
        ),
      };
    });
  }, time);

test.describe('layout', () => {
  for (const [size, side, width] of [
    ['md', 44, 322],
    ['lg', 52, 370],
  ] as const) {
    test(`is circles of ${side}px, 8px apart, with a dash in the middle, ${size}`, async ({
      page,
    }) => {
      await openStory(page, 'forms-otpinput--playground', { args: { size } });
      const boxes = await circles(page).evaluateAll((inputs) =>
        inputs.map((input) => input.getBoundingClientRect().toJSON() as DOMRect),
      );
      for (const box of boxes) {
        expect(box.width).toBeCloseTo(side, 1);
        expect(box.height).toBeCloseTo(side, 1);
      }
      expect(boxes[1]!.x - boxes[0]!.right).toBeCloseTo(8, 1);
      const dash = (await page.locator('[data-otp-separator]').boundingBox())!;
      expect(dash.width).toBeCloseTo(10, 1);
      expect(dash.height).toBeCloseTo(2, 1);
      expect(dash.x - boxes[2]!.right).toBeCloseTo(8, 1);
      expect(boxes[3]!.x - (dash.x + dash.width)).toBeCloseTo(8, 1);
      expect(boxes[5]!.right - boxes[0]!.x).toBeCloseTo(width, 1);
      await expect(circle(page, 0)).toHaveCSS('font-size', size === 'md' ? '18px' : '22px');
      await expect(circle(page, 0)).toHaveCSS('font-weight', '600');
    });
  }

  for (const theme of ['light', 'dark'] as const) {
    test(`takes the colours of each state, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-otpinput--filled', { theme });
      const nth = (field: number) => circle(page, field * 6);
      await expect(nth(0)).toHaveCSS('border-top-color', await token(page, 'line-input'));
      await expect(nth(0)).toHaveCSS('background-color', await token(page, 'surface'));
      await expect(nth(2)).toHaveCSS('border-top-color', await token(page, 'danger'));
      await expect(nth(2)).toHaveCSS('outline-color', await token(page, 'danger'));
      await expect(nth(2)).toHaveCSS('background-color', await token(page, 'danger-field'));
      await expect(nth(3)).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
      await expect(nth(3)).toHaveCSS('background-color', await token(page, 'disabled-bg'));
      await nth(0).focus();
      await expect(nth(0)).toHaveCSS('border-top-color', await token(page, 'accent'));
      await expect(nth(0)).toHaveCSS('outline-color', await token(page, 'accent'));
      await expect(caret(page).locator('span')).toHaveCSS(
        'background-color',
        await token(page, 'accent'),
      );
    });
  }
});

test.describe('keyboard and pointer', () => {
  test('is one stop, with focus that shows', async ({ page }) => {
    await openStory(page, 'forms-otpinput--playground');
    await tabTo(page, circle(page, 0));
    await expectFocusVisible(circle(page, 0));
    await page.keyboard.type('48');
    await expect(circle(page, 2)).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expectFocusVisible(circle(page, 1));
    await pressTab(page);
    expect(await page.evaluate(() => document.activeElement?.closest('[role=group]'))).toBeNull();
  });

  test('takes a code typed, pasted or filled in', async ({ page }) => {
    await openStory(page, 'forms-otpinput--in-form');
    await circle(page, 0).click();
    await page.keyboard.type('482913');
    await expect(page.getByTestId('completed')).toHaveText('482913');
    await button(page, 'Verify').click();
    await expect(page.getByTestId('sent')).toHaveText('482913');

    await button(page, 'Reset').click();
    await expect.poll(() => code(page)).toBe('');
    await circle(page, 0).click();
    await paste(page, 0, '111-222');
    await expect.poll(() => code(page)).toBe('111222');
    await expect(circle(page, 5)).toBeFocused();

    await button(page, 'Reset').click();
    await expect.poll(() => code(page)).toBe('');
    // As autofill does it: the whole code into the first circle.
    await circle(page, 0).fill('999000');
    await expect.poll(() => code(page)).toBe('999000');
    await expect(page.getByTestId('completed')).toHaveText('999000');
  });

  test('will not submit a required code that is not whole', async ({ page }) => {
    await openStory(page, 'forms-otpinput--in-form');
    await circle(page, 0).click();
    await page.keyboard.type('48');
    await button(page, 'Verify').click();
    await expect(circle(page, 0)).toHaveAttribute('aria-invalid', 'true');
    await expect(circle(page, 0)).toBeFocused();
    await expect(page.getByTestId('sent')).toHaveText('');
    await expectNoAxeViolations(page);
  });

  test('checks a code on the verification card', async ({ page }) => {
    await openStory(page, 'forms-otpinput--examples');
    const card = page.getByTestId('entering');
    const verify = card.getByRole('button', { name: 'Verify' });
    await expect(verify).toBeDisabled();
    await card.locator('input').nth(3).click();
    await page.keyboard.type('913');
    await expect(verify).toBeEnabled();
    await verify.click();
    await expect(card.getByRole('group')).toHaveAttribute('aria-busy', 'true');
    await expect(card.getByText('That code is wrong or has expired.')).toBeVisible();
    await card.getByRole('button', { name: 'Try again' }).click();
    await expect(card.locator('input').first()).toBeFocused();
    await expect(card.locator('[data-otp-digit] > span')).toHaveCount(0);
  });
});

test.describe('motion', () => {
  test('a digit grows in as it is typed and out as it is taken back', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await circle(page, 0).click();
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { digit: digit(0), caret: '[data-otp-caret]' },
        action: () => page.keyboard.press('4'),
      }),
    );
    await expectSmooth(
      await recordMotion(page, {
        targets: { digit: digit(0), caret: '[data-otp-caret]' },
        action: () => page.keyboard.press('Backspace'),
      }),
    );
    await expect(page.locator(digit(0))).toHaveCount(0);
  });

  test('the caret slides to the next circle, over the dash too', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await circle(page, 0).click();
    await page.keyboard.type('48');
    await settle(page);
    const from = (await caret(page).boundingBox())!;
    const recording = await recordMotion(page, {
      targets: { caret: '[data-otp-caret]' },
      action: () => page.keyboard.press('2'),
    });
    await expectSmooth(recording);
    const to = (await caret(page).boundingBox())!;
    expect(to.x - from.x).toBeCloseTo(52 + 18, 0);
    // It was seen on the way.
    const between = recording.frames.filter(({ targets }) => {
      const x = targets.caret?.x ?? 0;
      return x > from.x + 5 && x < to.x - 5;
    });
    expect(between.length).toBeGreaterThan(3);
  });

  test('the caret fades where there is a digit', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await circle(page, 0).click();
    await page.keyboard.type('48');
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { caret: '[data-otp-caret]' },
        action: () => page.keyboard.press('ArrowLeft'),
      }),
    );
    await expect(caret(page)).toHaveCount(0);
    await expectSmooth(
      await recordMotion(page, {
        targets: { caret: '[data-otp-caret]' },
        action: () => page.keyboard.press('End'),
      }),
    );
    await expect(caret(page)).toHaveCSS('opacity', '1');
  });

  test('digits change places smoothly when one is taken out of the middle', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await button(page, 'Fill').click();
    await circle(page, 1).click();
    await settle(page);
    const targets = Object.fromEntries([1, 4, 5].map((index) => [`d${index}`, digit(index)]));
    await expectSmooth(
      await recordMotion(page, { targets, action: () => page.keyboard.press('Delete') }),
    );
    expect(await code(page)).toBe('42913');
  });

  test('digits come and go together', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    const targets = Object.fromEntries([0, 2, 5].map((index) => [`d${index}`, digit(index)]));
    await expectSmooth(
      await recordMotion(page, { targets, action: () => button(page, 'Fill').click() }),
    );
    await settle(page);
    await expectSmooth(
      await recordMotion(page, { targets, action: () => button(page, 'Clear').click() }),
    );
    await expect(page.locator('[data-otp-digit] > span')).toHaveCount(0);
  });

  test('a digit taken back halfway turns round', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await circle(page, 0).click();
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { digit: digit(0) },
        action: async () => {
          await page.keyboard.press('4');
          await page.waitForTimeout(150);
          await page.keyboard.press('Backspace');
        },
      }),
      { allowReturn: true },
    );
    await expect(page.locator(digit(0))).toHaveCount(0);
  });

  test('the error and its colours come and go', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await button(page, 'Fill').click();
    await settle(page);
    const targets = {
      message: '[data-field] .text-danger',
      below: '[data-testid=below]',
      circle: '[data-otp-cell] > input',
    };
    const resting = await token(page, 'line-input');
    for (const expected of [await token(page, 'danger'), resting]) {
      // The colour on the way, frame by frame.
      const seen = page.evaluate(
        () =>
          new Promise<string[]>((resolve) => {
            const input = document.querySelector('[data-otp-cell] > input')!;
            const colors: string[] = [];
            const end = performance.now() + 700;
            const tick = () => {
              colors.push(getComputedStyle(input).borderTopColor);
              if (performance.now() < end) requestAnimationFrame(tick);
              else resolve(colors);
            };
            tick();
          }),
      );
      await button(page, 'Toggle error').click();
      const colors = await seen;
      expect(colors.at(-1)).toBe(expected);
      expect(new Set(colors).size).toBeGreaterThan(3);
      await settle(page);
    }
    await expectSmooth(
      await recordMotion(page, { targets, action: () => button(page, 'Toggle error').click() }),
    );
    await settle(page);
    await expectSmooth(
      await recordMotion(page, { targets, action: () => button(page, 'Toggle error').click() }),
    );
  });
});

test.describe('loading wave', () => {
  test('is a 1.4s loop on each circle, each 120ms after the one before', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await button(page, 'Toggle loading').click();
    await settle(page);
    const found = await waves(page).evaluateAll((elements) =>
      elements.map((element) => {
        const animations = element
          .getAnimations()
          .filter((animation) => 'animationName' in animation);
        const timing = animations[0]!.effect!.getComputedTiming();
        return {
          count: animations.length,
          duration: timing.duration,
          delay: timing.delay,
          iterations: timing.iterations,
          state: animations[0]!.playState,
          start: Math.round(Number(animations[0]!.startTime)),
        };
      }),
    );
    expect(found).toHaveLength(6);
    found.forEach((wave, index) => {
      // Firefox does its sum in floating point.
      expect(wave.delay).toBeCloseTo(index * 120, 2);
      expect(wave).toMatchObject({
        count: 1,
        duration: 1400,
        iterations: Infinity,
        state: 'running',
      });
    });
    // They keep step.
    expect(new Set(found.map((wave) => wave.start)).size).toBe(1);
    await expect(page.locator('[data-field-loading]')).toHaveCount(0);
  });

  test('looks like the frames of the design', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await button(page, 'Fill').click();
    await button(page, 'Toggle loading').click();
    await settle(page);
    const accent = await token(page, 'accent');
    for (const [time, peak] of [
      [120, 0],
      [240, 1],
      [360, 2],
      [480, 3],
      [600, 4],
      [720, 5],
    ] as const) {
      const found = await waveAt(page, time);
      found.forEach((circle, index) => {
        const label = `circle ${index} at ${time}ms`;
        // The peak: border and inner ring. The one before: the border alone.
        expect(circle.borderAlpha, label).toBeCloseTo(index === peak || index === peak - 1 ? 1 : 0);
        expect(circle.shadowAlpha, label).toBeCloseTo(index === peak ? 1 : 0);
      });
      expect(found[peak]!.border).toBe(accent);
      expect(found[peak]!.shadow).toContain('1px inset');
    }
    for (const time of [960, 1100, 1300, 1399]) {
      for (const circle of await waveAt(page, time)) {
        expect(circle.borderAlpha + circle.shadowAlpha, `${time}ms`).toBe(0);
      }
    }
  });

  test('rises for 120ms and fades for 240ms, left to right, frame by frame', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await button(page, 'Toggle loading').click();
    await settle(page);
    const step = 10;
    const frames: number[][] = [];
    for (let time = 0; time < 1400; time += step) {
      frames.push(
        (await waveAt(page, time)).map((circle) => circle.borderAlpha + circle.shadowAlpha),
      );
    }
    for (let index = 0; index < 6; index++) {
      const lit = frames.map((frame) => frame[index]!);
      const first = lit.findIndex((value) => value > 0) * step;
      const last = lit.reduce((found, value, at) => (value > 0 ? at : found), -1) * step;
      const peak = lit.indexOf(Math.max(...lit)) * step;
      expect(first, `${index} starts`).toBeGreaterThan(index * 120);
      expect(first, `${index} starts`).toBeLessThanOrEqual(index * 120 + 2 * step);
      expect(peak, `${index} peaks`).toBe(index * 120 + 120);
      expect(last, `${index} rests`).toBeLessThan(index * 120 + 360);
      expect(last, `${index} rests`).toBeGreaterThanOrEqual(index * 120 + 300);
      // Up to the peak and down from it, with nothing on the way back.
      for (let at = 1; at < lit.length; at++) {
        const change = lit[at]! - lit[at - 1]!;
        if (at * step <= peak) expect(change).toBeGreaterThanOrEqual(-0.01);
        else expect(change).toBeLessThanOrEqual(0.01);
      }
    }
    const boxes = await waves(page).evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().x),
    );
    expect(boxes).toEqual([...boxes].sort((a, b) => a - b));
  });

  test('moves nothing, and keeps the digits', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await button(page, 'Fill').click();
    await settle(page);
    const layout = () =>
      page.evaluate(() =>
        [
          ...document.querySelectorAll('[data-otp-cell], [data-otp-digit], [data-testid=below]'),
        ].map((element) => JSON.stringify(element.getBoundingClientRect())),
      );
    const resting = await layout();
    const targets = { wave: '[data-otp-wave]', digit: digit(0), below: '[data-testid=below]' };
    await expectSmooth(
      await recordMotion(page, { targets, action: () => button(page, 'Toggle loading').click() }),
    );
    expect(await layout()).toEqual(resting);
    await expectSmooth(
      await recordMotion(page, { targets, action: () => button(page, 'Toggle loading').click() }),
    );
    await expect(waves(page)).toHaveCount(0);
    expect(await layout()).toEqual(resting);
  });

  test('fades from where it has got to when loading ends, without snapping', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await button(page, 'Toggle loading').click();
    await settle(page);
    // Ends the loading while the first circle is lit, and records every frame.
    const frames = await page.evaluate(
      () =>
        new Promise<{ color: string; shadow: string; opacity: number }[]>((resolve) => {
          const wave = document.querySelector('[data-otp-wave]')!;
          const [animation] = wave.getAnimations();
          const toggle = [...document.querySelectorAll('button')].find(
            (button) => button.textContent === 'Toggle loading',
          )!;
          const seen: { color: string; shadow: string; opacity: number }[] = [];
          let ended = false;
          const tick = () => {
            const local = Number(animation!.currentTime) % 1400;
            if (!ended && local > 90 && local < 200) {
              ended = true;
              toggle.click();
            }
            if (ended && !wave.isConnected) return resolve(seen);
            if (ended) {
              const style = getComputedStyle(wave);
              seen.push({
                color: style.borderTopColor,
                shadow: style.boxShadow,
                opacity: Number(style.opacity),
              });
            }
            requestAnimationFrame(tick);
          };
          tick();
        }),
    );
    expect(frames.length).toBeGreaterThan(3);
    // Lit when it ended, and holding that colour while it goes.
    const held = frames.slice(1);
    expect(held[0]!.color).not.toBe('rgba(0, 0, 0, 0)');
    expect(new Set(held.map((frame) => frame.color)).size).toBe(1);
    expect(new Set(held.map((frame) => frame.shadow)).size).toBe(1);
    const opacities = frames.map((frame) => frame.opacity);
    expect(opacities).toEqual([...opacities].sort((a, b) => b - a));
    expect(opacities[0]).toBeGreaterThan(0.8);
    expect(opacities.at(-1)).toBeLessThan(0.35);
    await expect(waves(page)).toHaveCount(0);
  });

  test('comes back without starting over when loading resumes halfway', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await button(page, 'Toggle loading').click();
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { wave: '[data-otp-wave]' },
        action: async () => {
          await button(page, 'Toggle loading').click();
          await page.waitForTimeout(100);
          await button(page, 'Toggle loading').click();
        },
      }),
      { allowReturn: true },
    );
    await expect(waves(page)).toHaveCount(6);
    await expect(waves(page).first()).toHaveCSS('animation-play-state', 'running');
    await expect(waves(page).first()).toHaveCSS('opacity', '1');
  });

  test('announces the start once', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await button(page, 'Toggle loading').click();
    await expect(page.getByRole('status')).toHaveText('Loading');
    await expect(page.getByRole('status')).toHaveCount(1);
    await expect(page.getByRole('group')).toHaveAttribute('aria-busy', 'true');
    await expectNoAxeViolations(page);
  });

  test('is accessible and animated in the Field that validates', async ({ page }) => {
    await openStory(page, 'forms-otpinput--in-a-field', { theme: 'dark' });
    await expect(waves(page)).toHaveCount(6);
    await expectNoAxeViolations(page);
  });
});

test.describe('right to left', () => {
  test('keeps the code left to right, at the start of the line', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion', { dir: 'rtl' });
    const x = await circles(page).evaluateAll((inputs) =>
      inputs.map((input) => input.getBoundingClientRect().x),
    );
    expect(x).toEqual([...x].sort((a, b) => a - b));
    const field = (await page.getByTestId('field').boundingBox())!;
    const row = (await page.getByRole('group').boundingBox())!;
    expect(row.x + row.width).toBeCloseTo(field.x + field.width, 0);
    await circle(page, 0).click();
    await page.keyboard.type('48');
    await page.keyboard.press('ArrowLeft');
    await expect(circle(page, 1)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(circle(page, 2)).toBeFocused();
    await button(page, 'Toggle loading').click();
    await settle(page);
    const lit = await waveAt(page, 120);
    expect(lit[0]!.shadowAlpha).toBeCloseTo(1);
    expect(lit[5]!.shadowAlpha).toBe(0);
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('keeps the wave, which only changes colour', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await button(page, 'Toggle loading').click();
    await settle(page);
    const time = () =>
      waves(page)
        .first()
        .evaluate((element) => Number(element.getAnimations()[0]!.currentTime));
    const first = await time();
    await page.waitForTimeout(200);
    expect(await time()).toBeGreaterThan(first);
    await expect(waves(page).first()).toHaveCSS('animation-name', 'lurt-otp-wave');
  });

  test('fades digits and the caret without moving them', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await circle(page, 0).click();
    await settle(page);
    await expect(caret(page).locator('span')).toHaveCSS('animation-name', 'none');
    for (const key of ['4', 'Backspace']) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { digit: digit(0) },
          action: () => page.keyboard.press(key),
        }),
        { reducedMotion: true },
      );
      await settle(page);
    }
    await expectSmooth(
      await recordMotion(page, {
        targets: { caret: '[data-otp-caret]' },
        action: () => page.keyboard.press('4'),
      }),
      { reducedMotion: true },
    );
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('keeps the edges, the error, disabled and focus', async ({ page }) => {
    await openStory(page, 'forms-otpinput--filled');
    const nth = (field: number) => circle(page, field * 6);
    const text = await systemColor(page, 'CanvasText');
    await expect(nth(0)).toHaveCSS('border-top-color', text);
    await expect(nth(0)).toHaveCSS('outline-style', 'none');
    await expect(nth(2)).toHaveCSS('outline-style', 'solid');
    await expect(nth(2)).toHaveCSS('outline-color', text);
    await expect(nth(3)).toHaveCSS('border-top-color', await systemColor(page, 'GrayText'));
    await expect(page.locator('[data-otp-separator]').first()).toHaveCSS('background-color', text);
    await tabTo(page, circle(page, 0));
    await expect(nth(0)).toHaveCSS('outline-color', await systemColor(page, 'Highlight'));
    await expectFocusVisible(circle(page, 0));
    await expect(caret(page).locator('span')).toHaveCSS(
      'background-color',
      await systemColor(page, 'Highlight'),
    );
  });

  test('shows the wave in the highlight colour, and rest as nothing', async ({ page }) => {
    await openStory(page, 'forms-otpinput--motion');
    await button(page, 'Toggle loading').click();
    await settle(page);
    const highlight = await systemColor(page, 'Highlight');
    const lit = await waveAt(page, 120);
    expect(lit[0]!.border).toBe(highlight);
    expect(lit[0]!.shadow).toContain(highlight);
    expect(lit[3]!.borderAlpha + lit[3]!.shadowAlpha).toBe(0);
    for (const circle of await waveAt(page, 1100)) {
      expect(circle.borderAlpha + circle.shadowAlpha).toBe(0);
    }
  });
});

/** Every circle is at least 24px, and its digit is in the middle of it. */
async function expectCentred(page: Page) {
  const found = await page.locator('[data-otp-cell]').evaluateAll((cells) =>
    cells.map((cell) => {
      const outer = cell.getBoundingClientRect();
      const text = cell.querySelector('[data-otp-digit] > span')?.getBoundingClientRect();
      return text
        ? [
            text.x + text.width / 2 - (outer.x + outer.width / 2),
            text.y + text.height / 2 - (outer.y + outer.height / 2),
          ]
        : [0, 0];
    }),
  );
  for (const [x, y] of found) {
    expect(Math.abs(x!)).toBeLessThan(1);
    expect(Math.abs(y!)).toBeLessThan(1);
  }
}

for (const [name, settings] of [
  ['200% zoom', emulate.zoom200],
  ['320px width', emulate.reflow],
] as const) {
  test.describe(name, () => {
    test.use(settings);

    for (const size of ['md', 'lg']) {
      test(`fits and stays big enough to press, ${size}`, async ({ page }) => {
        await openStory(page, 'forms-otpinput--playground', { args: { size } });
        await circle(page, 0).click();
        await page.keyboard.type('482913');
        await settle(page);
        await expectNoHorizontalScroll(page);
        await expectTargetSize(circles(page));
        await expectCentred(page);
      });
    }

    test('fits the verification cards', async ({ page }) => {
      await openStory(page, 'forms-otpinput--examples');
      await expectNoHorizontalScroll(page);
      await expectTargetSize(circles(page));
      await expectCentred(page);
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap goes to the first empty circle', async ({ page }) => {
    await openStory(page, 'forms-otpinput--playground');
    await circle(page, 4).tap();
    await expect(circle(page, 0)).toBeFocused();
    await page.keyboard.type('48');
    await circle(page, 5).tap();
    await expect(circle(page, 2)).toBeFocused();
    await circle(page, 0).tap();
    await expect(circle(page, 0)).toBeFocused();
    await expectTargetSize(circles(page));
  });
});

test('passes axe in every story, in both themes', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'one browser is enough for axe');
  await checkStoriesA11y(page, 'Forms/OtpInput');
});
