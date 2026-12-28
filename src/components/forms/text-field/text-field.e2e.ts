import type { Locator, Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusVisible,
  expectNoHorizontalScroll,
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

const field = '[data-testid=field]';
const targets = {
  control: `${field} [data-field-control]`,
  input: `${field} input`,
  helper: `${field} p.text-text-muted > span`,
  error: `${field} p.text-danger`,
  leading: `${field} [data-field-control] > span:first-child`,
  trailing: `${field} [data-field-control] > input ~ span`,
  below: '[data-testid=below]',
};

const toggle = (page: Page, name: string) =>
  page.getByRole('button', { name: `Toggle ${name}`, exact: true });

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
const slow = (page: Page) =>
  page.evaluate(() => {
    for (const name of ['instant', 'quick', 'fast', 'base']) {
      document.documentElement.style.setProperty(`--lurt-duration-${name}`, '400ms');
    }
  });

const style = (element: Locator, property: string) =>
  element.evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property);

// WebKit can run two frames a fraction of a millisecond apart. The analysis
// counts that as a whole millisecond, so the ordinary step after it reads as a
// jump: leave the extra frame out.
const evenly = ({ frames, ...recording }: Recording): Recording => ({
  ...recording,
  frames: frames.filter(
    (frame, index) => index === 0 || frame.time - frames[index - 1]!.time >= 1,
  ),
});

async function smoothToggle(page: Page, name: string, options: AnalyzeOptions = {}) {
  const recording = await recordMotion(page, { targets, action: () => toggle(page, name).click() });
  await expectSmooth(evenly(recording), { ...options, ignore: ['missing', ...(options.ignore ?? [])] });
}

// A change of mind halfway goes back the way it came, on purpose. Jumps, a
// wrong last frame and anything appearing or vanishing at once still fail.
const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward', 'flicker', 'missing'] };

