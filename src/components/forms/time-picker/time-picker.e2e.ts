import type { Locator, Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectFocusReturns,
  expectFocusTrapped,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  expectTargetSize,
  openStory,
  recordMotion,
  settle,
  swipe,
  systemColor,
  tabTo,
  test,
  type Recording,
} from '../../../test/browser';

const hour = (page: Page) => page.getByRole('spinbutton', { name: 'Hour' });
const minute = (page: Page) => page.getByRole('spinbutton', { name: 'Minute' });
const radio = (page: Page, name: string) => page.getByRole('radio', { name });
const popup = (page: Page) => page.getByRole('dialog');
const clock = (page: Page) => page.getByRole('button', { name: 'Choose time' });
const boxOf = async (locator: Locator) => (await locator.boundingBox())!;
// The lit layer: the one that is seen in the middle.
const row = (part: string, key: number) =>
  `[data-part=${part}] .time-wheel-inside [data-wheel-row="${key}"]`;

const centre = async (locator: Locator) => {
  const box = await boxOf(locator);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

/** How far from the middle of its drum a row of the wheel is drawn. */
const offset = (page: Page, part: string, key: number) =>
  page.locator(row(part, key)).first().evaluate((element) => {
    const drum = element.closest('[role=spinbutton]')!.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return Math.round(box.y + box.height / 2 - drum.y - drum.height / 2);
  });

/** The wheel has come to rest with this hour in the middle. */
const restsOn = async (page: Page, value: number) => {
  await expect(hour(page)).toHaveAttribute('aria-valuenow', String(value));
  await expect.poll(() => offset(page, 'hour', value)).toBe(0);
};

/**
 * The wheel is moved by script, a frame at a time. The recorder takes the CSS
 * transition of the focus ring for the length of the movement and times frames
 * by its own clock, so "unsettled" and "jump" say nothing here: a jump is caught
 * by how far a row goes in one step instead.
 */
async function expectRolls(recording: Recording, { allowReturn = false } = {}) {
  await expectSmooth(recording, { ignore: ['unsettled', 'jump'], allowReturn });
  for (const name of Object.keys(recording.settled)) {
    const middles = recording.frames.flatMap(({ targets }) => {
      const sample = targets[name];
      return sample ? [sample.y + sample.height / 2] : [];
    });
    const steps = middles.slice(1).map((at, index) => Math.abs(at - middles[index]!));
    // Half a row at the very most, and many places on the way.
    expect(Math.max(...steps)).toBeLessThan(21);
    expect(steps.filter((step) => step > 0.5).length).toBeGreaterThan(4);
  }
}

test.describe('design', () => {
  test('has the sizes of the three panels and the slot', async ({ page }) => {
    await openStory(page, 'forms-timepicker--types');
    const panel = (type: string) => page.locator(`[data-time-picker=${type}]`);
    expect(await boxOf(panel('wheel'))).toMatchObject({ width: 240, height: 220 });
    // A pixel over Figma's 189: the caption takes the line height of `body-xs`.
    expect(await boxOf(panel('typed'))).toMatchObject({ width: 240, height: 190 });
    expect(await boxOf(panel('slots'))).toMatchObject({ width: 300, height: 168 });
    expect(await boxOf(radio(page, '10:30'))).toMatchObject({ width: 84, height: 40 });
    expect(await boxOf(page.locator('[data-wheel-pill]'))).toMatchObject({
      width: 208,
      height: 44,
    });
    expect(await boxOf(page.locator('[data-time-box=hour]'))).toMatchObject({
      width: 84,
      height: 72,
    });
    // The rows of the wheel, from the middle.
    for (const [key, at] of [
      [12, -78],
      [13, -42],
      [14, 0],
      [15, 42],
      [16, 78],
    ] as const) {
      expect(await offset(page, 'hour', key)).toBe(at);
    }
    const sizes = await page
      .locator('[data-part=hour] [data-wheel-row="14"]')
      .first()
      .evaluate((element) => getComputedStyle(element).fontWeight);
    expect(sizes).toBe('600');
  });

  // With AM or PM, or "a. m.", a time is longer than the 64px pill was drawn for.
  for (const locale of ['en-US', 'es-ES']) {
    test(`keeps the preset times of a 12-hour clock off their ends, ${locale}`, async ({
      page,
    }) => {
      await openStory(page, 'forms-timepicker--playground', {
        args: { mode: 'typed', hourCycle: 'h12', locale },
      });
      const presets = page.getByRole('group', { name: 'Suggested times' }).getByRole('button');
      await expect(presets).toHaveCount(3);
      const panel = (await page.locator('[data-time-picker]').boundingBox())!;
      for (const preset of await presets.all()) {
        const room = await preset.evaluate((button) => {
          const text = button.querySelector('bdi')!.getBoundingClientRect();
          const around = button.getBoundingClientRect();
          return Math.min(text.left - around.left, around.right - text.right);
        });
        expect(room).toBeGreaterThanOrEqual(9.5);
        const box = (await preset.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(panel.x);
        expect(box.x + box.width).toBeLessThanOrEqual(panel.x + panel.width);
      }
    });
  }

  test('keeps the preset times of a 24-hour clock in one row', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground', {
      args: { mode: 'typed', locale: 'en-US' },
    });
    const presets = page.getByRole('group', { name: 'Suggested times' }).getByRole('button');
    await expect(presets).toHaveCount(3);
    for (const preset of await presets.all()) {
      expect(await boxOf(preset)).toMatchObject({ width: 64, height: 40 });
    }
  });

  test('has fields of three heights with a 16px or 20px clock', async ({ page }) => {
    await openStory(page, 'forms-timepicker--field-states');
    for (const [size, height, icon] of [
      ['sm', 32, 16],
      ['md', 40, 16],
      ['lg', 48, 20],
    ] as const) {
      const input = page.getByRole('textbox', { name: `${size} filled` });
      const field = input.locator('xpath=..');
      expect((await boxOf(field)).height).toBe(height);
      expect((await boxOf(field.locator('svg'))).width).toBe(icon);
    }
  });
});

