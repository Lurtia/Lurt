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
  recordMotion,
  settle,
  systemColor,
  tabTo,
  test,
  type Recording,
} from '../../../test/browser';

const box = (page: Page) => page.getByRole('spinbutton');
const plus = (page: Page) => page.getByRole('button', { name: 'Increase' });
const minus = (page: Page) => page.getByRole('button', { name: 'Decrease' });
const control = (page: Page) => page.locator('[data-field-control]');
const boxOf = async (locator: Locator) => (await locator.boundingBox())!;

const roll = { value: '[role=spinbutton]', ghost: '[data-number-input-ghost]' };

/**
 * A roll begins with the copy taking over from the input, which starts again
 * unseen. Checks that nothing visible changes in that frame, and hands on the
 * frames from there, where each of the two is one movement.
 */
function fromHandOver(recording: Recording) {
  const start = recording.frames.findIndex((frame) => frame.animating);
  expect(start, 'nothing was animated').toBeGreaterThan(0);
  const before = recording.frames[start - 1]!.targets.value!;
  const { value, ghost } = recording.frames[start]!.targets;
  expect(ghost!.opacity).toBeGreaterThan(0.95);
  expect(Math.abs(ghost!.y - before.y)).toBeLessThanOrEqual(0.5);
  expect(value!.opacity).toBeLessThan(0.05);
  return { ...recording, frames: recording.frames.slice(start) };
}

test('is a spinbutton with named buttons', async ({ page }) => {
  await openStory(page, 'forms-numberinput--playground', { args: { label: 'Seats' } });
  await expect(page.getByRole('spinbutton', { name: 'Seats' })).toHaveAttribute(
    'aria-valuenow',
    '1',
  );
  await expect(plus(page)).toBeVisible();
  await expect(minus(page)).toBeVisible();
});

test('has the sizes of the design', async ({ page }) => {
  await openStory(page, 'forms-numberinput--all-states');
  for (const [size, width, height, button, icon, font, line] of [
    ['sm', 112, 32, 24, 14, '13px', [33, 46]],
    ['md', 136, 40, 32, 16, '14px', [41, 54]],
    ['lg', 160, 48, 40, 16, '16px', [49, 62]],
  ] as const) {
    const cell = page.getByTestId(`default-${size}`);
    const field = await boxOf(cell.locator('[data-field-control]'));
    const down = await boxOf(cell.getByRole('button').first());
    const up = await boxOf(cell.getByRole('button').last());
    expect([field.width, field.height]).toEqual([width, height]);
    expect([down.width, down.height]).toEqual([button, button]);
    expect(down.x - field.x).toBe(4);
    expect(down.y - field.y).toBe(4);
    expect(field.x + field.width - (up.x + up.width)).toBe(4);
    expect((await boxOf(cell.locator('svg').first())).width).toBe(icon);
    await expect(cell.getByRole('spinbutton')).toHaveCSS('font-size', font);
    await expect(cell.getByRole('spinbutton')).toHaveCSS('font-weight', '600');

    const loading = page.getByTestId(`loading-${size}`);
    const around = await boxOf(loading.locator('[data-field-control]'));
    const stripe = await boxOf(loading.locator('[data-field-loading]'));
    expect([stripe.x - around.x, stripe.width]).toEqual(line);
    expect(around.y + around.height - (stripe.y + stripe.height)).toBe(5);
  }
});

test('shows where the keyboard is, and takes the keys', async ({ page }) => {
  await openStory(page, 'forms-numberinput--playground');
  await tabTo(page, box(page));
  await expect(control(page)).toHaveCSS(
    'outline-color',
    await systemColor(page, 'var(--lurt-accent)'),
  );
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('PageUp');
  await expect(box(page)).toHaveValue('12');
  await page.keyboard.press('PageDown');
  await page.keyboard.press('Shift+ArrowDown');
  await expect(box(page)).toHaveValue('0');
  await page.keyboard.press('End');
  await expect(box(page)).toHaveValue('20');
  await expect(plus(page)).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Home');
  await expect(box(page)).toHaveValue('0');
  // One stop: the buttons have their keys on the input.
  await page.keyboard.press('Tab');
  await expect(plus(page)).not.toBeFocused();
  await expect(minus(page)).not.toBeFocused();
});