test.describe('motion', () => {
  for (const name of ['error', 'long error', 'invalid', 'helper', 'icons', 'disabled']) {
    test(`${name} comes and goes smoothly`, async ({ page }) => {
      await openStory(page, 'forms-textfield--motion');
      await smoothToggle(page, name);
      await smoothToggle(page, name);
    });
  }

  test('without a helper the error comes and goes smoothly', async ({ page }) => {
    await openStory(page, 'forms-textfield--motion');
    await smoothToggle(page, 'helper');
    for (const name of ['error', 'error', 'long error', 'long error']) {
      await smoothToggle(page, name);
    }
  });

  test('another icon takes over smoothly', async ({ page }) => {
    await openStory(page, 'forms-textfield--motion');
    await toggle(page, 'icons').click();
    await settle(page);
    await smoothToggle(page, 'other icon');
    await smoothToggle(page, 'other icon');
  });

  test('a longer helper text takes over smoothly', async ({ page }) => {
    await openStory(page, 'forms-textfield--motion');
    // The text itself changes size at once, clipped by the box that follows it.
    for (let index = 0; index < 2; index++) {
      const recording = await recordMotion(page, {
        targets: { control: targets.control, below: targets.below },
        action: () => toggle(page, 'other helper').click(),
      });
      await expectSmooth(evenly(recording));
    }
  });

  test('an icon cross-fades to the one that replaces it', async ({ page }) => {
    await openStory(page, 'forms-textfield--motion');
    await toggle(page, 'icons').click();
    await settle(page);
    await slow(page);
    const slot = page.locator(targets.trailing);
    await toggle(page, 'other icon').click();
    // Both are there: the old one fading out under the new one fading in.
    await expect(slot.locator('svg')).toHaveCount(2);
    await expect(slot.locator('svg')).toHaveCount(1);
  });

  test('reverses halfway and takes rapid toggling', async ({ page }) => {
    await openStory(page, 'forms-textfield--motion');
    for (const name of ['error', 'long error', 'invalid', 'helper', 'icons', 'disabled']) {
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
        await test.step(`${name} x${times}`, () => expectSmooth(evenly(recording), reversed));
      }
    }
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('nothing moves or resizes by degrees', async ({ page }) => {
      await openStory(page, 'forms-textfield--motion');
      for (const name of ['error', 'long error', 'invalid', 'helper', 'icons', 'disabled']) {
        await smoothToggle(page, name, { reducedMotion: true });
        await smoothToggle(page, name, { reducedMotion: true });
      }
    });
  });

  test('the browser message and a server error take turns smoothly', async ({ page }) => {
    await openStory(page, 'forms-textfield--native-validation');
    const input = page.getByRole('textbox');
    const parts = {
      helper: 'p.text-text-muted > span',
      native: '[data-field-error]:not(p)',
      server: 'p[data-field-error]',
      send: 'button[type=submit]',
    };
    for (const action of [
      () => page.getByRole('button', { name: 'Send' }).click(),
      () => page.getByRole('button', { name: 'Toggle server error' }).click(),
      () => page.getByRole('button', { name: 'Toggle server error' }).click(),
      () => input.fill('name@example.com'),
    ]) {
      const recording = await recordMotion(page, { targets: parts, action });
      await expectSmooth(evenly(recording), { ignore: ['missing'] });
    }
  });

  test('the clear button joins and leaves the search field smoothly', async ({ page }) => {
    await openStory(page, 'forms-textfield--examples');
    const input = page.getByRole('textbox', { name: 'Search' });
    const parts = {
      input: '[data-field-control]:has(svg.lucide-search) input',
      clear: '[data-field-control] > input ~ span:has([aria-label=Clear])',
    };
    for (const text of ['a', '']) {
      const recording = await recordMotion(page, { targets: parts, action: () => input.fill(text) });
      await expectSmooth(evenly(recording), { ignore: ['missing'] });
    }
  });

  test('the password eye cross-fades', async ({ page }) => {
    await openStory(page, 'forms-textfield--examples');
    const parts = {
      open: '[aria-label="Show password"] .motion-swap:first-child',
      closed: '[aria-label="Show password"] .motion-swap + .motion-swap',
    };
    for (let index = 0; index < 2; index++) {
      const recording = await recordMotion(page, {
        targets: parts,
        action: () => page.getByRole('button', { name: 'Show password' }).click(),
      });
      await expectSmooth(evenly(recording));
    }
  });

  test('a helper on its way out keeps its colour', async ({ page }) => {
    await openStory(page, 'forms-textfield--motion');
    await slow(page);
    const helper = page.locator(targets.helper);
    const colors = await framesOf(helper, 'color', () => toggle(page, 'error').click());
    expect(new Set(colors.filter(Boolean)).size).toBe(1);
  });

  test('icons change colour gradually with the field', async ({ page }) => {
    await openStory(page, 'forms-textfield--motion');
    await toggle(page, 'icons').click();
    await settle(page);
    await slow(page);
    for (let index = 0; index < 2; index++) {
      const icon = page.locator(`${targets.leading} > span`);
      const colors = await framesOf(icon, 'color', () => toggle(page, 'disabled').click());
      expect(new Set(colors).size).toBeGreaterThan(4);
      await settle(page);
    }
  });

  test('the placeholder fades between its colours', async ({ page }) => {
    await openStory(page, 'forms-textfield--motion');
    await page.evaluate(() =>
      document.documentElement.style.setProperty('--lurt-duration-quick', '2000ms'),
    );
    const box = (await page.locator(targets.input).boundingBox())!;
    // The darkest red channel painted where the placeholder is. Read from the
    // screen: computed values do not show what Firefox does with ::placeholder.
    const shade = async () => {
      const png = await page.screenshot({
        clip: { x: box.x, y: box.y + 8, width: 80, height: box.height - 16 },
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
        return Math.min(...pixels.filter((_, index) => index % 4 === 0));
      }, png.toString('base64'));
    };
    for (let index = 0; index < 2; index++) {
      const shades = [await shade()];
      await toggle(page, 'disabled').click();
      // Long enough to see the end of the fade.
      const end = Date.now() + 3000;
      while (Date.now() < end) shades.push(await shade());
      const [from, to] = [shades[0]!, shades.at(-1)!];
      expect(Math.abs(to - from)).toBeGreaterThan(40);
      const between = shades.filter(
        (value) => Math.abs(value - from) > 15 && Math.abs(value - to) > 15,
      );
      expect(between.length, `shades ${shades.join(' ')}`).toBeGreaterThan(1);
    }
  });

  test('hover, focus and error change the border gradually', async ({ page }) => {
    await openStory(page, 'forms-textfield--motion');
    await slow(page);
    const control = page.locator(targets.control);
    for (const [action, property] of [
      [() => control.hover(), 'border-top-color'],
      [() => page.locator(targets.input).focus(), 'outline-color'],
      [() => toggle(page, 'error').click(), 'background-color'],
    ] as const) {
      const colors = await framesOf(control, property, action);
      expect(new Set(colors).size, property).toBeGreaterThan(4);
      await settle(page);
    }
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('a leaving icon fades at its full size', async ({ page }) => {
      await openStory(page, 'forms-textfield--motion');
      await toggle(page, 'icons').click();
      await settle(page);
      await slow(page);
      const slot = page.locator(targets.trailing);
      const widths = await framesOf(slot, 'width', () => toggle(page, 'icons').click());
      const there = widths.filter(Boolean);
      expect(there.length).toBeGreaterThan(2);
      expect(new Set(there)).toEqual(new Set(['16px']));
    });
  });
});

