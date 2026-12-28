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

const field = '[data-testid=field]';
const targets = {
  textarea: `${field} textarea`,
  messages: `${field} .motion-collapse`,
  below: '[data-testid=below]',
};

// A change of mind halfway goes back the way it came, on purpose.
const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward'] };

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function expectSmoothAction(
  page: Page,
  action: () => Promise<unknown>,
  options?: AnalyzeOptions,
) {
  await expectSmooth(await recordMotion(page, { targets, action }), options);
  await settle(page);
}

/** Slows the CSS motion down, for sampling on the real clock. */
const slow = (page: Page) =>
  page.evaluate(() => {
    for (const name of ['instant', 'fast', 'quick', 'base']) {
      document.documentElement.style.setProperty(`--lurt-duration-${name}`, '600ms');
    }
  });

/** Calls `read` in the page on every frame while the action runs. */
async function framesOf<T>(page: Page, read: () => T, action: () => Promise<unknown>) {
  const handle = await page.evaluateHandle((source) => {
    const sample = new Function(`return (${source})()`) as () => unknown;
    const frames: unknown[] = [];
    const start = performance.now();
    const tick = () => {
      frames.push(sample());
      if (performance.now() - start < 1500) requestAnimationFrame(tick);
      else frames.push('done');
    };
    tick();
    return frames;
  }, read.toString());
  await action();
  await page.waitForFunction((frames) => frames.at(-1) === 'done', handle);
  return (await handle.jsonValue()).slice(0, -1) as T[];
}

/**
 * The effective opacity of every message under the textarea, by its text with
 * the counts blanked out, as the field tells one message from another.
 */
const messageOpacities = () => {
  const out: Record<string, number> = {};
  const walker = document.createTreeWalker(
    document.querySelector('[data-testid=field] .motion-collapse')!,
    NodeFilter.SHOW_TEXT,
  );
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    let opacity = 1;
    for (let element = node.parentElement; element; element = element.parentElement) {
      opacity *= Number(getComputedStyle(element).opacity);
    }
    out[node.textContent!.replace(/\d+\s*\S*/g, '#')] = opacity;
  }
  return out;
};

/** No message appears or disappears at once: each one fades in and out. */
async function expectMessagesFade(page: Page, action: () => Promise<unknown>) {
  const frames = await framesOf(page, messageOpacities, action);
  const webkit = page.context().browser()?.browserType().name() === 'webkit';
  const texts = new Set(frames.flatMap((frame) => Object.keys(frame)));
  for (const text of texts) {
    let values = frames.map((frame) => frame[text] ?? 0);
    // WebKit now and then misreads a running transition in its last millisecond,
    // for one frame. The median of three drops that and keeps a real change.
    if (webkit) {
      values = values.map((value, index) => {
        const three = [values[index - 1] ?? value, value, values[index + 1] ?? value];
        return three.sort((a, b) => a - b)[1]!;
      });
    }
    const steps = values.slice(1).map((value, index) => Math.abs(value - values[index]!));
    expect(
      Math.max(0, ...steps),
      `"${text}" changes opacity in one frame: ${values.map((value) => value.toFixed(2)).join(' ')}`,
      // Wide enough for a busy machine dropping frames of a 600ms fade.
    ).toBeLessThan(0.7);
  }
  await settle(page);
}

/**
 * The darkest red channel painted where the placeholder is. Read from the
 * screen: computed values do not show what Firefox does with ::placeholder.
 */
async function placeholderShade(page: Page) {
  const box = (await page.getByRole('textbox').boundingBox())!;
  const png = await page.screenshot({
    clip: { x: box.x + 16, y: box.y + 10, width: 100, height: 24 },
  });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [image.width, image.height];
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let darkest = 255;
    for (let index = 0; index < pixels.length; index += 4) {
      darkest = Math.min(darkest, pixels[index]!);
    }
    return darkest;
  }, png.toString('base64'));
}

const changes = [
  'Toggle error', // helper to message
  'Toggle long error', // one message to a taller one
  'Toggle error', // and back to a shorter one
  'Toggle error', // message to helper
  'Toggle long error',
  'Toggle long error',
  'Toggle helper', // nothing under the field
  'Toggle error',
  'Toggle error',
  'Toggle helper',
  'Toggle invalid',
  'Toggle invalid',
  'Toggle disabled',
  'Toggle disabled',
];