test.describe('wheel', () => {
  test('rolls smoothly to the next row with a key', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground');
    await hour(page).focus();
    for (const key of ['ArrowUp', 'ArrowDown']) {
      await expectRolls(
        await recordMotion(page, {
          targets: { next: row('hour', 15), middle: row('hour', 14) },
          slowDown: 1,
          action: () => page.keyboard.press(key),
        }),
      );
    }
    await restsOn(page, 14);

    // Six rows at once: a row on its way up only ever goes up, through many places.
    const recording = await recordMotion(page, {
      targets: { row: row('hour', 20) },
      slowDown: 1,
      action: () => page.keyboard.press('PageUp'),
    });
    const tops = recording.frames.flatMap(({ targets }) => (targets.row ? [targets.row.y] : []));
    const middles = recording.frames.flatMap(({ targets }) =>
      targets.row ? [targets.row.y + targets.row.height / 2] : [],
    );
    expect(tops.length).toBeGreaterThan(4);
    expect(middles).toEqual([...middles].sort((a, b) => b - a));
    expect(new Set(middles).size).toBeGreaterThan(4);
    await restsOn(page, 20);
  });

  test('turns round without a jump when the way changes halfway', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground');
    await hour(page).focus();
    await expectRolls(
      await recordMotion(page, {
        targets: { row: row('hour', 14) },
        slowDown: 1,
        action: async () => {
          await page.keyboard.press('ArrowUp');
          await page.waitForTimeout(60);
          await page.keyboard.press('ArrowDown');
        },
      }),
      { allowReturn: true },
    );
    await restsOn(page, 14);
  });

  test('keeps up with keys pressed faster than it rolls', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground');
    await hour(page).focus();
    for (let press = 0; press < 30; press++) await page.keyboard.press('ArrowUp');
    await restsOn(page, (14 + 30) % 24);
    await minute(page).focus();
    for (let press = 0; press < 5; press++) await page.keyboard.press('ArrowDown');
    await expect(minute(page)).toHaveAttribute('aria-valuenow', '5');
    await expect.poll(() => offset(page, 'minute', 5)).toBe(0);
  });

  test('jumps to the ends and takes typing', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground');
    await hour(page).focus();
    await page.keyboard.press('End');
    await restsOn(page, 23);
    await page.keyboard.press('Home');
    await restsOn(page, 0);
    await page.keyboard.type('0745');
    await restsOn(page, 7);
    await expect(minute(page)).toBeFocused();
    await expect(minute(page)).toHaveAttribute('aria-valuenow', '45');
  });

  test('rolls with a mouse wheel, a row a notch, and not the page', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground');
    await page.setViewportSize({ width: 800, height: 200 });
    const at = await centre(hour(page));
    await page.mouse.move(at.x, at.y);
    await page.mouse.wheel(0, 100);
    await restsOn(page, 15);
    await page.mouse.wheel(0, -100);
    await page.mouse.wheel(0, -100);
    await page.mouse.wheel(0, -100);
    await restsOn(page, 12);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('follows the small steps of a trackpad and snaps to a row', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground');
    const at = await centre(hour(page));
    await page.mouse.move(at.x, at.y);
    for (let step = 0; step < 12; step++) await page.mouse.wheel(0, 8);
    // 96px are a little over two rows of 42px.
    await restsOn(page, 16);
  });

  test('can be dragged, flung and clicked', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground');
    const at = await centre(hour(page));

    // A slow drag: the finger rests before it lifts.
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.mouse.move(at.x, at.y - 84, { steps: 6 });
    expect(await offset(page, 'hour', 16)).toBe(0);
    await page.waitForTimeout(150);
    await page.mouse.up();
    await restsOn(page, 16);

    // A click on the row above and the one two rows below.
    await page.mouse.click(at.x, at.y - 42);
    await restsOn(page, 15);
    await page.mouse.click(at.x, at.y + 78);
    await restsOn(page, 17);

    // A fling goes on past where the pointer let go, two rows on. Paced, as a
    // hand is: moves sent at once would send the drum all the way round.
    await page.mouse.move(at.x, at.y + 40);
    await page.mouse.down();
    for (const by of [20, 0, -20, -40]) {
      await page.waitForTimeout(20);
      await page.mouse.move(at.x, at.y + by);
    }
    await page.mouse.up();
    await expect
      .poll(async () => Number(await hour(page).getAttribute('aria-valuenow')))
      .toBeGreaterThan(19);
    const value = Number(await hour(page).getAttribute('aria-valuenow'));
    await restsOn(page, value);
  });

  test('can be caught while it rolls', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground');
    const at = await centre(hour(page));
    await page.mouse.move(at.x, at.y + 80);
    await page.mouse.down();
    await page.mouse.move(at.x, at.y - 80, { steps: 2 });
    await page.mouse.up();
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.mouse.up();
    // Whatever row it was caught at is the one picked, and it sits on it.
    await settle(page);
    await page.waitForTimeout(100);
    const value = Number(await hour(page).getAttribute('aria-valuenow'));
    await restsOn(page, value);
  });

  test('stops at the end of a short drum', async ({ page }) => {
    await openStory(page, 'forms-timepicker--twelve-hour');
    const half = page.getByRole('spinbutton', { name: 'AM or PM' });
    const at = await centre(half);
    await page.mouse.move(at.x, at.y);
    await page.mouse.wheel(0, 300);
    await expect(half).toHaveAttribute('aria-valuetext', 'PM');
    await page.mouse.wheel(0, -100);
    await expect(half).toHaveAttribute('aria-valuetext', 'AM');
  });

  test('takes focus from the keyboard, and shows it', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground');
    await tabTo(page, hour(page));
    await expectFocusVisible(hour(page));
    await tabTo(page, minute(page));
    await expectFocusVisible(minute(page));
    await expectTargetSize(page.getByRole('spinbutton'));
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('only ever stands on a row', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground', { reducedMotion: true });
    await hour(page).focus();
    await page.keyboard.press('ArrowUp');
    expect(await offset(page, 'hour', 15)).toBe(0);

    const at = await centre(hour(page));
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    for (const [by, value, off] of [
      [10, 15, 0],
      [30, 16, 0],
      [50, 16, 0],
    ] as const) {
      await page.mouse.move(at.x, at.y - by);
      expect(await offset(page, 'hour', value)).toBe(off);
    }
    await page.mouse.up();
    await restsOn(page, 16);
    await page.mouse.wheel(0, 100);
    await restsOn(page, 17);
  });

  test('opens the popup and the sheet without moving them', async ({ page }) => {
    for (const story of ['field-playground', 'mobile-sheet']) {
      await openStory(page, `forms-timepicker--${story}`, { reducedMotion: true });
      await expectSmooth(
        await recordMotion(page, {
          targets: { popup: '[role=dialog]' },
          action: async () => {
            await clock(page).click();
            await popup(page).waitFor();
          },
        }),
        { reducedMotion: true },
      );
    }
  });
});