test.describe('keyboard and focus', () => {
  for (const theme of themes) {
    test(`shows focus on the field and its buttons, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-textfield--examples', { theme });
      const password = page.locator('input[type=password]');
      await tabTo(page, password);
      await settle(page);
      await expectFocusVisible(password, password.locator('..'));
      await pressTab(page);
      const show = page.getByRole('button', { name: 'Show password' });
      await expect(show).toBeFocused();
      await settle(page);
      await expectFocusVisible(show);
    });

    test(`shows focus on an invalid field, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-textfield--motion', { theme });
      await toggle(page, 'error').click();
      const input = page.getByRole('textbox');
      await tabTo(page, input);
      await settle(page);
      await expectFocusVisible(input, input.locator('..'));
    });
  }

  test('a clear button that is used leaves focus in the input', async ({ page }) => {
    await openStory(page, 'forms-textfield--examples');
    const input = page.getByRole('textbox', { name: 'Search' });
    await input.fill('abc');
    const clear = page.getByRole('button', { name: 'Clear' });
    await pressTab(page);
    await expect(clear).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(clear).toHaveCount(0);
    await expect(input).toBeFocused();
  });

  test('a button that gives way to an icon leaves focus in the input', async ({ page }) => {
    await openStory(page, 'forms-textfield--applied');
    const input = page.getByRole('textbox');
    await tabTo(page, input);
    await pressTab(page);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Apply' })).toHaveCount(0);
    await expect(input).toBeFocused();
  });

  test('a clear button that is clicked leaves focus in the input', async ({ page }) => {
    await openStory(page, 'forms-textfield--examples');
    const input = page.getByRole('textbox', { name: 'Search' });
    await input.click();
    await input.pressSequentially('abc');
    await settle(page);
    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(input).toHaveValue('');
    await expect(input).toBeFocused();
  });

  test('a press beside the text focuses the input, at the end of the value', async ({ page }) => {
    await openStory(page, 'forms-textfield--all-states');
    const control = page.locator('[data-state-cell=filled] [data-field-control]').first();
    const input = control.locator('input');
    await control.click({ position: { x: 4, y: 16 } });
    await expect(input).toBeFocused();
    expect(await input.evaluate((node: HTMLInputElement) => node.selectionStart)).toBe(4);
  });

  test('a failed submit moves focus to the field, which reads the message', async ({ page }) => {
    await openStory(page, 'forms-textfield--native-validation');
    const input = page.getByRole('textbox', { name: 'Email' });
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription(/\S/);
    // Not said a second time.
    await page.waitForTimeout(500);
    await expect(page.getByRole('status')).toHaveCount(0);
  });

  test('an error is announced once, from outside the field', async ({ page }) => {
    await openStory(page, 'forms-textfield--validation');
    await expect(page.getByRole('status')).toHaveCount(0);
    await tabTo(page, page.getByRole('textbox', { name: 'Email' }));
    await pressTab(page);
    await expect(page.getByRole('status')).toHaveText(['Email: This field is required.']);
  });
});

