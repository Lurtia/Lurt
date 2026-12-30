import type { Locator, Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  openStory,
  pressTab,
  recordMotion,
  settle,
  systemColor,
  tabTo,
  test,
} from '../../../test/browser';

// Of docs/quality.md, a checkbox has no popup (focus placement, return, Escape),
// no arrow keys or directional icons (a tick is not mirrored), no status
// message, loading state or swipe.
const themes = ['light', 'dark'] as const;
const box = '[role=checkbox]';
type Value = 'off' | 'on' | 'indeterminate';
const values = ['off', 'on', 'indeterminate'] as const;

/** A button of the Motion story, which sets the value from outside. */
const set = (page: Page, value: Value | 'disabled') =>
  page.getByRole('button', {
    name: value === 'disabled' ? 'Toggle disabled' : `Set ${value}`,
    exact: true,
  });

/** What a checkbox shows in one frame, as numbers. */
type Paint = Record<string, number>;

/**
 * recordMotion only measures geometry and opacity, so this reads the rest of a
 * checkbox on every frame of its clock: the colours, the focus ring and how much
 * of each stroke is inked. It also checks that nothing moves or resizes.
 */
async function film(
  page: Page,
  action: () => Promise<unknown>,
  { selector = box, targets = {} as Record<string, string> } = {},
) {
  const read = (element: string) =>
    page.evaluate(
      (css) => (window as unknown as { __paint(css: string): Paint }).__paint(css),
      element,
    );

  await page.evaluate(() => {
    const numbers = (value: string) => (value.match(/[\d.]+/g) ?? []).map(Number);
    (window as unknown as { __paint(css: string): Paint }).__paint = (css) => {
      const control = document.querySelector(css)!;
      const style = getComputedStyle(control);
      const [bgR = 0, bgG = 0, bgB = 0] = numbers(style.backgroundColor);
      const [lineR = 0, lineG = 0, lineB = 0] = numbers(style.borderTopColor);
      const label = control.parentElement?.querySelector('[id$=label]');
      const paint: Paint = {
        bgR,
        bgG,
        bgB,
        lineR,
        lineG,
        lineB,
        labelR: label ? numbers(getComputedStyle(label).color)[0]! : 0,
        // The widest spread of the box shadow: the focus ring.
        ring: Math.max(
          0,
          ...[...style.boxShadow.matchAll(/0px 0px 0px ([\d.]+)px/g)].map((match) => +match[1]!),
        ),
        tick: 0,
        dash: 0,
        tickDrawn: 0,
        dashDrawn: 0,
      };
      const mark = control.firstElementChild;
      [...(mark?.children ?? [])].forEach((stroke, index) => {
        const name = index === 0 ? 'tick' : 'dash';
        const opacity =
          Number(getComputedStyle(mark!).opacity) * Number(getComputedStyle(stroke).opacity);
        const offset = parseFloat(getComputedStyle(stroke.querySelector('path')!).strokeDashoffset);
        const drawn = Math.min(Math.max(1 - offset, 0), 1);
        paint[`${name}Drawn`] = opacity > 0 ? drawn : 0;
        paint[name] = opacity * drawn;
      });
      return paint;
    };
  });

  const recording = await recordMotion(page, {
    targets: { box: selector, ...targets },
    action: async () => {
      // Started after the recorder, so each frame is read once it has moved on.
      await page.evaluate((css) => {
        const frames: Paint[] = [];
        const state = window as unknown as { __frames?: Paint[]; __paint(css: string): Paint };
        state.__frames = frames;
        const tick = () => {
          if (state.__frames !== frames) return;
          frames.push(state.__paint(css));
          requestAnimationFrame(tick);
        };
        tick();
      }, selector);
      await action();
    },
  });
  const frames = await page.evaluate(() => {
    const state = window as unknown as { __frames?: Paint[] };
    const taken = state.__frames!;
    delete state.__frames;
    return taken;
  });
  // The box keeps its place and size whatever is inside it.
  await expectSmooth(recording, { properties: ['x', 'y', 'width', 'height'] });
  await settle(page);
  return { frames, settled: await read(selector), recording };
}