test.describe('popup', () => {
  test('opens and closes smoothly, and gives the focus back', async ({ page }) => {
    await openStory(page, 'forms-timepicker--field-playground');
    const targets = { popup: '[role=dialog]' };
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: async () => {
          await clock(page).click();
          await popup(page).waitFor();
        },
      }),
    );
    await expect(hour(page)).toBeFocused();
    await expectNoAxeViolations(page);
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: async () => {
          await page.keyboard.press('Escape');
          await popup(page).waitFor({ state: 'hidden' });
        },
      }),
    );
    await expect(clock(page)).toBeFocused();
    await expectFocusReturns(clock(page), popup(page));
  });

  test('turns round when closed while it opens', async ({ page }) => {
    await openStory(page, 'forms-timepicker--field-playground');
    await expectSmooth(
      await recordMotion(page, {
        targets: { popup: '[role=dialog]' },
        action: async () => {
          await clock(page).click();
          await page.waitForTimeout(60);
          await page.keyboard.press('Escape');
          await popup(page).waitFor({ state: 'hidden' });
        },
      }),
      // Turning back is meant to move against the first direction.
      { ignore: ['jitter', 'backward'] },
    );
  });

  test('sits under the field, centred on it', async ({ page }) => {
    await openStory(page, 'forms-timepicker--field-playground');
    await clock(page).click();
    await settle(page);
    const field = await boxOf(page.locator('[data-field-control]'));
    const panel = await boxOf(popup(page));
    expect(panel.y - (field.y + field.height)).toBe(8);
    expect(Math.abs(panel.x + panel.width / 2 - (field.x + field.width / 2))).toBeLessThanOrEqual(1);
    expect(panel).toMatchObject({ width: 240, height: 220 });
  });

  test('closes when the focus or a press leaves it', async ({ page }) => {
    await openStory(page, 'forms-timepicker--field-playground');
    await clock(page).click();
    await expect(hour(page)).toBeFocused();
    await page.mouse.click(500, 300);
    await expect(popup(page)).toBeHidden();
  });

  test('holds slots and typed boxes, and takes what is picked', async ({ page }) => {
    await openStory(page, 'forms-timepicker--field-slots-popup');
    const input = page.getByRole('textbox', { name: 'Start time' });
    await clock(page).click();
    await expect(radio(page, '09:00')).toBeFocused();
    await expectNoAxeViolations(page);
    await radio(page, '11:00').click();
    await expect(popup(page)).toBeHidden();
    await expect(input).toHaveValue('11:00');

    await openStory(page, 'forms-timepicker--field-typed-popup', { theme: 'dark' });
    await clock(page).click();
    await expect(hour(page)).toBeFocused();
    await expectNoAxeViolations(page);
    await page.keyboard.type('0815');
    await expect(input).toHaveValue('08:15');
  });

  test('stacks over a dialog, and Escape closes it alone', async ({ page }) => {
    await openStory(page, 'forms-timepicker--in-dialog');
    await page.getByRole('button', { name: 'New meeting' }).click();
    const dialog = page.getByRole('dialog', { name: 'New meeting' });
    await expect(dialog).toBeVisible();
    await settle(page);

    await clock(page).first().click();
    const picker = page.getByRole('dialog', { name: 'Start time' });
    await expect(picker).toBeVisible();
    await settle(page);
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('textbox', { name: 'Start time' })).toHaveValue('15:30');
    await page.keyboard.press('Escape');
    await expect(picker).toBeHidden();
    await expect(dialog).toBeVisible();
    await expect(clock(page).first()).toBeFocused();

    await clock(page).nth(1).click();
    const sheet = page.getByRole('dialog', { name: 'Reminder' });
    await expect(sheet).toBeVisible();
    await settle(page);
    await expectFocusTrapped(page, sheet);
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(dialog).toBeVisible();
  });
});