test.describe('motion', () => {
  test('the messages change smoothly and the page follows', async ({ page }) => {
    await openStory(page, 'forms-textarea--motion');
    for (const name of changes) {
      await expectSmoothAction(page, () => button(page, name).click());
    }
  });

  test('no message appears or disappears at once', async ({ page }) => {
    await openStory(page, 'forms-textarea--motion');
    await slow(page);
    for (const name of changes) {
      await expectMessagesFade(page, () => button(page, name).click());
    }
  });

  test('reverses halfway and takes rapid toggling', async ({ page }) => {
    await openStory(page, 'forms-textarea--motion');
    for (const [first, second] of [
      ['Toggle error', 'Toggle error'],
      ['Toggle long error', 'Toggle long error'],
      ['Toggle error', 'Toggle long error'],
      ['Toggle helper', 'Toggle helper'],
    ] as const) {
      for (const pause of [250, 60]) {
        await expectSmoothAction(
          page,
          async () => {
            for (let index = 0; index < 3; index++) {
              await button(page, first).click();
              await page.waitForTimeout(pause);
              await button(page, second).click();
              await page.waitForTimeout(pause);
            }
          },
          reversed,
        );
      }
    }
    // The mixed sequence ends on the long message.
    await button(page, 'Toggle long error').click();
    await settle(page);
    const textarea = page.getByRole('textbox');
    await expect(textarea).not.toHaveAttribute('aria-invalid');
    await expect(textarea).toHaveAccessibleDescription('Helper text');
    await expect(page.locator(`${field} p`)).toHaveCount(1);
  });

  test('a message does not slide open again when a hidden field is shown', async ({ page }) => {
    await openStory(page, 'forms-textarea--motion');
    const wrapper = page.locator(field);
    await wrapper.evaluate((element: HTMLElement) => (element.style.display = 'none'));
    // Let the size observer see the hidden field.
    await page.waitForTimeout(200);
    const recording = await recordMotion(page, {
      targets,
      action: () => wrapper.evaluate((element: HTMLElement) => (element.style.display = '')),
    });
    const heights = recording.frames.flatMap((frame) => frame.targets.messages?.height ?? []);
    expect([...new Set(heights)]).toEqual([recording.settled.messages!.height]);
  });

  test('native validation and a server message swap smoothly', async ({ page }) => {
    await openStory(page, 'forms-textarea--in-form');
    await slow(page);
    const textarea = page.getByRole('textbox');
    const steps = [
      () => button(page, 'Send').click(), // helper to "required"
      () => textarea.pressSequentially('ab'), // "required" to "too short"
      () => button(page, 'Toggle server error').click(),
      () => button(page, 'Toggle server error').click(),
      () => textarea.pressSequentially('cdef'), // back to the helper
      () => textarea.fill(''),
    ];
    for (const step of steps) await expectMessagesFade(page, step);
  });

  test('the form messages keep the page still', async ({ page }) => {
    await openStory(page, 'forms-textarea--in-form');
    const textarea = page.getByRole('textbox');
    for (const step of [
      () => button(page, 'Send').click(),
      () => textarea.pressSequentially('ab'),
      () => button(page, 'Toggle server error').click(),
      () => button(page, 'Toggle server error').click(),
      () => textarea.pressSequentially('cdef'),
    ]) {
      await expectSmoothAction(page, step);
    }
  });

  test('hover, focus, error and disabled colours change gradually', async ({ page }) => {
    await openStory(page, 'forms-textarea--motion');
    await slow(page);
    const textarea = page.getByRole('textbox');
    const colours = () => {
      const element = document.querySelector('textarea')!;
      const style = getComputedStyle(element);
      return [
        style.borderTopColor,
        style.outlineColor,
        style.backgroundColor,
        getComputedStyle(document.querySelector('[data-testid=field] label')!).color,
        getComputedStyle(document.querySelector('[data-testid=field] p span')!).color,
      ];
    };
    for (const action of [
      () => textarea.hover(),
      () => page.mouse.move(600, 500),
      () => textarea.focus(),
      () => textarea.blur(),
      () => button(page, 'Toggle invalid').click(),
      () => button(page, 'Toggle invalid').click(),
      () => button(page, 'Toggle disabled').click(),
      () => button(page, 'Toggle disabled').click(),
    ]) {
      const frames = await framesOf(page, colours, action);
      let changed = 0;
      for (const index of frames[0]!.keys()) {
        const values = frames.map((frame) => frame[index]);
        if (values[0] === values.at(-1)) continue;
        changed++;
        expect(new Set(values).size, `colour ${index}`).toBeGreaterThan(4);
      }
      expect(changed).toBeGreaterThan(0);
      await settle(page);
    }
  });

  test('the placeholder fades between its colours', async ({ page }) => {
    await openStory(page, 'forms-textarea--motion');
    await page.evaluate(() =>
      document.documentElement.style.setProperty('--lurt-duration-quick', '2000ms'),
    );
    for (let toggle = 0; toggle < 2; toggle++) {
      const shades = [await placeholderShade(page)];
      await button(page, 'Toggle disabled').click();
      // Long enough to see the end of the fade.
      const end = Date.now() + 3000;
      while (Date.now() < end) shades.push(await placeholderShade(page));
      const [from, to] = [shades[0]!, shades.at(-1)!];
      expect(Math.abs(to - from)).toBeGreaterThan(40);
      const between = shades.filter(
        (shade) => Math.abs(shade - from) > 15 && Math.abs(shade - to) > 15,
      );
      expect(between.length, `shades ${shades.join(' ')}`).toBeGreaterThan(1);
    }
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('messages fade and nothing moves by degrees', async ({ page }) => {
      await openStory(page, 'forms-textarea--motion');
      for (const name of changes) {
        await expectSmoothAction(page, () => button(page, name).click(), { reducedMotion: true });
      }
      await slow(page);
      await expectMessagesFade(page, () => button(page, 'Toggle error').click());
    });
  });
});

