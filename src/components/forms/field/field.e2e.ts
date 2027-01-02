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
  recordMotion,
  settle,
  tabTo,
  test,
  type AnalyzeOptions,
} from '../../../test/browser';

const field = '[data-testid=field]';
const targets = {
  control: `${field} [data-field-control]`,
  // The description's and the messages' own wrappers, which follow their height.
  description: `${field} [data-field] > :first-child .motion-collapse`,
  messages: `${field} [data-field] > :last-child > .motion-collapse`,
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

const changes = [
  'invalid', // to a red message and control
  'valid', // another colour and icon
  'warning',
  'validating', // no icon
  'default',
  'Toggle long message', // a taller one
  'Toggle long message',
  'Toggle message', // nothing under the control
  'invalid', // red, with nothing said
  'Toggle message', // a message into an empty spot
  'Toggle message',
  'default',
  'Toggle message',
  'Toggle description', // the control moves up
  'Toggle description',
  'Toggle required',
  'Toggle optional',
  'Toggle required',
  'Toggle optional',
  'Toggle disabled',
  'Toggle disabled',
];

/**
 * On every frame of the action: the opacity of each message under the control,
 * by its text, and the red of the label and the description.
 */
async function colourFrames(page: Page, action: () => Promise<unknown>) {
  const frames = await page.evaluateHandle(() => {
    const out: Record<string, number>[] = [];
    const start = performance.now();
    let done = false;
    const red = (selector: string) => {
      const element = document.querySelector(selector);
      if (!element) return 0;
      // Painted on a canvas, or a colour in oklab would not be a number.
      const context = document.createElement('canvas').getContext('2d')!;
      context.fillStyle = getComputedStyle(element).color;
      context.fillRect(0, 0, 1, 1);
      return context.getImageData(0, 0, 1, 1).data[0]!;
    };
    const tick = () => {
      const frame: Record<string, number> = {
        label: red('[data-testid=field] label'),
        description: red('[data-testid=field] p span'),
      };
      for (const text of document.querySelectorAll(
        '[data-testid=field] [data-field] > :last-child span.min-w-0',
      )) {
        let opacity = 1;
        for (let node: Element | null = text; node; node = node.parentElement) {
          opacity *= Number(getComputedStyle(node).opacity);
        }
        frame[text.textContent!] = Math.round(opacity * 100);
      }
      out.push(frame);
      done = performance.now() - start > 1800;
      if (!done) requestAnimationFrame(tick);
    };
    tick();
    return { out, isDone: () => done };
  });
  await action();
  await page.waitForFunction((handle) => handle.isDone(), frames);
  return frames.evaluate((handle) => handle.out);
}

test.describe('motion', () => {
  test('states and texts change smoothly and the page follows', async ({ page }) => {
    test.slow();
    await openStory(page, 'forms-field--motion');
    for (const name of changes) {
      await expectSmoothAction(page, () => button(page, name).click());
    }
  });

  test('reverses halfway and takes rapid toggling', async ({ page }) => {
    test.slow();
    await openStory(page, 'forms-field--motion');
    for (const [first, second] of [
      ['invalid', 'default'],
      ['valid', 'warning'],
      ['Toggle message', 'Toggle message'],
      ['Toggle long message', 'Toggle long message'],
      ['Toggle description', 'Toggle description'],
      ['Toggle required', 'Toggle required'],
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
    await expect(page.getByRole('textbox')).toHaveAccessibleDescription(
      'Your work address. This address is outside your workspace.',
    );
  });

  test('the marks and the texts fade, and do not pop', async ({ page }) => {
    await openStory(page, 'forms-field--motion');
    for (const name of ['Toggle required', 'Toggle optional']) {
      const mark = name === 'Toggle required' ? '.text-danger' : '.text-body-xs';
      const selector = { mark: `${field} label span${mark}` };
      await expectSmooth(
        await recordMotion(page, { targets: selector, action: () => button(page, name).click() }),
      );
      await settle(page);
      await expectSmooth(
        await recordMotion(page, { targets: selector, action: () => button(page, name).click() }),
      );
      await settle(page);
    }
    // The message is told apart by the state it is in.
    await button(page, 'valid').click();
    await settle(page);
    for (const name of ['Toggle message', 'Toggle message']) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { message: `${field} [data-field-status]` },
          action: () => button(page, name).click(),
        }),
      );
      await settle(page);
    }
  });

  test('no message or colour changes in one frame', async ({ page, browserName }) => {
    await openStory(page, 'forms-field--motion');
    await page.evaluate(() => {
      for (const name of ['fast', 'quick', 'base']) {
        document.documentElement.style.setProperty(`--lurt-duration-${name}`, '800ms');
      }
    });
    for (const name of ['invalid', 'valid', 'warning', 'default', 'Toggle disabled']) {
      const frames = await colourFrames(page, () => button(page, name).click());
      const keys = new Set(frames.flatMap((frame) => Object.keys(frame)));
      for (const key of keys) {
        let values = frames.map((frame) => frame[key] ?? 0);
        // WebKit now and then misreads a running transition in its last
        // millisecond, for one frame. The median of three drops that and keeps a
        // real change.
        if (browserName === 'webkit') {
          values = values.map((value, index) => {
            const three = [values[index - 1] ?? value, value, values[index + 1] ?? value];
            return three.sort((a, b) => a - b)[1]!;
          });
        }
        const range = Math.max(...values) - Math.min(...values);
        if (range === 0) continue;
        const steps = values.slice(1).map((value, index) => Math.abs(value - values[index]!));
        expect(Math.max(...steps), `${name}, ${key}: ${values.join(' ')}`).toBeLessThan(
          range * 0.7,
        );
      }
      await settle(page);
    }
  });

  test('the errors of a form come and go smoothly', async ({ page }) => {
    await openStory(page, 'forms-field--in-form');
    const inForm = { below: '[data-testid=below]' };
    const name = page.getByRole('textbox', { name: 'Team name' });
    for (const action of [
      () => button(page, 'Create').click(),
      () => name.fill('a b'),
      () => name.fill('ab'),
      () => button(page, 'Reset').click(),
    ]) {
      await expectSmooth(await recordMotion(page, { targets: inForm, action }));
      await settle(page);
    }
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);
    test('nothing moves', async ({ page }) => {
      test.slow();
      await openStory(page, 'forms-field--motion', { reducedMotion: true });
      for (const name of changes) {
        await expectSmooth(
          await recordMotion(page, { targets, action: () => button(page, name).click() }),
          { reducedMotion: true },
        );
        await settle(page);
      }
    });
  });
});