test.describe('sheet', () => {
  test.use({ viewport: { width: 360, height: 640 } });

  test('slides up and down, 8px from the edges', async ({ page }) => {
    await openStory(page, 'forms-timepicker--mobile-sheet');
    const targets = { popup: '[role=dialog]' };
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: async () => {
          await clock(page).click();
          await popup(page).waitFor();
        },
      }),
    );
    await settle(page);
    const sheet = await boxOf(popup(page));
    expect([sheet.x, sheet.width, 640 - sheet.y - sheet.height]).toEqual([8, 344, 8]);
    // A pixel over Figma's 327, from the line height of the title.
    expect(sheet.height).toBe(328);
    await expectFocusTrapped(page, popup(page));
    await expectNoAxeViolations(page);
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: async () => {
          await page.getByRole('button', { name: 'Done' }).click();
          await popup(page).waitFor({ state: 'hidden' });
        },
      }),
    );
  });

  test('opens from a press on the field itself', async ({ page }) => {
    await openStory(page, 'forms-timepicker--mobile-sheet');
    const input = page.getByRole('textbox', { name: 'Reminder' });
    await input.click();
    await expect(popup(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(popup(page)).toBeHidden();
    await expect(input).toBeFocused();
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('drags the wheel in a sheet without moving the sheet', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'swipes are sent through CDP');
    await openStory(page, 'forms-timepicker--mobile-sheet');
    await clock(page).tap();
    await expect(popup(page)).toBeVisible();
    await settle(page);
    const before = await boxOf(popup(page));
    const at = await centre(hour(page));
    await swipe(page, { x: at.x, y: at.y - 40 }, { x: at.x, y: at.y + 90 });
    await expect
      .poll(async () => Number(await hour(page).getAttribute('aria-valuenow')))
      .toBeLessThan(12);
    await expect(popup(page)).toBeVisible();
    expect(await boxOf(popup(page))).toEqual(before);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('takes taps', async ({ page }) => {
    await openStory(page, 'forms-timepicker--types');
    await radio(page, '11:00').tap();
    await expect(radio(page, '11:00')).toBeChecked();
    await page.getByRole('button', { name: '18:00' }).tap();
    await expect(page.locator('[data-time-box=hour] input')).toHaveValue('18');
    const at = await centre(page.locator('[data-part=hour]'));
    await page.touchscreen.tap(at.x, at.y + 42);
    await expect(page.locator('[data-part=hour]')).toHaveAttribute('aria-valuenow', '15');
  });
});

test('fades in what is wrong with typed text, and takes it back', async ({ page }) => {
  await openStory(page, 'forms-timepicker--field-playground');
  const input = page.getByRole('textbox', { name: 'Start time' });
  const message = page.getByText('Enter a time such as 14:30', { exact: true });
  await input.fill('later');
  await expect(message).toHaveCount(0);
  const targets = { message: 'p[data-field-error]' };
  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: async () => {
        await page.keyboard.press('Tab');
        await message.waitFor();
      },
    }),
  );
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expectNoAxeViolations(page);
  await settle(page);
  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: async () => {
        await input.fill('15:00');
        await message.waitFor({ state: 'detached' });
      },
    }),
  );
  await expect(input).not.toHaveAttribute('aria-invalid', 'true');
});