test.describe('keyboard and focus', () => {
  test('is one Tab stop, takes new lines and shows focus', async ({ page }) => {
    await openStory(page, 'forms-textarea--in-form');
    const textarea = page.getByRole('textbox', { name: 'Note' });
    await tabTo(page, textarea);
    await expectFocusVisible(textarea);
    await page.keyboard.type('one');
    await page.keyboard.press('Enter');
    await page.keyboard.type('two');
    await expect(textarea).toHaveValue('one\ntwo');
    await pressTab(page);
    await expect(button(page, 'Send')).toBeFocused();
    await pressTab(page, { shift: true });
    await expect(textarea).toBeFocused();
  });

  test('a click on the label focuses the textarea', async ({ page }) => {
    await openStory(page, 'forms-textarea--playground');
    await page.getByText('Label', { exact: true }).click();
    await expect(page.getByRole('textbox')).toBeFocused();
  });

  test('announces a changed message once, and not a changed count', async ({ page }) => {
    await openStory(page, 'forms-textarea--in-form');
    // Every announcement ever made, in order.
    await page.evaluate(() => {
      const said: string[] = [];
      Object.assign(window, { said });
      new MutationObserver((records) => {
        for (const node of records.flatMap((record) => [...record.addedNodes])) {
          const region = node.parentElement?.closest('[role=status].sr-only');
          if (region) said.push(region.textContent!);
        }
      }).observe(document.body, { childList: true, subtree: true });
    });
    const said = () => page.evaluate(() => (window as unknown as { said: string[] }).said);
    const textarea = page.getByRole('textbox', { name: 'Note' });

    // Submitting moves focus to the field, which reads the message itself.
    await button(page, 'Send').click();
    await expect(textarea).toBeFocused();
    await page.waitForTimeout(800);
    expect(await said()).toEqual([]);

    // Each key changes the count in Chromium's and Firefox's message.
    for (const character of 'abcd') {
      await textarea.press(character);
      await page.waitForTimeout(300);
    }
    expect(await said()).toHaveLength(1);
    expect((await said())[0]).toMatch(/^Note: .*at least|^Note: .*lengthen/);
  });

  test('submits its value and resets with the form', async ({ page }) => {
    await openStory(page, 'forms-textarea--in-form');
    const textarea = page.getByRole('textbox', { name: 'Note' });
    await button(page, 'Send').click();
    await expect(textarea).toBeFocused();
    await expect(textarea).toHaveAttribute('aria-invalid', 'true');
    await textarea.fill('Fixed the build');
    await button(page, 'Send').click();
    await expect(page.locator('output')).toHaveText('Fixed the build');
    await button(page, 'Reset').click();
    await expect(textarea).toHaveValue('');
  });
});

