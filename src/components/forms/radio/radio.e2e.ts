import type { Locator, Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusVisible,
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
  type StoryOptions,
} from '../../../test/browser';

const themes = ['light', 'dark'] as const;
const names = ['free', 'pro', 'team'] as const;

const item = (index: number) => `[role=radiogroup] > label:nth-of-type(${index + 1}) [role=radio]`;
const targets = Object.fromEntries(
  names.flatMap((name, index) => [
    [name, item(index)],
    [`${name}Dot`, `${item(index)} > span`],
  ]),
);

// A change of mind halfway goes back the way it came, on purpose. Jumps, a
// wrong last frame and anything appearing or vanishing at once still fail.
const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward', 'flicker', 'missing'] };

const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });

/**
 * Storybook adds the theme's class after the story has rendered, which fades the
 * colours over: wait for that to end.
 */
async function openThemed(
  page: Page,
  id: string,
  options: StoryOptions & { theme: (typeof themes)[number] },
) {
  await openStory(page, id, options);
  await expect(page.locator('html')).toHaveClass(new RegExp(options.theme));
  await settle(page);
}

/** A dot grows and shrinks about one point. */
function expectCentred(recording: Recording) {
  for (const name of names) {
    const centres = recording.frames.flatMap(({ targets }) => {
      const dot = targets[`${name}Dot`];
      return dot ? [[dot.x + dot.width / 2, dot.y + dot.height / 2]] : [];
    });
    for (const [x, y] of centres) {
      expect(Math.abs(x! - centres[0]![0]!), `${name} dot, x`).toBeLessThan(0.1);
      expect(Math.abs(y! - centres[0]![1]!), `${name} dot, y`).toBeLessThan(0.1);
    }
  }
}