/**
 * Every value that changes does so over several frames, none of which covers a
 * large part of the way, and the last frame is the settled one.
 */
function expectGradual(
  { frames, settled }: { frames: Paint[]; settled: Paint },
  { still = [] as string[] } = {},
) {
  for (const name of Object.keys(settled)) {
    const values = frames.map((frame) => frame[name]!);
    const range = Math.max(...values) - Math.min(...values);
    expect.soft(values.at(-1), `${name} in the last frame`).toBeCloseTo(settled[name]!, 1);
    // A few colour levels are rounding. A stroke turned back when barely begun
    // is gone in a frame or two, as CSS shortens a reversed transition to the
    // part it had done; a stub under a sixth of the mark is not a jump.
    const noise = /[RGB]$/.test(name) ? 8 : /^(tick|dash)/.test(name) ? 0.15 : 0.05;
    if (range < noise || still.includes(name)) continue;
    const steps = values.slice(1).map((value, index) => Math.abs(value - values[index]!));
    expect.soft(Math.max(...steps) / range, `${name} jumps`).toBeLessThan(0.35);
    expect.soft(new Set(values).size, `${name} has too few frames`).toBeGreaterThan(4);
  }
}

test.describe('motion', () => {
  const changes = [
    ['off', 'on'],
    ['on', 'indeterminate'],
    ['indeterminate', 'off'],
    ['off', 'indeterminate'],
    ['indeterminate', 'on'],
    ['on', 'off'],
  ] as const;

  test('every change of value is gradual, down to the last frame', async ({ page }) => {
    await openStory(page, 'forms-checkbox--motion', { args: { size: 'md' } });
    for (const [from, to] of changes) {
      await test.step(`${from} to ${to}`, async () => {
        const run = await film(page, () => set(page, to).click(), {
          targets: { row: 'label:has([role=checkbox])' },
        });
        expectGradual(run);
        expect(run.settled.tick! > 0.99).toBe(to === 'on');
        expect(run.settled.dash! > 0.99).toBe(to === 'indeterminate');
      });
    }
  });

  test('the mark draws itself in and retracts', async ({ page }) => {
    await openStory(page, 'forms-checkbox--motion', { args: { size: 'md' } });
    for (const to of ['on', 'off'] as const) {
      const { frames } = await film(page, () => set(page, to).click());
      const drawn = frames.map((frame) => frame.tickDrawn!).filter((value) => value > 0);
      expect(new Set(drawn).size, to).toBeGreaterThan(10);
      // One way only: a pen does not go back.
      const sign = to === 'on' ? 1 : -1;
      for (const [index, value] of drawn.slice(1).entries()) {
        expect(sign * (value - drawn[index]!), to).toBeGreaterThanOrEqual(-0.001);
      }
    }
  });

  // Counted in the recorder's frames, at a quarter speed, and pressed from inside
  // the page: a pause by the clock lands elsewhere on a busy machine.
  for (const [frames, ms] of [
    [12, 50],
    [36, 150],
  ] as const) {
    test(`turns back ${ms}ms into a change without a jump`, async ({ page }) => {
      await openStory(page, 'forms-checkbox--motion', { args: { size: 'md' } });
      for (const [from, to] of [
        ['off', 'on'],
        ['on', 'off'],
        ['on', 'indeterminate'],
        ['indeterminate', 'off'],
      ] as const) {
        await set(page, from).click();
        await settle(page);
        const back = await set(page, from).elementHandle();
        const run = await film(page, () =>
          set(page, to).evaluate(
            (first, [second, count]) =>
              new Promise<void>((done) => {
                let left = count;
                const tick = () => {
                  if (--left > 0) return void requestAnimationFrame(tick);
                  (second as HTMLElement).click();
                  done();
                };
                (first as HTMLElement).click();
                requestAnimationFrame(tick);
              }),
            [back!, frames] as const,
          ),
        );
        await test.step(`${from}, ${to}, ${from}`, async () => expectGradual(run));
      }
    });
  }

  test('takes rapid toggling', async ({ page }) => {
    await openStory(page, 'forms-checkbox--motion', { args: { size: 'md' } });
    const control = page.getByRole('checkbox');
    const run = await film(page, async () => {
      for (let index = 0; index < 9; index++) {
        await control.press('Space');
        await page.waitForTimeout(60);
      }
    });
    expectGradual(run);
    await expect(control).toHaveAttribute('aria-checked', 'true');
    expect(run.settled).toMatchObject({ tick: 1, dash: 0 });
  });

  test('hover, press and release change gradually', async ({ page }) => {
    await openStory(page, 'forms-checkbox--playground', { args: { size: 'md' } });
    const control = page.getByRole('checkbox');
    // Unchecked and then checked.
    for (const checked of ['false', 'true']) {
      await expect(control).toHaveAttribute('aria-checked', checked);
      expectGradual(await film(page, () => control.hover()));
      expectGradual(await film(page, () => page.mouse.down()));
      expectGradual(await film(page, () => page.mouse.up()));
      expectGradual(await film(page, () => page.mouse.move(600, 400)));
    }
  });

  test('the focus ring comes and goes gradually', async ({ page }) => {
    await openStory(page, 'forms-checkbox--playground');
    const shown = await film(page, () => pressTab(page));
    expect(shown.settled.ring).toBe(4);
    expectGradual(shown);
    expectGradual(await film(page, () => page.getByRole('checkbox').blur()));
  });

  test('disabling and enabling is gradual', async ({ page }) => {
    await openStory(page, 'forms-checkbox--motion', { args: { size: 'md' } });
    for (const value of values) {
      await set(page, value).click();
      await settle(page);
      for (const state of ['disabled', 'enabled']) {
        const run = await film(page, () => set(page, 'disabled').click());
        await test.step(`${value}, ${state}`, async () => expectGradual(run));
      }
    }
  });

  test('a fieldset disables and enables its boxes gradually', async ({ page }) => {
    await openStory(page, 'forms-checkbox--fieldset');
    for (const name of ['Enable', 'Disable']) {
      expectGradual(await film(page, () => page.getByRole('button', { name }).click()));
    }
  });

  for (const motion of ['full', 'reduced'] as const) {
    test(`a description comes, changes and goes gradually, ${motion} motion`, async ({ page }) => {
      const reducedMotion = motion === 'reduced';
      await openStory(page, 'forms-checkbox--changing-text', { reducedMotion });
      const next = page.getByRole('button', { name: 'Next text' });
      const control = page.getByRole('checkbox');
      for (const text of [
        'Only for mentions.',
        'Every message, in every channel you follow.',
        '',
      ]) {
        const run = await recordMotion(page, {
          targets: { button: 'button[type=button]', box },
          action: () => next.click(),
        });
        // Reduced motion changes the height at once; only the text fades.
        if (!reducedMotion) await expectSmooth(run);
        await expect(control).toHaveAccessibleDescription(text);
      }
    });
  }

  test('a leaving description keeps its wrapping while it fades', async ({ page }) => {
    await openStory(page, 'forms-checkbox--changing-text');
    const next = page.getByRole('button', { name: 'Next text' });
    await next.click();
    await next.click();
    const long = page.getByText('Every message, in every channel you follow.');
    await settle(page);
    const before = (await long.boundingBox())!;
    // Holds the fade, so that the text can be measured on its way out.
    await page.addStyleTag({
      content: '[inert] { transition-duration: 30s !important; }',
    });
    await next.click();
    await expect(long.locator('xpath=..')).toHaveAttribute('inert', '');
    const leaving = (await long.boundingBox())!;
    expect(leaving.width).toBeCloseTo(before.width, 0);
    expect(leaving.height).toBeCloseTo(before.height, 0);
  });

  test('the box of a multiple select draws and retracts its mark', async ({ page }) => {
    await openStory(page, 'forms-select--menu-types');
    await page.getByRole('combobox').last().click();
    const option = page.getByRole('option').first();
    await option.waitFor();
    await settle(page);
    const selector = '[role=option] > [aria-hidden]:is([data-checked], [data-unchecked])';
    for (const selected of ['toggled', 'toggled back']) {
      const run = await film(page, () => option.click(), { selector });
      await test.step(selected, async () => expectGradual(run));
    }
  });

  test('nothing animates when the page first shows a value', async ({ page }) => {
    await openStory(page, 'forms-checkbox--without-text');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('the mark fades whole, without drawing', async ({ page }) => {
      await openStory(page, 'forms-checkbox--motion', { args: { size: 'md' } });
      for (const [from, to] of changes) {
        await test.step(`${from} to ${to}`, async () => {
          const run = await film(page, () => set(page, to).click());
          await expectSmooth(run.recording, { reducedMotion: true });
          expectGradual(run, { still: ['tickDrawn', 'dashDrawn'] });
          for (const frame of run.frames) {
            expect([0, 1]).toContain(frame.tickDrawn);
            expect([0, 1]).toContain(frame.dashDrawn);
          }
        });
      }
    });
  });
});

