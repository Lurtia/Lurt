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
  systemColor,
  tabTo,
  test,
  type Recording,
} from '../../../test/browser';

const card = (page: Page) => page.locator('[data-chat-composer]');
const box = (page: Page) => page.getByRole('textbox');
const send = (page: Page) => page.getByRole('button', { name: 'Send message' });
const attach = (page: Page) => page.getByRole('button', { name: 'Attach file' });
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const line = (page: Page) => page.locator('[data-field-loading]');

const boxOf = async (locator: Locator) => (await locator.boundingBox())!;
const playground = 'data-chatcomposer--playground';
const motion = 'data-chatcomposer--motion';

/** What moves when the composer changes size; the pills are added as needed. */
const targets = {
  card: '[data-chat-composer]',
  send: '[data-chat-composer] button[type=submit]',
  area: '[data-composer-text] > div',
};

/** The sizes a target went through: more than the two ends means it eased. */
const heights = (recording: Recording, name = 'card') =>
  new Set(recording.frames.flatMap((frame) => frame.targets[name]?.height.toFixed(0) ?? [])).size;

/** The send button keeps its place above the bottom edge in every frame. */
function expectButtonAtBottom(recording: Recording) {
  for (const { targets } of recording.frames) {
    const { card: outer, send: button } = targets;
    expect(outer!.y + outer!.height - button!.y - button!.height).toBeCloseTo(6, 0);
  }
}

const textFile = { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('a') };

test('has the measurements of the design', async ({ page }) => {
  await openStory(page, 'data-chatcomposer--all-states');
  const cell = (state: string) => page.getByTestId(state);
  for (const state of ['Empty', 'Typing', 'Loading']) {
    const form = cell(state).locator('form');
    const outer = await boxOf(form);
    const clip = await boxOf(cell(state).getByRole('button', { name: 'Attach file' }));
    const button = await boxOf(cell(state).getByRole('button', { name: 'Send message' }));
    const text = await boxOf(cell(state).locator('[data-composer-text]'));
    expect([outer.width, outer.height]).toEqual([320, 44]);
    expect([clip.x - outer.x, clip.y - outer.y, clip.width, clip.height]).toEqual([6, 6, 32, 32]);
    expect([text.x - outer.x, text.width, text.height]).toEqual([44, 232, 32]);
    expect([outer.x + outer.width - button.x - button.width, button.width]).toEqual([6, 32]);
    await expect(form).toHaveCSS('border-top-left-radius', '22px');
  }

  const attaching = cell('Attaching').locator('form');
  const outer = await boxOf(attaching);
  const pill = await boxOf(attaching.locator('[data-attachment]'));
  expect(outer.height).toBe(96);
  expect([pill.x - outer.x, pill.y - outer.y, pill.height]).toEqual([6, 6, 44]);
  expect(Math.abs(pill.width - 152)).toBeLessThan(2);
  await expect(attaching).toHaveCSS('border-top-left-radius', '28px');
  await expect(attaching).toHaveCSS('border-bottom-right-radius', '28px');

  const loading = cell('Loading').locator('form');
  const around = await boxOf(loading);
  const bar = await boxOf(loading.locator('[data-field-loading]'));
  expect([bar.x - around.x, bar.width, bar.height]).toEqual([44, 232, 2]);
  expect(around.y + around.height - bar.y - bar.height).toBe(5);
});

test('lights the send button up once there is something to send', async ({ page }) => {
  await openStory(page, playground);
  const colour = () => send(page).evaluate((button) => getComputedStyle(button).backgroundColor);
  const resting = await colour();
  await expect(send(page)).toHaveAttribute('aria-disabled', 'true');
  await box(page).fill('a');
  await settle(page);
  expect(await colour()).not.toBe(resting);
  await expect(send(page)).not.toHaveAttribute('aria-disabled');
  await box(page).fill('');
  await settle(page);
  await page.mouse.move(0, 0);
  await settle(page);
  expect(await colour()).toBe(resting);
});

test('grows to six lines, then scrolls, with the buttons at the last line', async ({ page }) => {
  await openStory(page, playground);
  await box(page).focus();
  for (let lines = 1; lines <= 8; lines++) {
    if (lines > 1) await page.keyboard.press('Shift+Enter');
    await page.keyboard.type(`line ${lines}`);
    await settle(page);
    const shown = Math.min(lines, 6);
    const outer = await boxOf(card(page));
    expect(outer.height).toBe(44 + (shown - 1) * 20);
    for (const button of [attach(page), send(page)]) {
      const own = await boxOf(button);
      expect(outer.y + outer.height - own.y - own.height).toBe(6);
    }
  }
  const scrolled = () =>
    box(page).evaluate((element) => [
      element.scrollTop,
      element.scrollHeight - element.clientHeight,
    ]);
  const [top, hidden] = await scrolled();
  expect(hidden).toBeGreaterThan(0);
  // The caret is at the end, so the end is shown, but for the padding under it.
  expect(hidden! - top!).toBeLessThanOrEqual(4);
});