test('a disabled fieldset greys the label with the rest of the field', async ({ page }) => {
  await openStory(page, 'forms-textarea--playground');
  const label = page.getByText('Label', { exact: true });
  const colour = (element: Element) => getComputedStyle(element).color;
  const enabled = await label.evaluate(colour);
  await page.getByRole('textbox').evaluate((textarea) => {
    const box = textarea.closest('[data-field]')!.parentElement!;
    const fieldset = document.createElement('fieldset');
    box.parentElement!.insertBefore(fieldset, box);
    fieldset.append(box);
    fieldset.disabled = true;
  });
  await settle(page);
  const disabled = await page.getByText('Helper text').evaluate(colour);
  expect(disabled).not.toBe(enabled);
  expect(await label.evaluate(colour)).toBe(disabled);
});

for (const theme of ['light', 'dark'] as const) {
  test(`the error state passes axe in the ${theme} theme`, async ({ page }) => {
    await openStory(page, 'forms-textarea--in-form', { theme });
    await button(page, 'Send').click();
    await expect(page.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    await expectNoAxeViolations(page);
  });
}

/**
 * Whether the straight part of the top edge is painted. The rounded corners are
 * left out: a covered border still shows a fringe there.
 */
async function expectBoundary(element: Locator) {
  const box = (await element.boundingBox())!;
  const clip = { x: box.x + 30, y: box.y, width: box.width - 60, height: 3 };
  const shot = () =>
    element.page().screenshot({ clip, animations: 'disabled', fullPage: true });
  const shown = await shot();
  await element.evaluate((node: HTMLElement) => {
    node.style.transition = 'none';
    node.style.borderColor = 'Canvas';
    node.style.outlineColor = 'Canvas';
  });
  const hidden = await shot();
  await element.evaluate((node) => node.removeAttribute('style'));
  expect(shown.equals(hidden), `${element} has no visible edge`).toBe(false);
}

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('the field keeps its edge at rest, disabled and invalid', async ({ page }) => {
    await openStory(page, 'forms-textarea--all-states');
    for (const state of ['default', 'filled', 'error', 'disabled']) {
      await expectBoundary(page.locator(`[data-state-cell=${state}] textarea`));
    }
  });

  test('a disabled label is greyed like the text under it', async ({ page }) => {
    await openStory(page, 'forms-textarea--all-states');
    const cell = page.locator('[data-state-cell=disabled]');
    const colour = (element: Element) => getComputedStyle(element).color;
    const helper = await cell.getByText('Helper text').evaluate(colour);
    expect(await cell.getByText('Label', { exact: true }).evaluate(colour)).toBe(helper);
    expect(
      await page.locator('[data-state-cell=default]').getByText('Label').evaluate(colour),
    ).not.toBe(helper);
  });

  test('keyboard focus shows', async ({ page }) => {
    await openStory(page, 'forms-textarea--playground');
    const textarea = page.getByRole('textbox');
    await tabTo(page, textarea);
    await expectFocusVisible(textarea);
  });
});

test.describe('right to left', () => {
  test('label, text and messages start on the right', async ({ page }) => {
    await openStory(page, 'forms-textarea--playground', { dir: 'rtl' });
    const textarea = page.getByRole('textbox');
    const right = async (locator: Locator) => {
      const box = (await locator.boundingBox())!;
      return box.x + box.width;
    };
    const edge = await right(textarea);
    expect(await right(page.getByText('Label', { exact: true }))).toBeCloseTo(edge, 0);
    await expect(textarea).toHaveCSS('direction', 'rtl');
    await expect(textarea).toHaveCSS('text-align', 'start');
    await expect(page.getByText('Helper text')).toHaveCSS('direction', 'rtl');
  });
});

for (const [name, device] of [
  ['200% zoom', emulate.zoom200],
  ['320px width', emulate.reflow],
] as const) {
  test.describe(name, () => {
    test.use(device);

    test('long words wrap and nothing scrolls sideways', async ({ page }) => {
      for (const dir of ['ltr', 'rtl'] as const) {
        await openStory(page, 'forms-textarea--long-content', { dir });
        await expectNoHorizontalScroll(page);
        const spills = await page.evaluate(() =>
          [...document.querySelectorAll('label, .motion-collapse p, textarea')].filter(
            (element) => element.scrollWidth > element.clientWidth,
          ).length,
        );
        expect(spills).toBe(0);
      }
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap focuses the field and it is large enough', async ({ page }) => {
    await openStory(page, 'forms-textarea--playground');
    const textarea = page.getByRole('textbox');
    await expectTargetSize(textarea);
    await textarea.tap();
    await expect(textarea).toBeFocused();
  });
});