test.describe('typed', () => {
  test('keeps only the keys it takes from the browser', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground', { args: { mode: 'typed' } });
    await hour(page).focus();
    await page.evaluate(() => {
      const kept: string[] = [];
      window.addEventListener('keydown', (event) => {
        if (event.defaultPrevented) kept.push(event.key);
      });
      Object.assign(window, { kept });
    });
    for (const key of ['F1', 'F5', 'F12', 'ContextMenu', 'x', 'ArrowUp']) {
      await page.keyboard.press(key);
    }
    expect(await page.evaluate(() => (window as unknown as { kept: string[] }).kept)).toEqual([
      'x',
      'ArrowUp',
    ]);
    await expect(hour(page)).toHaveValue('15');
  });

  test('cross-fades its digits and the box that is active', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground', { args: { mode: 'typed' } });
    await hour(page).focus();
    await expectSmooth(
      await recordMotion(page, {
        targets: { digits: '[data-time-box=hour] [aria-hidden] [data-starting-style]' },
        action: async () => {
          await page.keyboard.press('ArrowUp');
          await page.locator('[data-time-box=hour]').getByText('15').waitFor();
        },
      }),
      { ignore: ['missing'] },
    );
    await expect(hour(page)).toHaveValue('15');
  });

  test('shows which box has the focus, and the presets theirs', async ({ page }) => {
    await openStory(page, 'forms-timepicker--playground', { args: { mode: 'typed' } });
    await tabTo(page, hour(page));
    await expectFocusVisible(hour(page), page.locator('[data-time-box=hour]'));
    await tabTo(page, minute(page));
    await expectFocusVisible(minute(page), page.locator('[data-time-box=minute]'));
    await tabTo(page, page.getByRole('button', { name: '09:00' }));
    await expectFocusVisible(page.getByRole('button', { name: '09:00' }));
  });
});