test.describe('keyboard and focus', () => {
  for (const theme of themes) {
    test(`shows focus on every value and size, ${theme}`, async ({ page }) => {
      for (const size of ['sm', 'md']) {
        await openStory(page, 'forms-checkbox--motion', { theme, args: { size } });
        const control = page.getByRole('checkbox');
        for (const value of values) {
          await set(page, value).click();
          await tabTo(page, control);
          await settle(page);
          await expectFocusVisible(control);
        }
      }
    });
  }

  test('a click leaves no focus ring, on the box or on its text', async ({ page }) => {
    await openStory(page, 'forms-checkbox--playground');
    const control = page.getByRole('checkbox');
    for (const target of [control, page.getByText('Checkbox label')]) {
      await target.click();
      await expect(control).toBeFocused();
      expect(await control.evaluate((element) => element.matches(':focus-visible'))).toBe(false);
    }
  });

  test('Space toggles without scrolling; Enter submits the form instead', async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 120 });
    await openStory(page, 'forms-checkbox--form');
    const terms = page.getByRole('checkbox', { name: 'I accept the terms' });
    await tabTo(page, terms);
    const scrolled = () => page.evaluate(() => window.scrollY);
    const before = await scrolled();
    await page.keyboard.press('Space');
    await expect(terms).toBeChecked();
    expect(await scrolled()).toBe(before);

    await page.keyboard.press('Enter');
    await expect(terms).toBeChecked();
    await expect(page.locator('output')).toHaveText('terms=on&news=on');
  });
});