test.describe('layout', () => {
  test('matches the sizes of the design', async ({ page }) => {
    await openStory(page, 'forms-field--states');
    const box = async (id: string, selector: string) =>
      (await page.locator(`[data-testid=${id}] ${selector}`).first().boundingBox())!;
    const vertical = await box('default-vertical', '[data-field]');
    expect(vertical.height).toBe(106);
    const label = await box('default-horizontal', '[data-field] > :first-child');
    const control = await box('default-horizontal', '[data-field-control]');
    expect(label.width).toBe(200);
    expect(control.x - (label.x + label.width)).toBe(24);
    expect((await box('default-horizontal', '[data-field]')).height).toBe(62);
  });

  test('a form leaves 16px between its fields', async ({ page }) => {
    await openStory(page, 'forms-field--forms');
    const form = page.getByRole('form', { name: 'Team' });
    const fields = form.locator('[data-field]');
    const [first, second] = [
      (await fields.nth(0).boundingBox())!,
      (await fields.nth(1).boundingBox())!,
    ];
    expect(second.y - (first.y + first.height)).toBe(16);
  });

  test('a control disabled by its own prop greys the texts, one radio of two does not', async ({
    page,
  }) => {
    await openStory(page, 'forms-field--own-disabled');
    const colour = (text: string) =>
      page.getByText(text, { exact: true }).evaluate((element) => getComputedStyle(element).color);
    const enabled = await colour('Enabled');
    expect(await colour('Disabled input')).not.toBe(enabled);
    expect(await colour('Disabled select')).not.toBe(enabled);
    expect(await colour('One disabled choice')).toBe(enabled);
  });

  test('horizontal turns vertical where there is no room', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openStory(page, 'forms-field--long-content');
    await expectNoHorizontalScroll(page);
    const root = page.locator('[data-orientation=horizontal]');
    const label = (await root.locator('> :first-child').boundingBox())!;
    const control = (await root.locator('> :last-child').boundingBox())!;
    expect(control.y).toBeGreaterThanOrEqual(label.y + label.height);
    expect(control.width).toBeGreaterThan(200);
  });
});