test('focuses the input on a press of a button, and repeats while it is held', async ({ page }) => {
  await openStory(page, 'forms-numberinput--playground');
  await plus(page).click();
  await expect(box(page)).toBeFocused();
  await expect(box(page)).toHaveValue('2');

  await plus(page).hover();
  await page.mouse.down();
  await expect.poll(async () => Number(await box(page).inputValue())).toBeGreaterThan(8);
  await page.mouse.up();
  const stopped = await box(page).inputValue();
  await page.waitForTimeout(300);
  await expect(box(page)).toHaveValue(stopped);
});

test('keeps the focus on a button that reaches its limit', async ({ page }) => {
  await openStory(page, 'forms-numberinput--playground', { args: { max: 2 } });
  // Where a screen reader puts it.
  await plus(page).focus();
  await plus(page).evaluate((button: HTMLButtonElement) => button.click());
  await expect(box(page)).toHaveValue('2');
  await expect(plus(page)).toHaveAttribute('aria-disabled', 'true');
  await settle(page);
  await expect(plus(page)).toBeFocused();
  await expectFocusVisible(plus(page));
});

test('rolls a new value in and the old one out, by the way it went', async ({ page }) => {
  await openStory(page, 'forms-numberinput--playground', { args: { size: 'md' } });
  for (const [button, below] of [
    [plus(page), true],
    [minus(page), false],
  ] as const) {
    await button.hover();
    await settle(page);
    const recording = await recordMotion(page, { targets: roll, action: () => button.click() });
    const rest = recording.settled.value!.y;
    const after = fromHandOver(recording);
    const first = after.frames[0]!.targets.value!.y;
    expect(below ? first - rest : rest - first).toBeGreaterThan(5);
    await expectSmooth(after);
    await expect(page.locator('[data-number-input-ghost]')).toHaveText('');
  }
});

test('shows values that come fast as they are, and ends on the right one', async ({ page }) => {
  await openStory(page, 'forms-numberinput--playground');
  await box(page).focus();
  for (let press = 0; press < 12; press++) await page.keyboard.press('ArrowUp');
  await expect(box(page)).toHaveValue('13');
  await settle(page);
  await expect(box(page)).toHaveCSS('opacity', '1');
  await expect(box(page)).toHaveCSS('translate', 'none');
  await expect(page.locator('[data-number-input-ghost]')).toHaveCSS('opacity', '0');

  await page.keyboard.press('Control+a');
  await page.keyboard.type('7');
  expect(await page.evaluate(() => document.getAnimations().map((animation) => animation.id))).toEqual(
    expect.not.arrayContaining(['roll']),
  );
});

test('fades a button out at its limit and back', async ({ page }) => {
  await openStory(page, 'forms-numberinput--playground', { args: { max: 2 } });
  // Slow enough to be seen on any machine.
  await page.addStyleTag({ content: ':root { --lurt-duration-quick: 2s !important; }' });
  await plus(page).hover();
  await settle(page);
  for (const press of [plus(page), minus(page)]) {
    await press.click();
    const properties = await plus(page).evaluate((button) =>
      button.getAnimations().map((animation) => (animation as CSSTransition).transitionProperty),
    );
    expect(properties).toContain('background-color');
    expect(properties).toContain('color');
    await settle(page);
  }
});

test('cross-fades the helper with the error', async ({ page }) => {
  await openStory(page, 'forms-numberinput--motion');
  await box(page).focus();
  const targets = { error: '#storybook-root [data-field-error]:not([data-leaving])' };
  const change = (value: string) =>
    recordMotion(page, { targets, action: () => box(page).fill(value) });
  await expectSmooth(await change(''));
  await expect(page.getByText('Enter a number.')).toBeVisible();
  await settle(page);
  await expectSmooth(await change('4'));
  await expect(page.getByText('Up to 8.')).toBeVisible();
});

test('stays in place while loading starts', async ({ page }) => {
  await openStory(page, 'forms-numberinput--motion');
  const places = async () => [await boxOf(box(page)), await boxOf(plus(page))];
  const resting = await places();
  await plus(page).click();
  await expect(page.locator('[data-field-loading]')).toHaveCount(1);
  await expect(box(page)).toHaveAttribute('aria-busy', 'true');
  await settle(page);
  expect(await places()).toEqual(resting);
  await expect(page.locator('[data-field-loading]')).toHaveCount(0);
});