test.describe('slots', () => {
  test('cross-fades another list and eases the height', async ({ page }) => {
    await openStory(page, 'forms-timepicker--slots-change');
    const next = page.getByRole('button', { name: 'Next day' });
    const targets = { panel: '[data-time-picker]' };
    for (const first of ['08:00', 'No times available', '09:00']) {
      await expectSmooth(
        await recordMotion(page, {
          targets,
          action: async () => {
            await next.click();
            await page.getByText(first).first().waitFor();
          },
        }),
      );
      await settle(page);
    }
    await expect(page.getByRole('radio')).toHaveCount(9);
  });

  // Opacities alone do not show it: Chromium painted neither list until the end.
  test('paints the lists halfway through, the old one where it was', async ({ page }) => {
    await openStory(page, 'forms-timepicker--slots-change');
    // The box the fade copies, with the list inside.
    const list = page.locator('[data-time-picker] [role=radiogroup]').locator('..');
    const before = await boxOf(list);
    await page.evaluate(() =>
      document.documentElement.style.setProperty('--lurt-duration-base', '60s'),
    );
    await page.getByRole('button', { name: 'Next day' }).click();
    const copy = page.locator('[data-leaving]');
    await copy.waitFor();
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) {
        animation.pause();
        animation.currentTime = Number(animation.effect!.getComputedTiming().duration) / 2;
      }
    });

    const old = await boxOf(copy);
    expect([old.x, old.y, old.width]).toEqual([before.x, before.y, before.width]);

    // The darkest red channel of the first row, where both days have times.
    const png = await page.screenshot({ clip: { ...before, height: 40 } });
    const darkest = await page.evaluate(async (data) => {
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
    expect(darkest, 'the times are painted').toBeLessThan(100);
  });

  test('scrolls a long list, opened at the chosen time', async ({ page }) => {
    await openStory(page, 'forms-timepicker--many-slots');
    await expect(radio(page, '14:30')).toBeInViewport();
    expect((await boxOf(page.locator('[data-time-picker]'))).height).toBe(336);
    await tabTo(page, radio(page, '14:30'));
    await expectFocusVisible(radio(page, '14:30'));
    await page.keyboard.press('End');
    await expect(radio(page, '23:45')).toBeFocused();
    await expect(radio(page, '23:45')).toBeInViewport();
  });

  test('books the slot that is chosen', async ({ page }) => {
    await openStory(page, 'forms-timepicker--booking');
    await tabTo(page, radio(page, '10:30'));
    await page.keyboard.press('ArrowRight');
    await page.getByRole('button', { name: 'Confirm 11:00' }).click();
    await expect(page.getByRole('status')).toHaveText('Booked for 11:00');
    await expectTargetSize(page.getByRole('radio'));
  });
});

test.describe('forms', () => {
  test('validates, submits "HH:mm" and resets', async ({ page }) => {
    await openStory(page, 'forms-timepicker--in-form');
    const input = page.getByRole('textbox', { name: 'Start' });
    const output = page.locator('output');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(input).toBeFocused();
    await expect(output).toBeEmpty();
    await input.fill('08:00');
    await page.getByRole('button', { name: 'Send' }).click();
    expect(await input.evaluate((element: HTMLInputElement) => element.validationMessage)).toBe(
      'Choose 09:00 or later',
    );
    await input.fill('9:30');
    await radio(page, '10:00').click();
    await input.press('Enter');
    await expect(output).toHaveText('start=09%3A30&end=17%3A00&call=10%3A00');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(input).toHaveValue('');
    await expect(radio(page, '10:00')).not.toBeChecked();
  });

  test('shows what is missing with a Form', async ({ page }) => {
    await openStory(page, 'forms-timepicker--in-base-form');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByRole('textbox', { name: 'Start' })).toBeFocused();
    await expect(page.locator('[data-field-error]')).toHaveCount(2);
  });
});