async function record(page: Page, action: () => Promise<unknown>, options?: AnalyzeOptions) {
  const recording = await recordMotion(page, { targets, action });
  // A dot that is not part of this change is never there.
  await expectSmooth(recording, { ...options, ignore: ['missing', ...(options?.ignore ?? [])] });
  expectCentred(recording);
  return recording;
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

/** Slow enough that a colour shows its steps on a busy machine. */
const slowColours = (page: Page) =>
  page.evaluate(() => {
    for (const name of ['instant', 'quick']) {
      document.documentElement.style.setProperty(`--lurt-duration-${name}`, '400ms');
    }
  });

function expectGradual(frames: string[][], properties: string[], label: string) {
  let changed = 0;
  for (const [index, property] of properties.entries()) {
    const values = frames.map((frame) => frame[index]);
    if (values[0] === values.at(-1)) continue;
    changed++;
    expect(new Set(values).size, `${property} ${label}`).toBeGreaterThan(4);
  }
  expect(changed, `nothing changed ${label}`).toBeGreaterThan(0);
}

test.describe('motion', () => {
  test('nothing animates as the page loads', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--motion');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await expect(page.locator(targets.proDot!)).toHaveCSS('opacity', '1');
  });

  test('picking by pointer, keyboard and code is smooth', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--motion');
    await record(page, () => radio(page, 'Free').click());
    await record(page, () => page.getByText('Unlimited projects.').click());
    await record(page, () => page.keyboard.press('ArrowDown'));
    await record(page, () => page.keyboard.press('ArrowDown'));
    await record(page, () => page.getByRole('button', { name: 'Pick Team' }).click());
    await expect(radio(page, 'Team')).toBeChecked();
  });

  test('is smooth at the real speed', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--motion');
    const recording = await recordMotion(page, {
      targets,
      slowDown: 1,
      action: () => radio(page, 'Free').click(),
    });
    await expectSmooth(recording, { ignore: ['missing'] });
  });

  test('reverses halfway and takes rapid toggling', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--motion');
    for (const [times, pause] of [
      [2, 200],
      [7, 60],
      [8, 20],
    ] as const) {
      await record(
        page,
        async () => {
          for (let index = 0; index < times; index++) {
            await radio(page, index % 2 ? 'Pro' : 'Free').click();
            await page.waitForTimeout(pause);
          }
        },
        reversed,
      );
      await settle(page);
      // One dot, on the checked radio, whole.
      await expect(page.locator('[role=radio] > span')).toHaveCount(1);
      await expect(page.locator('[role=radio][aria-checked=true] > span')).toHaveCSS(
        'opacity',
        '1',
      );
    }
  });

  test('a held arrow key keeps up', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--motion');
    await tabTo(page, radio(page, 'Pro'));
    await record(
      page,
      async () => {
        for (let index = 0; index < 9; index++) {
          await page.keyboard.press('ArrowDown');
          await page.waitForTimeout(30);
        }
      },
      reversed,
    );
    await settle(page);
    await expect(radio(page, 'Pro')).toBeChecked();
    await expect(page.locator('[role=radio] > span')).toHaveCount(1);
  });

  const properties = ['background-color', 'border-top-color', 'box-shadow'];

  for (const theme of themes) {
    test(`hover, checking and focus change gradually, ${theme}`, async ({ page }) => {
      await openThemed(page, 'forms-radiogroup--motion', { theme });
      await slowColours(page);
      const free = radio(page, 'Free');
      const steps = {
        hover: () => free.hover(),
        unhover: () => page.mouse.move(600, 500),
        check: () => free.evaluate((node: HTMLElement) => node.click()),
        uncheck: () => radio(page, 'Pro').evaluate((node: HTMLElement) => node.click()),
      };
      for (const [name, action] of Object.entries(steps)) {
        expectGradual(await framesOf(free, properties, action), properties, name);
        await settle(page);
      }
      const focus = await framesOf(radio(page, 'Pro'), properties, () =>
        tabTo(page, radio(page, 'Pro')),
      );
      expectGradual(focus, properties, 'focus');
    });
  }

  test('disabling and enabling fade the circles and the text', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--motion');
    await slowColours(page);
    const toggle = page.getByRole('button', { name: 'Toggle disabled' });
    for (const element of [radio(page, 'Free'), radio(page, 'Pro')]) {
      for (const label of ['disabling', 'enabling']) {
        const frames = await framesOf(element, properties, () => toggle.click());
        expectGradual(frames, properties, label);
        await settle(page);
      }
    }
    const text = page.getByText('Pro', { exact: true });
    expectGradual(await framesOf(text, ['color'], () => toggle.click()), ['color'], 'text');
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('the dot fades without growing', async ({ page }) => {
      await openStory(page, 'forms-radiogroup--motion');
      for (const name of ['Free', 'Pro', 'Team']) {
        const recording = await record(page, () => radio(page, name).click(), {
          reducedMotion: true,
        });
        const widths = recording.frames.flatMap((frame) => {
          const dot = frame.targets[`${name.toLowerCase()}Dot`];
          return dot ? [dot.width] : [];
        });
        expect(new Set(widths)).toEqual(new Set([8]));
        const opacities = recording.frames.map(
          (frame) => frame.targets[`${name.toLowerCase()}Dot`]?.opacity,
        );
        expect(new Set(opacities).size, 'the fade stays').toBeGreaterThan(4);
      }
    });
  });
});