test('wraps a long word rather than growing sideways', async ({ page }) => {
  await openStory(page, playground);
  await box(page).fill('a'.repeat(200));
  await settle(page);
  expect((await boxOf(card(page))).width).toBe(320);
  const extra = await box(page).evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(extra).toBeLessThanOrEqual(0);
  expect((await boxOf(card(page))).height).toBeGreaterThan(100);
});

test('keeps scrolled text clear of the loading line', async ({ page }) => {
  await openStory(page, 'data-chatcomposer--multi-line');
  const form = page.locator('form').nth(1);
  const text = await boxOf(form.getByRole('textbox'));
  const bar = await boxOf(form.locator('[data-field-loading]'));
  const outer = await boxOf(form);
  expect(text.y + text.height).toBeLessThan(bar.y);
  expect(outer.y + outer.height - bar.y - bar.height).toBe(5);
});

test('takes a press on its padding, and leaves one in the text to the caret', async ({ page }) => {
  await openStory(page, playground);
  await box(page).fill('one two three four');
  await box(page).blur();
  const outer = await boxOf(card(page));
  await page.mouse.click(outer.x + 120, outer.y + 3);
  await expect(box(page)).toBeFocused();

  const text = await boxOf(box(page));
  await page.mouse.click(text.x + 2, text.y + text.height / 2);
  expect(await box(page).evaluate((element: HTMLTextAreaElement) => element.selectionStart)).toBe(0);
});

test('keeps the focus in the text when a pointer presses the buttons', async ({ page }) => {
  await openStory(page, playground);
  await box(page).focus();
  const chooser = page.waitForEvent('filechooser');
  await attach(page).click();
  await (await chooser).setFiles(textFile);
  await expect(box(page)).toBeFocused();
  await page.getByRole('button', { name: 'Remove a.txt' }).click();
  await expect(box(page)).toBeFocused();
});

test('goes by the keyboard, with focus visible everywhere', async ({ page }) => {
  await openStory(page, playground);
  await tabTo(page, attach(page));
  await expectFocusVisible(attach(page));
  await expect(card(page)).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
  await pressTab(page);
  await expect(box(page)).toBeFocused();
  // The card shows it, with a 2px border of the accent.
  await expect(card(page)).toHaveCSS('outline-width', '2px');
  await expect(card(page)).not.toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
  await page.keyboard.type('Hi');
  await pressTab(page);
  await expect(send(page)).toBeFocused();
  await expectFocusVisible(send(page));
  await page.keyboard.press('Space');
  await expect(box(page)).toHaveValue('');
  await expect(box(page)).toBeFocused();
});

test('has targets of at least 24px', async ({ page }) => {
  await openStory(page, 'data-chatcomposer--all-states');
  await expectTargetSize(page.getByTestId('Attaching').getByRole('button'));
  await expectTargetSize(page.getByTestId('Attaching').getByRole('textbox'));
});

test('picks a file through the file chooser', async ({ page }) => {
  await openStory(page, playground);
  const chooser = page.waitForEvent('filechooser');
  await attach(page).click();
  await (await chooser).setFiles(textFile);
  await expect(page.getByRole('listitem')).toHaveText('a.txt');
  await page.getByRole('button', { name: 'Remove a.txt' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(0);
  await expect(box(page)).toBeFocused();
});

test('scrolls to a file added below what is shown', async ({ page }) => {
  await openStory(page, motion);
  for (let i = 0; i < 8; i++) await press(page, 'Add file');
  const list = page.getByRole('list').locator('..');
  const left = () =>
    list.evaluate((element) => element.scrollHeight - element.clientHeight - element.scrollTop);
  await settle(page);
  expect((await boxOf(list)).height).toBe(162);
  await expect.poll(left).toBeLessThanOrEqual(1);
  await expect(page.getByRole('listitem').last()).toBeInViewport();
});

test('takes pasted and dropped files', async ({ page }) => {
  await openStory(page, playground);
  await box(page).focus();
  await box(page).evaluate((element) => {
    const data = new DataTransfer();
    data.items.add(new File(['x'], 'shot.png', { type: 'image/png' }));
    const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
    // Firefox empties the clipboard of an event a script makes.
    Object.defineProperty(event, 'clipboardData', { value: data });
    element.dispatchEvent(event);
  });
  await expect(page.getByRole('listitem')).toHaveText('shot.png');
  await card(page).evaluate((element) => {
    const data = new DataTransfer();
    data.items.add(new File(['x'], 'drop.txt', { type: 'text/plain' }));
    for (const type of ['dragenter', 'dragover', 'drop']) {
      element.dispatchEvent(
        new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true }),
      );
    }
  });
  await expect(page.getByRole('listitem')).toHaveText(['shot.png', 'drop.txt']);
  await expect(card(page)).not.toHaveAttribute('data-dragging');
});