test.describe('forms', () => {
  // The browser's own name, not the one a test library works out.
  test('a label of yours names a box with only a description', async ({ page }) => {
    await openStory(page, 'forms-checkbox--own-label');
    const control = page.getByRole('checkbox');
    await expect(control).toHaveAccessibleName('Accept the terms');
    await expect(control).toHaveAccessibleDescription('Version 2, changed in May.');
    await page.getByText('Version 2, changed in May.').click();
    await expect(control).toBeChecked();
    expect(await control.evaluate((element) => element.matches(':focus-visible'))).toBe(false);
    await page.getByText('Accept the terms').click();
    await expect(control).not.toBeChecked();
  });

  test('a disabled fieldset keeps its boxes from being changed', async ({ page }) => {
    await openStory(page, 'forms-checkbox--fieldset');
    const push = page.getByRole('checkbox', { name: 'Push' });
    await expect(push).toBeDisabled();
    await push.click({ force: true });
    await page.getByText('Push').click({ force: true });
    await push.focus();
    await page.keyboard.press('Space');
    await expect(push).not.toBeChecked();

    await page.getByRole('button', { name: 'Enable' }).click();
    await expect(push).toBeEnabled();
    await push.click();
    await expect(push).toBeChecked();
  });

  test('required blocks the form and reset restores both boxes', async ({ page }) => {
    await openStory(page, 'forms-checkbox--form');
    const terms = page.getByRole('checkbox', { name: 'I accept the terms' });
    const news = page.getByRole('checkbox', { name: 'Send me the newsletter' });
    const inputs = () =>
      page
        .locator('input[type=checkbox]')
        .evaluateAll((all) => (all as HTMLInputElement[]).map((input) => input.checked));

    await page.getByRole('button', { name: 'Send' }).click();
    await expect(terms).toBeFocused();
    await expect(page.locator('output')).toBeEmpty();
    // Firefox shows its message over the box below; the keyboard passes it by.
    await terms.press('Space');
    await news.press('Space');
    await expect(terms).toBeChecked();
    await expect(news).not.toBeChecked();

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(terms).not.toBeChecked();
    await expect(news).toBeChecked();
    expect(await inputs()).toEqual([false, true]);

    // What the form sends is what the boxes show.
    await terms.press('Space');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.locator('output')).toHaveText('terms=on&news=on');
  });
});