test.describe('keyboard and focus', () => {
  test('Tab reaches the controls and shows where it is', async ({ page }) => {
    await openStory(page, 'forms-field--around-any-control');
    const controls = [
      page.getByRole('combobox', { name: 'Country' }),
      page.getByRole('textbox', { name: 'About Optional' }),
      page.getByRole('spinbutton', { name: 'Seats' }),
      page.getByRole('switch', { name: 'Reports' }),
      page.getByRole('checkbox', { name: 'Terms' }),
      page.getByRole('radio', { name: 'Monthly' }),
    ];
    for (const control of controls) {
      await tabTo(page, control);
      await expect(control).toBeFocused();
    }
  });

  test('a press on the label of a select only focuses it', async ({ page }) => {
    await openStory(page, 'forms-field--around-any-control');
    const select = page.getByRole('combobox', { name: 'Country' });
    await page.getByText('Country', { exact: true }).click();
    await expect(select).toBeFocused();
    await expect(page.getByRole('listbox')).toBeHidden();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('listbox', { name: 'Country' })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('a reset after a submit leaves no errors behind', async ({ page }) => {
    await openStory(page, 'forms-field--in-form');
    const name = page.getByRole('textbox', { name: 'Team name' });
    const invalid = page.locator('form [aria-invalid=true]');
    const errors = page.locator('[data-field-error]:not([data-leaving]):not(:empty)');

    await button(page, 'Create').click();
    await expect(invalid).not.toHaveCount(0);
    await button(page, 'Reset').click();
    await expect(invalid).toHaveCount(0);
    await expect(errors).toHaveCount(0);

    await name.fill('team');
    await page.getByRole('textbox', { name: 'Email' }).fill('team@example.com');
    await page.getByRole('checkbox', { name: 'Terms' }).click();
    await button(page, 'Create').click();
    await expect(page.locator('output')).toContainText('team');
    await button(page, 'Reset').click();
    await expect(name).toHaveValue('');
    await expect(page.getByRole('checkbox', { name: 'Terms' })).not.toBeChecked();
    // Past the timers of the controls, which put their values back late.
    await settle(page);
    await expect(invalid).toHaveCount(0);
    await expect(errors).toHaveCount(0);
  });

  test('a form with errors focuses the first of them', async ({ page }) => {
    await openStory(page, 'forms-field--in-form');
    await button(page, 'Create').click();
    const name = page.getByRole('textbox', { name: 'Team name' });
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expectFocusVisible(name, name.locator('..'));
    await expectNoAxeViolations(page);
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test('keeps focus, errors and icons visible', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours');
    await openStory(page, 'forms-field--states', { forcedColors: true });
    const input = page.locator('[data-testid=default-vertical] input');
    await tabTo(page, input);
    await expectFocusVisible(input, input.locator('..'));
    const invalid = page.locator('[data-testid=invalid-vertical] [data-field-control]');
    await expect(invalid).toHaveCSS('outline-style', 'solid');
    for (const state of ['invalid', 'valid', 'warning']) {
      await expect(
        page.locator(`[data-testid=${state}-vertical] [data-field-status] svg`),
      ).toBeVisible();
    }
  });
});

test.describe('right to left', () => {
  test('mirrors the columns, the marks and the icons', async ({ page }) => {
    await openStory(page, 'forms-field--states', { dir: 'rtl' });
    const root = page.locator('[data-testid=invalid-horizontal] [data-field]');
    const label = (await root.locator('> :first-child').boundingBox())!;
    const control = (await root.locator('> :last-child').boundingBox())!;
    expect(label.x).toBeGreaterThan(control.x + control.width);
    const icon = (await root.locator('[data-field-status] svg').boundingBox())!;
    expect(icon.x).toBeGreaterThan(control.x + control.width / 2);
  });
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);
  test('fits', async ({ page }) => {
    for (const story of ['forms', 'long-content', 'around-any-control']) {
      await openStory(page, `forms-field--${story}`);
      await expectNoHorizontalScroll(page);
    }
  });
});

test.describe('320px', () => {
  test.use(emulate.reflow);
  test('fits', async ({ page }) => {
    for (const story of ['forms', 'long-content', 'around-any-control', 'in-form']) {
      await openStory(page, `forms-field--${story}`);
      await expectNoHorizontalScroll(page);
    }
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);
  test('a tap on a label reaches its control', async ({ page }) => {
    await openStory(page, 'forms-field--around-any-control');
    await page.getByText('Reports', { exact: true }).tap();
    await expect(page.getByRole('switch', { name: 'Reports' })).not.toBeChecked();
    await expectTargetSize(page.getByRole('combobox'));
  });
});

test('the stories pass axe in both themes', async ({ page }) => {
  await checkStoriesA11y(page, 'Forms/Field');
});