test('submits its text and files as a form, and resets', async ({ page }) => {
  await openStory(page, 'data-chatcomposer--in-form');
  await box(page).fill('Draft one');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status', { name: 'Submitted' })).toHaveText(
    'Draft one | report.pdf',
  );
  await expect(box(page)).toHaveValue('');
  await expect(page.getByRole('listitem')).toHaveCount(0);
  await press(page, 'Reset');
  await expect(box(page)).toHaveValue('Draft');
  await expect(page.getByRole('listitem')).toHaveText('report.pdf');
});

test('holds a message on its way, then empties', async ({ page }) => {
  await openStory(page, 'data-chatcomposer--sending');
  await box(page).focus();
  await page.keyboard.press('Enter');
  await expect(line(page)).toHaveCount(1);
  await expect(box(page)).toHaveAttribute('readonly');
  await page.keyboard.press('Enter');
  await expect(box(page)).toHaveValue('', { timeout: 10_000 });
  await expect(page.getByRole('log').locator('> *')).toHaveCount(1);
  await expect(box(page)).toBeFocused();
});

test.describe('motion', () => {
  test('eases the height as lines come and go', async ({ page }) => {
    await openStory(page, playground);
    await box(page).focus();
    await page.keyboard.type('a');
    await settle(page);
    for (const key of ['Shift+Enter', 'Shift+Enter', 'Backspace']) {
      const recording = await recordMotion(page, {
        targets,
        action: () => page.keyboard.press(key),
      });
      await expectSmooth(recording);
      expect(heights(recording)).toBeGreaterThan(4);
      expectButtonAtBottom(recording);
      await settle(page);
    }
    await expect.poll(async () => (await boxOf(card(page))).height).toBe(64);
  });

  test('fades a sent message out as the composer comes down', async ({ page }) => {
    await openStory(page, playground);
    await box(page).fill('one\ntwo\nthree\nfour');
    await settle(page);
    const recording = await recordMotion(page, {
      targets: { ...targets, sent: '[data-sent]' },
      action: () => page.keyboard.press('Enter'),
    });
    // The sent text is there at once, where the text was, and only fades.
    await expectSmooth(recording, { ignore: ['abrupt-enter'] });
    expect(heights(recording)).toBeGreaterThan(4);
    expectButtonAtBottom(recording);
    expect(recording.frames.some((frame) => (frame.targets.sent?.opacity ?? 0) > 0.5)).toBe(true);
    await expect(page.locator('[data-sent]')).toHaveCount(0);
  });

  test('brings a file in and takes it out', async ({ page }) => {
    await openStory(page, motion);
    const pill = { ...targets, pill: '[data-tag-item]' };
    for (const action of ['Add file', 'Remove file']) {
      const recording = await recordMotion(page, {
        targets: pill,
        action: () => press(page, action),
      });
      await expectSmooth(recording);
      expect(heights(recording)).toBeGreaterThan(4);
      expectButtonAtBottom(recording);
      await settle(page);
    }
    await expect(page.locator('[data-attachment]')).toHaveCount(0);
    expect((await boxOf(card(page))).height).toBe(44);
  });

  test('wraps to another row and back', async ({ page }) => {
    await openStory(page, motion);
    await press(page, 'Add file');
    await press(page, 'Add file');
    await settle(page);
    const third = { ...targets, pill: '[data-tag-item]:nth-child(3)' };
    for (const action of ['Add file', 'Remove file']) {
      await expectSmooth(
        await recordMotion(page, { targets: third, action: () => press(page, action) }),
      );
      await settle(page);
    }
  });

  test('turns round halfway', async ({ page }) => {
    await openStory(page, motion);
    const recording = await recordMotion(page, {
      targets: { ...targets, pill: '[data-tag-item]' },
      action: async () => {
        await press(page, 'Add file');
        await page.waitForTimeout(200);
        await press(page, 'Remove file');
      },
    });
    // The pill goes back the way it came, as asked.
    await expectSmooth(recording, { allowReturn: true, ignore: ['backward'] });
    await expect(page.locator('[data-attachment]')).toHaveCount(0);
  });

  test('grows and empties when the value comes from outside', async ({ page }) => {
    await openStory(page, motion);
    for (const action of ['Four lines', 'Clear']) {
      const recording = await recordMotion(page, { targets, action: () => press(page, action) });
      await expectSmooth(recording, { ignore: ['abrupt-enter'] });
      expect(heights(recording)).toBeGreaterThan(4);
      await settle(page);
    }
    expect((await boxOf(card(page))).height).toBe(44);
  });

  test('stays put at the bottom of a chat as it grows upwards', async ({ page }) => {
    await openStory(page, 'data-chatcomposer--chat-window');
    const first = page.locator('[data-chat-composer]').first();
    await first.getByRole('textbox').focus();
    await page.keyboard.type('a');
    await settle(page);
    const button = await boxOf(first.getByRole('button', { name: 'Send message' }));
    const recording = await recordMotion(page, {
      targets,
      action: () => page.keyboard.press('Shift+Enter'),
    });
    await expectSmooth(recording);
    expect(heights(recording)).toBeGreaterThan(4);
    for (const frame of recording.frames) {
      expect(frame.targets.send!.y).toBeCloseTo(button.y, 0);
    }
  });

  test('fades the loading line without moving anything', async ({ page }) => {
    await openStory(page, motion);
    const places = () => Promise.all([boxOf(card(page)), boxOf(send(page)), boxOf(box(page))]);
    const before = await places();
    for (let i = 0; i < 2; i++) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { ...targets, line: '[data-field-loading]' },
          action: () => press(page, 'Toggle loading'),
        }),
      );
      expect(await places()).toEqual(before);
    }
    await expect(line(page)).toHaveCount(0);
  });

  test.describe('reduced', () => {
    test.use(emulate.reducedMotion);

    test('changes size at once, and only fades', async ({ page }) => {
      await openStory(page, motion, { reducedMotion: true });
      const pill = { ...targets, pill: '[data-tag-item]' };
      for (const [action, watched] of [
        ['Add file', pill],
        ['Remove file', pill],
        ['Four lines', targets],
        ['Clear', targets],
      ] as const) {
        await expectSmooth(
          await recordMotion(page, { targets: watched, action: () => press(page, action) }),
          { reducedMotion: true },
        );
        await settle(page);
      }
    });
  });
});