test('submits its number with Enter and resets', async ({ page }) => {
  await openStory(page, 'forms-numberinput--in-form');
  const seats = page.getByRole('spinbutton', { name: 'Seats' });
  const rooms = page.getByRole('spinbutton', { name: 'Rooms' });
  await rooms.fill('3');
  await seats.fill('5');
  await seats.press('Enter');
  await expect(page.locator('output')).toHaveText('{"seats":5,"rooms":3}');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(seats).toHaveValue('2');
  await expect(rooms).toHaveValue('');
});

test('reports an empty required field on submit', async ({ page }) => {
  await openStory(page, 'forms-numberinput--in-form');
  await page.getByRole('button', { name: 'Order' }).click();
  const rooms = page.getByRole('spinbutton', { name: 'Rooms' });
  await expect(rooms).toBeFocused();
  await expect(rooms).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('output')).toHaveText('');
  await settle(page);
  await expectNoAxeViolations(page);
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);
  test('only cross-fades the value', async ({ page }) => {
    await openStory(page, 'forms-numberinput--playground');
    await plus(page).hover();
    await settle(page);
    const recording = await recordMotion(page, { targets: roll, action: () => plus(page).click() });
    await expectSmooth(fromHandOver(recording), { reducedMotion: true });
    await expect(box(page)).toHaveValue('2');
  });
});

test.describe('right to left', () => {
  test('puts plus on the left and keeps the keys and digits', async ({ page }) => {
    await openStory(page, 'forms-numberinput--playground', { dir: 'rtl', args: { min: -20 } });
    expect((await boxOf(plus(page))).x).toBeLessThan((await boxOf(minus(page))).x);
    await box(page).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(box(page)).toHaveValue('-2');
    await expect(box(page)).toHaveCSS('direction', 'ltr');
    await page.keyboard.press('ArrowUp');
    await expect(box(page)).toHaveValue('-1');
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);
  test('takes taps and leaves the keyboard down', async ({ page }) => {
    await openStory(page, 'forms-numberinput--playground');
    await plus(page).tap();
    await plus(page).tap();
    await expect(box(page)).toHaveValue('3');
    await minus(page).tap();
    await expect(box(page)).toHaveValue('2');
    await expect(box(page)).not.toBeFocused();
    await expect(plus(page)).toHaveCSS('touch-action', 'manipulation');
  });

  test('repeats while a finger holds a button', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'CDP is Chromium only');
    await openStory(page, 'forms-numberinput--playground');
    const { x, y, width, height } = await boxOf(plus(page));
    const session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: x + width / 2, y: y + height / 2 }],
    });
    await expect.poll(async () => Number(await box(page).inputValue())).toBeGreaterThan(5);
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const stopped = await box(page).inputValue();
    await page.waitForTimeout(300);
    await expect(box(page)).toHaveValue(stopped);
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test('keeps the edge, the focus and what is unavailable', async ({ page }) => {
    await openStory(page, 'forms-numberinput--all-states');
    const gray = await systemColor(page, 'GrayText');
    const off = page.getByTestId('disabled-md');
    await expect(off.locator('[data-field-control]')).toHaveCSS('border-top-color', gray);
    await expect(off.getByRole('button').first()).toHaveCSS('color', gray);
    await expect(off.getByRole('spinbutton')).toHaveCSS('color', gray);

    await openStory(page, 'forms-numberinput--playground', { args: { max: 1 } });
    await expect(plus(page)).toHaveCSS('color', gray);
    await expect(control(page)).toHaveCSS('border-top-style', 'solid');
    await box(page).focus();
    await expect(control(page)).toHaveCSS('outline-style', 'solid');
    await expect(control(page)).toHaveCSS('outline-color', await systemColor(page, 'Highlight'));
  });
});

for (const [name, settings] of [
  ['200% zoom', emulate.zoom200],
  ['320px', emulate.reflow],
] as const) {
  test.describe(name, () => {
    test.use(settings);
    test('fits, with buttons big enough', async ({ page }) => {
      for (const story of ['settings', 'formats', 'long-content', 'in-field']) {
        await openStory(page, `forms-numberinput--${story}`);
        await expectNoHorizontalScroll(page);
        await expectTargetSize(page.getByRole('button'));
      }
    });
  });
}

test('has no violations in the dark', async ({ page }) => {
  await openStory(page, 'forms-numberinput--settings', { theme: 'dark' });
  await expectNoAxeViolations(page);
});