/** WCAG relative contrast of two computed `rgb()` colours. */
function contrast(first: string, second: string) {
  const luminance = (color: string) => {
    const [r, g, b] = (color.match(/[\d.]+/g) ?? []).slice(0, 3).map((part) => {
      const value = Number(part) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const [low, high] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (high! + 0.05) / (low! + 0.05);
}

const colors = (locator: Locator) =>
  locator.evaluate((element) => {
    const style = getComputedStyle(element);
    let surface = 'rgba(0, 0, 0, 0)';
    for (let node = element.parentElement; node; node = node.parentElement) {
      surface = getComputedStyle(node).backgroundColor;
      if (!surface.endsWith(', 0)')) break;
    }
    return {
      surface,
      line: style.borderTopColor,
      fill: style.backgroundColor,
      mark: style.color,
      ring: /rgb\([^)]*\) 0px 0px 0px 4px/.exec(style.boxShadow)?.[0] ?? '',
    };
  });

test.describe('contrast', () => {
  for (const theme of themes) {
    test(`edges, fills, marks and the ring reach 3:1, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-checkbox--motion', { theme });
      const control = page.getByRole('checkbox');
      const resting = await colors(control);
      expect(contrast(resting.line, resting.surface), 'unchecked edge').toBeGreaterThan(3);

      for (const value of ['on', 'indeterminate'] as const) {
        await set(page, value).click();
        await page.mouse.move(600, 400);
        await settle(page);
        const filled = await colors(control);
        expect(contrast(filled.fill, filled.surface), `${value} fill`).toBeGreaterThan(3);
        expect(contrast(filled.mark, filled.fill), `${value} mark`).toBeGreaterThan(3);
        await control.hover();
        await settle(page);
        const hovered = await colors(control);
        expect(contrast(hovered.mark, hovered.fill), `${value} mark, hover`).toBeGreaterThan(3);
      }

      // Tab goes on from the last button clicked and comes round to the box.
      await set(page, 'indeterminate').click();
      await tabTo(page, control);
      await settle(page);
      const focused = await colors(control);
      expect(contrast(focused.ring, focused.surface), 'focus ring').toBeGreaterThan(3);
    });

    test(`the form after a failed send is accessible, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-checkbox--form', { theme });
      await page.getByRole('button', { name: 'Send' }).click();
      await expectNoAxeViolations(page);
    });
  }
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test.use(emulate.forcedColors);

  test('each value looks different, and the mark is not lost', async ({ page }) => {
    await openStory(page, 'forms-checkbox--motion', { forcedColors: true });
    const control = page.getByRole('checkbox');
    const shots: Buffer[] = [];
    const edges: string[] = [];
    for (const value of values) {
      await set(page, value).click();
      await settle(page);
      shots.push(await control.screenshot());
      // System colours, whose contrast is the user's own choice.
      const painted = await colors(control);
      edges.push(painted.line);
      expect(painted.line, `${value} edge`).not.toBe(painted.fill);
      expect(painted.mark, `${value} mark`).not.toBe(painted.fill);
    }
    expect(new Set(shots.map((shot) => shot.toString('base64'))).size).toBe(3);
    // Checked and mixed take the highlight colour.
    expect(edges[1]).not.toBe(edges[0]);
    expect(edges[2]).toBe(edges[1]);
  });

  test('a box has one edge at rest, and focus adds a ring without a flash', async ({ page }) => {
    await openStory(page, 'forms-checkbox--motion', { forcedColors: true });
    const control = page.getByRole('checkbox');
    const canvas = await systemColor(page, 'Canvas');
    const highlight = await systemColor(page, 'Highlight');
    const ring = () =>
      control.evaluate((element) => {
        const style = getComputedStyle(element);
        return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`;
      });

    for (const value of values) {
      await set(page, value).click();
      await settle(page);
      expect(await ring(), value).toBe(`solid 4px ${canvas}`);
    }

    await tabTo(page, control);
    await expectFocusVisible(control);
    await expect.poll(ring).toBe(`solid 4px ${highlight}`);

    // On every frame, leaving and coming back.
    for (const move of ['blur', 'focus'] as const) {
      const colors = await control.evaluate(async (element, method) => {
        const seen = new Set<string>();
        (element as HTMLElement)[method]();
        const start = performance.now();
        while (performance.now() - start < 400) {
          seen.add(getComputedStyle(element).outlineColor);
          await new Promise(requestAnimationFrame);
        }
        return [...seen];
      }, move);
      expect(colors, move).toEqual([move === 'blur' ? canvas : highlight]);
    }
  });

  test('the box of a multiple select has one edge too', async ({ page }) => {
    await openStory(page, 'forms-select--menu-types', { forcedColors: true });
    await page.getByRole('combobox').last().click();
    const boxes = page.locator('[role=option] > [aria-hidden]');
    await boxes.first().waitFor();
    await settle(page);
    await expect(boxes.first()).toHaveCSS('outline-color', await systemColor(page, 'Canvas'));
  });

  test('a disabled box and its text are told apart', async ({ page }) => {
    await openStory(page, 'forms-checkbox--motion', { forcedColors: true });
    const control = page.getByRole('checkbox');
    const paint = () =>
      control.evaluate((element) => {
        const label = element.parentElement!.querySelector('[id$=label]')!;
        return [
          getComputedStyle(element).borderTopColor,
          getComputedStyle(element).color,
          getComputedStyle(label).color,
        ];
      });
    for (const value of ['off', 'on'] as const) {
      await set(page, value).click();
      await settle(page);
      const enabled = await paint();
      await set(page, 'disabled').click();
      await settle(page);
      for (const [index, color] of (await paint()).entries()) {
        expect(color, `${value}, part ${index}`).not.toBe(enabled[index]);
      }
      await set(page, 'disabled').click();
    }
  });
});

test.describe('layout', () => {
  test('right to left puts the box on the right and keeps the tick', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openStory(page, 'forms-checkbox--motion', { dir });
      await set(page, 'on').click();
      await settle(page);
      const control = (await page.getByRole('checkbox').boundingBox())!;
      const label = (await page.getByText('Watch the mark').boundingBox())!;
      expect(control.x > label.x).toBe(dir === 'rtl');
      await expect(page.locator(`${box} path`).first()).toHaveAttribute('d', 'M4 12l5 5L20 6');
      await expect(page.locator(`${box} svg`).first()).toHaveCSS('transform', 'none');
    }
  });

  for (const [name, setting] of [
    ['320px', emulate.reflow],
    ['200% zoom', emulate.zoom200],
  ] as const) {
    test.describe(name, () => {
      test.use(setting);

      for (const dir of ['ltr', 'rtl'] as const) {
        test(`long text wraps and the box keeps its size, ${dir}`, async ({ page }) => {
          await openStory(page, 'forms-checkbox--long-content', { dir });
          await expectNoHorizontalScroll(page);
          for (const control of await page.getByRole('checkbox').all()) {
            expect(await control.boundingBox()).toMatchObject({ width: 20, height: 20 });
          }
          await openStory(page, 'forms-checkbox--examples', { dir });
          await expectNoHorizontalScroll(page);
        });
      }
    });
  }
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap on the box or its text toggles once', async ({ page }) => {
    await openStory(page, 'forms-checkbox--playground', { args: { description: 'More text' } });
    const control = page.getByRole('checkbox');
    await control.tap();
    await expect(control).toBeChecked();
    await page.getByText('Checkbox label').tap();
    await expect(control).not.toBeChecked();
    await page.getByText('More text').tap();
    await expect(control).toBeChecked();
  });

  test('a box without text is a 24px target', async ({ page }) => {
    await openStory(page, 'forms-checkbox--without-text');
    for (const control of await page.getByRole('checkbox').all()) {
      const { x, y, width, height } = (await control.boundingBox())!;
      const center = { x: x + width / 2, y: y + height / 2 };
      for (const [dx, dy] of [
        [-11.5, 0],
        [11.5, 0],
        [0, -11.5],
        [0, 11.5],
      ] as const) {
        const hit = await control.evaluate(
          (element, point) => document.elementFromPoint(point.x, point.y) === element,
          { x: center.x + dx, y: center.y + dy },
        );
        expect(hit, `${dx}, ${dy} from the middle`).toBe(true);
      }
      // The last one is mixed, and stays so whatever is tapped.
      const before = await control.getAttribute('aria-checked');
      if (before === 'mixed') continue;
      await page.touchscreen.tap(center.x + 11, center.y);
      await expect(control).not.toHaveAttribute('aria-checked', before!);
    }
  });
});

test.describe('invalid', () => {
  const danger = (page: Page) =>
    page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('span'));
      probe.style.color = 'var(--lurt-danger)';
      const { color } = getComputedStyle(probe);
      probe.remove();
      return color;
    });
  const toggle = (page: Page) => page.getByRole('button', { name: 'Toggle invalid' });

  for (const theme of themes) {
    test(`turns red and back gradually, off and on, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-checkbox--invalid', { theme, args: { size: 'md' } });
      const control = page.getByRole('checkbox');
      const red = await danger(page);
      for (const on of [false, true]) {
        await expect(control).toBeChecked({ checked: on });
        // The colours of the theme are still arriving as the page does.
        await settle(page);
        const rest = await control.evaluate((node) => getComputedStyle(node).borderTopColor);
        expectGradual(await film(page, () => toggle(page).click()));
        await expect(control).toHaveCSS('border-top-color', red);
        // Off it is an edge; on it is the whole box.
        if (on) await expect(control).toHaveCSS('background-color', red);
        else await expect(control).not.toHaveCSS('background-color', red);
        await expectNoAxeViolations(page);
        await control.hover();
        await settle(page);
        await expect(control).not.toHaveCSS('border-top-color', rest);
        await page.mouse.move(600, 500);
        await settle(page);
        expectGradual(await film(page, () => toggle(page).click()));
        await expect(control).toHaveCSS('border-top-color', rest);
        await page.getByRole('button', { name: 'Flip' }).click();
        await settle(page);
      }
    });
  }

  test('is red after a form is sent without it, and not once it is checked', async ({ page }) => {
    await openStory(page, 'forms-checkbox--required');
    const control = page.getByRole('checkbox');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(control).toHaveCSS('border-top-color', await danger(page));
    await control.click();
    await expect(control).not.toHaveAttribute('aria-invalid');
  });

  test.describe('forced colours', () => {
    test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
    test.use(emulate.forcedColors);

    test('has a heavier edge, off and on', async ({ page }) => {
      await openStory(page, 'forms-checkbox--invalid', { forcedColors: true });
      const control = page.getByRole('checkbox');
      for (const on of [false, true]) {
        await expect(control).toBeChecked({ checked: on });
        await settle(page);
        const width = () =>
          control.evaluate((node) => parseFloat(getComputedStyle(node).borderTopWidth));
        const rest = await width();
        await toggle(page).click();
        await expect.poll(width).toBeGreaterThan(rest + 1);
        await toggle(page).click();
        await expect.poll(width).toBe(rest);
        await page.getByRole('button', { name: 'Flip' }).click();
      }
    });
  });
});