test.describe('keyboard and focus', () => {
  test('is one Tab stop, on the checked radio', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--motion');
    await pressTab(page);
    await expect(radio(page, 'Pro')).toBeFocused();
    await pressTab(page);
    await expect(page.getByRole('button', { name: 'Pick Team' })).toBeFocused();
    await pressTab(page, { shift: true });
    await expect(radio(page, 'Pro')).toBeFocused();
  });

  test('arrows, Home and End move and pick, wrapping round', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--playground');
    await tabTo(page, radio(page, 'Pro'));
    for (const [key, name] of [
      ['ArrowDown', 'Team'],
      ['ArrowDown', 'Free'],
      ['ArrowUp', 'Team'],
      ['ArrowRight', 'Free'],
      ['ArrowLeft', 'Team'],
      ['Home', 'Free'],
      ['End', 'Team'],
    ] as const) {
      await page.keyboard.press(key);
      await expect(radio(page, name), key).toBeFocused();
      await expect(radio(page, name), key).toBeChecked();
    }
    await page.keyboard.press('Enter');
    await expect(radio(page, 'Team')).toBeChecked();
  });

  test('Home and End do not scroll the page', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 120 });
    await openStory(page, 'forms-radiogroup--playground');
    await tabTo(page, radio(page, 'Pro'));
    // From the far end of the page, with the key's radio already focused: only
    // the browser's own scrolling could move it.
    for (const [key, name, from] of [
      ['End', 'Team', 0],
      ['Home', 'Free', 10_000],
    ] as const) {
      await page.keyboard.press(key);
      await expect(radio(page, name)).toBeFocused();
      await settle(page);
      const before = await page.evaluate((y) => {
        window.scrollTo(0, y);
        return window.scrollY;
      }, from);
      await page.keyboard.press(key);
      // Time for a scroll the key would start.
      await page.waitForTimeout(500);
      expect(await page.evaluate(() => window.scrollY), key).toBe(before);
    }
  });

  test('Home and End pass over hidden radios, as the arrows do', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--playground');
    await tabTo(page, radio(page, 'Pro'));
    // As a responsive class would.
    for (const name of ['Free', 'Team']) {
      await radio(page, name).evaluate((node) => (node.closest('label')!.style.display = 'none'));
    }
    for (const key of ['End', 'Home', 'ArrowDown']) {
      await page.keyboard.press(key);
      await expect(radio(page, 'Pro'), key).toBeFocused();
      await expect(radio(page, 'Pro'), key).toBeChecked();
    }
  });

  test('Space picks the first radio of a group with none', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--form');
    await tabTo(page, radio(page, 'Free'));
    await expect(radio(page, 'Free')).not.toBeChecked();
    await page.keyboard.press('Space');
    await expect(radio(page, 'Free')).toBeChecked();
  });

  test('skips what is disabled', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--disabled');
    const group = page.getByRole('radiogroup', { name: 'One option unavailable' });
    const inGroup = (name: string) => group.getByRole('radio', { name });
    await tabTo(page, inGroup('Free'));
    await page.keyboard.press('ArrowDown');
    await expect(inGroup('Team')).toBeChecked();
    await page.keyboard.press('ArrowUp');
    await expect(inGroup('Free')).toBeChecked();
    // The whole disabled group is not a stop at all.
    await pressTab(page);
    expect(
      await page.evaluate(() => document.activeElement?.getAttribute('role') ?? 'none'),
    ).not.toBe('radio');
  });

  for (const theme of themes) {
    test(`shows focus, ${theme}`, async ({ page }) => {
      for (const name of ['Pro', 'Team']) {
        await openThemed(page, 'forms-radiogroup--playground', { theme });
        await tabTo(page, radio(page, 'Pro'));
        if (name === 'Team') await page.keyboard.press('ArrowDown');
        await settle(page);
        await expectFocusVisible(radio(page, name));
      }
    });
  }

  test('a click on the text picks without a focus ring', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--playground');
    await page.getByText('Shared billing and roles.').click();
    await expect(radio(page, 'Team')).toBeChecked();
    await expect(radio(page, 'Team')).toBeFocused();
    expect(await radio(page, 'Team').evaluate((node) => node.matches(':focus-visible'))).toBe(
      false,
    );
  });

  test('arrows are mirrored right to left', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--playground', { dir: 'rtl' });
    await tabTo(page, radio(page, 'Pro'));
    await page.keyboard.press('ArrowLeft');
    await expect(radio(page, 'Team')).toBeChecked();
    await page.keyboard.press('ArrowRight');
    await expect(radio(page, 'Pro')).toBeChecked();
  });
});