test.describe('right to left', () => {
  test('mirrors the slots and their arrows, not the digits', async ({ page }) => {
    await openStory(page, 'forms-timepicker--types', { dir: 'rtl' });
    const first = await boxOf(radio(page, '09:00'));
    const second = await boxOf(radio(page, '09:30'));
    expect(first.x).toBeGreaterThan(second.x);
    await radio(page, '10:30').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(radio(page, '11:00')).toBeFocused();

    const [h, m] = [page.locator('[data-part=hour]'), page.locator('[data-part=minute]')];
    expect((await boxOf(h)).x).toBeLessThan((await boxOf(m)).x);
    const boxes = page.locator('[data-time-box]');
    expect((await boxOf(boxes.first())).x).toBeLessThan((await boxOf(boxes.last())).x);
    await h.focus();
    await page.keyboard.press('ArrowRight');
    await expect(m).toBeFocused();
  });

  test('starts the field at the right', async ({ page }) => {
    await openStory(page, 'forms-timepicker--field-playground', { dir: 'rtl' });
    const input = page.getByRole('textbox');
    await expect(input).toHaveCSS('text-align', 'right');
    expect((await boxOf(clock(page))).x).toBeGreaterThan((await boxOf(input)).x);
  });
});

test.describe('reflow at 320px', () => {
  test.use(emulate.reflow);

  test('fits', async ({ page }) => {
    for (const story of ['types', 'booking', 'field-states', 'twelve-hour', 'in-form']) {
      await openStory(page, `forms-timepicker--${story}`);
      await expectNoHorizontalScroll(page);
    }
    await openStory(page, 'forms-timepicker--types');
    await expectTargetSize(page.getByRole('radio'));
  });

  test('keeps the popups on screen', async ({ page }) => {
    for (const story of ['field-slots-popup', 'field-playground', 'field-typed-popup']) {
      await openStory(page, `forms-timepicker--${story}`, { dir: 'rtl' });
      await clock(page).click();
      await settle(page);
      const panel = await boxOf(popup(page));
      expect(panel.x).toBeGreaterThanOrEqual(0);
      expect(panel.x + panel.width).toBeLessThanOrEqual(320);
      await expectNoHorizontalScroll(page);
    }
  });
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('fits', async ({ page }) => {
    await openStory(page, 'forms-timepicker--types');
    await expectNoHorizontalScroll(page);
    await openStory(page, 'forms-timepicker--mobile-sheet');
    await clock(page).click();
    await settle(page);
    await page.getByRole('button', { name: 'Done' }).scrollIntoViewIfNeeded();
    await expect(page.getByRole('button', { name: 'Done' })).toBeInViewport();
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('rings the clock of a field only when it has focus', async ({ page }) => {
    await openStory(page, 'forms-timepicker--field-playground', { forcedColors: true });
    await expect(clock(page)).toHaveCSS('outline-style', 'none');
    await tabTo(page, clock(page));
    await expectFocusVisible(clock(page));
  });

  test('keeps the pill, the chosen slot and the focus', async ({ page }) => {
    await openStory(page, 'forms-timepicker--types', { forcedColors: true });
    const highlight = await systemColor(page, 'Highlight');
    await expect(page.locator('[data-wheel-pill]')).toHaveCSS('border-top-color', highlight);
    await expect(radio(page, '10:30')).toHaveCSS('background-color', highlight);
    const drum = hour(page).first();
    // Nothing rings a drum or the clock at rest.
    await expect(drum).toHaveCSS('outline-style', 'none');
    await tabTo(page, drum);
    await expectFocusVisible(drum, drum.locator(':scope > span'));
    await tabTo(page, page.locator('[data-time-box=hour] input'));
    await expectFocusVisible(
      page.locator('[data-time-box=hour] input'),
      page.locator('[data-time-box=hour]'),
    );
    await tabTo(page, radio(page, '10:30'));
    await expectFocusVisible(radio(page, '10:30'));
    await expect(radio(page, '10:30')).toHaveCSS('outline-style', 'solid');
  });
});

test('stories are accessible with their popups open', async ({ page }) => {
  await checkStoriesA11y(page, 'Forms/TimePicker', {
    prepare: async (_, story) => {
      if (/field-(playground|typed|slots)|mobile-sheet/.test(story.id)) {
        await clock(page).click();
        await popup(page).waitFor();
        await settle(page);
      }
    },
  });
});