test.describe('disabled', () => {
  test('a disabled fieldset greys the whole field', async ({ page }) => {
    await openStory(page, 'forms-textfield--motion');
    await toggle(page, 'icons').click();
    await settle(page);
    const parts = ['label', 'p > span', '[data-field-control] > span > span'].map((part) =>
      page.locator(`${field} ${part}`).first(),
    );
    const before = await Promise.all(parts.map((part) => style(part, 'color')));
    await page.evaluate((selector) => {
      const box = document.querySelector(selector)!;
      const fieldset = document.createElement('fieldset');
      // Moving React's node into it is enough for a style check.
      box.parentElement!.insertBefore(fieldset, box);
      fieldset.append(box);
      fieldset.disabled = true;
    }, field);
    await settle(page);
    for (const [index, part] of parts.entries()) {
      await expect.poll(() => style(part, 'color')).not.toBe(before[index]);
    }
  });
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test.use(emulate.forcedColors);

  const edge = (cell: Locator) =>
    cell.locator('[data-field-control]').evaluate((node) => {
      const { borderTopColor, outlineStyle, outlineColor } = getComputedStyle(node);
      return outlineStyle === 'none' ? `1px ${borderTopColor}` : `2px ${outlineColor}`;
    });

  for (const theme of themes) {
    test(`every state keeps its edge and can be told apart, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-textfield--all-states', { theme, forcedColors: true });
      await page.locator('[data-state-cell=focus] input').first().focus();
      await settle(page);
      const cell = (state: string) => page.locator(`[data-state-cell=${state}]`).first();
      const [rest, focus, error, disabled] = await Promise.all(
        ['default', 'focus', 'error', 'disabled'].map((state) => edge(cell(state))),
      );
      // A 2px outline of the canvas colour would hide the 1px border under it.
      expect(rest).toMatch(/^1px /);
      expect(focus).toMatch(/^2px /);
      expect(error).toMatch(/^2px /);
      expect(error).not.toBe(focus);
      expect(disabled).toMatch(/^1px /);
      expect(disabled).not.toBe(rest);
      for (const text of ['label', 'p > span']) {
        expect(await style(cell('disabled').locator(text), 'color'), text).not.toBe(
          await style(cell('default').locator(text), 'color'),
        );
      }
    });
  }

  test('focus changes the edge of an invalid field', async ({ page }) => {
    await openStory(page, 'forms-textfield--motion', { forcedColors: true });
    await toggle(page, 'error').click();
    const input = page.getByRole('textbox');
    await tabTo(page, input);
    await settle(page);
    await expectFocusVisible(input, input.locator('..'));
    // The border shows focus: the input draws no box of its own inside it.
    await expect(input).toHaveCSS('outline-style', 'none');
  });
});

test.describe('native parts', () => {
  const retype = (input: Locator, type: string) =>
    // A new element: some browsers draw the parts of a type only then.
    input.evaluate((node, next) => {
      const copy = node.cloneNode() as HTMLInputElement;
      copy.type = next;
      copy.value = '12';
      node.replaceWith(copy);
    }, type);

  for (const type of ['search', 'number']) {
    test(`a ${type} field draws no button of the browser's own`, async ({ page }) => {
      await openStory(page, 'forms-textfield--playground');
      const control = page.locator('[data-field-control]');
      const shot = async (as: string) => {
        await retype(control.locator('input'), as);
        // A click, not focus(), which selects the value in WebKit.
        await control.locator('input').click();
        await settle(page);
        return control.screenshot({ caret: 'hide' });
      };
      const plain = await shot('text');
      expect((await shot(type)).equals(plain)).toBe(true);
    });
  }
});

test.describe('layout', () => {
  test('fields side by side share a narrow row', async ({ page }) => {
    await openStory(page, 'forms-textfield--long-content');
    const widths = await page.evaluate(() => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:8px;width:240px';
      const source = document.querySelector('[data-field]')!;
      row.append(source.cloneNode(true), source.cloneNode(true));
      document.body.append(row);
      return [row.scrollWidth, row.clientWidth];
    });
    expect(widths[0]).toBe(widths[1]);
  });

  test('right to left puts the leading icon on the right', async ({ page }) => {
    await openStory(page, 'forms-textfield--motion', { dir: 'rtl' });
    await smoothToggle(page, 'icons');
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    expect((await box(targets.leading)).x).toBeGreaterThan((await box(targets.input)).x);
    expect((await box(targets.trailing)).x).toBeLessThan((await box(targets.input)).x);
    await smoothToggle(page, 'icons');
    await smoothToggle(page, 'error');
  });

  for (const [name, viewport] of Object.entries({
    '320px wide': emulate.reflow,
    '200% zoom': emulate.zoom200,
  })) {
    test.describe(name, () => {
      test.use(viewport);

      for (const dir of ['ltr', 'rtl'] as const) {
        test(`long words and messages stay inside the field, ${dir}`, async ({ page }) => {
          await openStory(page, 'forms-textfield--long-content', { dir });
          await expectNoHorizontalScroll(page);
          for (const text of await page.locator('label, p, [data-field-control]').all()) {
            expect(
              await text.evaluate((node) => node.scrollWidth - node.clientWidth),
            ).toBeLessThanOrEqual(1);
          }
        });
      }
    });
  }
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('works with taps, and a small button is big enough to hit', async ({ page }) => {
    await openStory(page, 'forms-textfield--examples');
    const search = page.getByRole('textbox', { name: 'Search' });
    await search.scrollIntoViewIfNeeded();
    await page.locator('svg.lucide-search').tap();
    await expect(search).toBeFocused();
    await search.fill('abc');
    const clear = page.getByRole('button', { name: 'Clear' });
    await settle(page);
    // 16px to look at, 24px to press.
    const box = (await clear.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    for (const [dx, dy] of [
      [-11, 0],
      [11, 0],
      [0, -11],
      [0, 11],
    ]) {
      expect(
        await clear.evaluate(
          (node, [px, py]) => node.contains(document.elementFromPoint(px!, py!)),
          [x + dx!, y + dy!],
        ),
      ).toBe(true);
    }
    await page.touchscreen.tap(x + 11, y);
    await expect(search).toHaveValue('');
  });
});