test('mirrors right to left', async ({ page }) => {
  await openStory(page, 'data-chatcomposer--all-states', { dir: 'rtl' });
  const cell = page.getByTestId('Loading');
  const outer = await boxOf(cell.locator('form'));
  const clip = await boxOf(cell.getByRole('button', { name: 'Attach file' }));
  const button = await boxOf(cell.getByRole('button', { name: 'Send message' }));
  expect(outer.x + outer.width - clip.x - clip.width).toBe(6);
  expect(button.x - outer.x).toBe(6);
  await expect(cell.locator('.lucide-send')).toHaveCSS('scale', '-1 1');
  const bar = await boxOf(cell.locator('[data-field-loading]'));
  expect([bar.x - outer.x, bar.width]).toEqual([44, 232]);
  await expect(cell.locator('[data-field-loading] > *')).toHaveCSS('animation-direction', 'reverse');

  const attaching = page.getByTestId('Attaching');
  const form = await boxOf(attaching.locator('form'));
  const pill = await boxOf(attaching.locator('[data-attachment]'));
  expect(form.x + form.width - pill.x - pill.width).toBe(6);
});

for (const theme of ['light', 'dark'] as const) {
  test(`is accessible while focused with a file in the ${theme}`, async ({ page }) => {
    await openStory(page, 'data-chatcomposer--in-form', { theme });
    await box(page).focus();
    await expectNoAxeViolations(page);
  });
}

for (const [name, options] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(options);

    test('fits', async ({ page }) => {
      for (const story of ['all-states', 'many-attachments', 'multi-line', 'chat-window']) {
        await openStory(page, `data-chatcomposer--${story}`);
        await expectNoHorizontalScroll(page);
      }
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('removes a file without raising the keyboard, and sends by a tap', async ({ page }) => {
    await openStory(page, 'data-chatcomposer--in-form');
    await page.getByRole('button', { name: 'Remove report.pdf' }).tap();
    await expect(page.getByRole('listitem')).toHaveCount(0);
    await expect(box(page)).not.toBeFocused();
    await send(page).tap();
    await expect(box(page)).toHaveValue('');
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('gives the card an edge, and marks its focus', async ({ page }) => {
    await openStory(page, playground);
    await expect(card(page)).toHaveCSS('outline-style', 'solid');
    await expect(card(page)).toHaveCSS('outline-color', await systemColor(page, 'CanvasText'));
    await expect(send(page)).toHaveCSS('color', await systemColor(page, 'GrayText'));
    await box(page).focus();
    await expect(card(page)).toHaveCSS('outline-width', '2px');
    await expect(card(page)).toHaveCSS('outline-color', await systemColor(page, 'Highlight'));
  });
});