test.describe('forms', () => {
  test('requires, submits and resets', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--form');
    const send = page.getByRole('button', { name: 'Send' });
    const reset = page.getByRole('button', { name: 'Reset' });
    const sent = page.getByRole('status');

    await radio(page, 'Pro').click();
    await send.click();
    await expect(sent).toHaveText('Sent: pro');

    await reset.click();
    await expect(radio(page, 'Pro')).not.toBeChecked();
    await expect(page.locator('[role=radio] > span')).toHaveCount(0);
    expect(
      await page.locator('form').evaluate((form: HTMLFormElement) => form.checkValidity()),
    ).toBe(false);

    await radio(page, 'Free').click();
    await send.click();
    await expect(sent).toHaveText('Sent: free');

    // Last: the browser's bubble about a missing choice takes the next clicks.
    await reset.click();
    await expect(radio(page, 'Free')).not.toBeChecked();
    await send.click();
    // The browser points at the group.
    await expect(radio(page, 'Free')).toBeFocused();
    await expect(sent).toHaveText('Sent: free');
  });
});

test.describe('contrast', () => {
  /** WCAG contrast of two computed `rgb()` colours. */
  const contrast = (one: string, two: string) => {
    const luminance = (colour: string) => {
      const [r, g, b] = colour.match(/[\d.]+/g)!.map((part) => {
        const channel = Number(part) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const [dark, light] = [luminance(one), luminance(two)].sort((a, b) => a - b);
    return (light! + 0.05) / (dark! + 0.05);
  };

  for (const theme of themes) {
    test(`borders, fills, dots and the ring reach 3:1, ${theme}`, async ({ page }) => {
      await openThemed(page, 'forms-radiogroup--playground', { theme });
      const style = (locator: Locator, property: string) =>
        locator.evaluate(
          (node, property) => getComputedStyle(node).getPropertyValue(property),
          property,
        );
      // The card behind the story.
      const surface = await style(page.locator('.shadow-elevation-1'), 'background-color');
      const unchecked = radio(page, 'Free');
      const checked = radio(page, 'Pro');
      const check = async () => {
        const fill = await style(checked, 'background-color');
        expect(contrast(await style(unchecked, 'border-top-color'), surface)).toBeGreaterThan(3);
        expect(contrast(fill, surface)).toBeGreaterThan(3);
        expect(
          contrast(await style(checked.locator('span'), 'background-color'), fill),
        ).toBeGreaterThan(3);
      };
      await check();
      for (const hovered of [unchecked, checked]) {
        await hovered.hover();
        await settle(page);
        await check();
      }
      await page.mouse.move(600, 500);
      await tabTo(page, checked);
      await settle(page);
      const rings = (await style(checked, 'box-shadow')).match(/rgb\([^)]*\)/g)!;
      expect(contrast(rings.at(-1)!, surface)).toBeGreaterThan(3);
    });
  }
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test.use(emulate.forcedColors);

  const colours = (element: Locator) =>
    element.evaluate((node) => {
      const dot = node.firstElementChild;
      return {
        border: getComputedStyle(node).borderTopColor,
        fill: getComputedStyle(node).backgroundColor,
        dot: dot ? getComputedStyle(dot).backgroundColor : null,
      };
    });

  test('has one edge at rest, and focus adds a ring', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--motion', { forcedColors: true });
    const checked = page.getByRole('radio', { checked: true });
    await expectOneEdge(checked, () => tabTo(page, checked));
  });

  for (const scheme of themes) {
    test(`tells checked and disabled apart, ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await openThemed(page, 'forms-radiogroup--disabled', {
        theme: scheme,
        forcedColors: true,
      });
      const group = page.getByRole('radiogroup', { name: 'One option unavailable' });
      const free = group.getByRole('radio', { name: 'Free' });
      const pro = group.getByRole('radio', { name: 'Pro' });
      const team = group.getByRole('radio', { name: 'Team' });

      const checked = await colours(free);
      const unchecked = await colours(team);
      expect(checked.dot).not.toBe(checked.fill);
      expect(checked.border).not.toBe(unchecked.border);

      const disabled = await colours(pro);
      expect(disabled.border).not.toBe(unchecked.border);
      const text = (name: string) =>
        group.getByText(name).evaluate((node) => getComputedStyle(node).color);
      expect(await text('Pro')).not.toBe(await text('Team'));

      // The pointer does not take the state away.
      await free.hover();
      await settle(page);
      expect(await colours(free)).toEqual(checked);

      const off = page.getByRole('radiogroup', { name: 'Whole group disabled' });
      const offChecked = await colours(off.getByRole('radio', { name: 'Pro' }));
      expect(offChecked.dot).not.toBe(offChecked.fill);
      expect(offChecked.dot).not.toBe(checked.dot);
      expect(offChecked.border).toBe(disabled.border);
    });
  }
});

test.describe('layout', () => {
  test('right to left puts the circle after the text', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--motion', { dir: 'rtl' });
    const circle = (await radio(page, 'Pro').boundingBox())!;
    const text = (await page.getByText('Unlimited projects.').boundingBox())!;
    expect(circle.x).toBeGreaterThanOrEqual(text.x + text.width + 10);
    await record(page, () => radio(page, 'Free').click());
  });

  for (const [name, settings] of [
    ['320px wide', emulate.reflow],
    ['200% zoom', emulate.zoom200],
  ] as const) {
    test.describe(name, () => {
      test.use(settings);

      for (const dir of ['ltr', 'rtl'] as const) {
        test(`long content wraps, ${dir}`, async ({ page }) => {
          await openStory(page, 'forms-radiogroup--long-content', { dir });
          await expectNoHorizontalScroll(page);
          for (const circle of await page.getByRole('radio').all()) {
            const box = (await circle.boundingBox())!;
            // Never squeezed by the text beside it.
            expect([box.width, box.height]).toEqual([16, 16]);
          }
        });
      }
    });
  }
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('picks with taps on the circle and the text', async ({ page }) => {
    await openStory(page, 'forms-radiogroup--motion');
    await radio(page, 'Free').tap();
    await expect(radio(page, 'Free')).toBeChecked();
    await page.getByText('Shared billing and roles.').tap();
    await expect(radio(page, 'Team')).toBeChecked();
  });

  // The circles are under 24px: WCAG 2.5.8 then asks that 24px circles on them
  // do not meet.
  test('radios are spaced for a finger', async ({ page }) => {
    for (const id of ['playground', 'disabled', 'form', 'long-content']) {
      await openStory(page, `forms-radiogroup--${id}`);
      const centres = [];
      for (const circle of await page.getByRole('radio').all()) {
        const box = (await circle.boundingBox())!;
        centres.push([box.x + box.width / 2, box.y + box.height / 2] as const);
      }
      for (const [index, [x, y]] of centres.entries()) {
        for (const [otherX, otherY] of centres.slice(index + 1)) {
          expect(Math.hypot(x - otherX, y - otherY), id).toBeGreaterThanOrEqual(24);
        }
      }
    }
  });
});

test('marks the radios of an invalid group red, and heavier in forced colours', async ({
  page,
  browserName,
}) => {
  await openStory(page, 'forms-radio--all-states');
  const red = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = 'var(--lurt-danger)';
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  });
  const cells = page.locator("[data-state-cell='invalid'] [role=radio]");
  const off = cells.and(page.locator('[aria-checked=false]')).first();
  const on = cells.and(page.locator('[aria-checked=true]')).first();
  await expect(off).toHaveCSS('border-top-color', red);
  await expect(off).not.toHaveCSS('background-color', red);
  await expect(on).toHaveCSS('background-color', red);
  await on.hover();
  await settle(page);
  await expect(on).not.toHaveCSS('background-color', red);

  if (browserName === 'webkit') return;
  await openStory(page, 'forms-radio--all-states', { forcedColors: true });
  const width = (locator: typeof off) =>
    locator.evaluate((node) => parseFloat(getComputedStyle(node).borderTopWidth));
  const plain = page.locator("[data-state-cell='default'] [role=radio]").first();
  expect(await width(off)).toBeGreaterThan((await width(plain)) + 1);
});
