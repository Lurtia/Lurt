import { writeFileSync } from 'node:fs';

import type { Locator, Page } from '@playwright/test';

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

const zone = (page: Page) => page.locator('[data-dropzone]').first();
const surface = (page: Page) => page.locator('[data-dropzone-surface]').first();
const rows = (page: Page) => page.getByRole('listitem');
const browse = (page: Page) => page.getByRole('button', { name: /^Browse files?$/ });
const removeButton = (page: Page, name: string) =>
  page.getByRole('button', { name: `Remove ${name}`, exact: true });
const boxOf = async (locator: Locator) => (await locator.boundingBox())!;
const frames = (page: Page, count = 2) =>
  page.evaluate(async (times) => {
    for (let index = 0; index < times; index++) {
      await new Promise((frame) => requestAnimationFrame(frame));
    }
  }, count);

/** A drag of files, as the page sees one that comes from outside. */
const carry = (page: Page, names: string[] = ['a.png'], type = 'image/png') =>
  page.evaluateHandle(
    ([list, mime]) => {
      const data = new DataTransfer();
      for (const name of list) data.items.add(new File(['lurt'], name, { type: mime }));
      return data;
    },
    [names, type] as const,
  );

const enter = async (page: Page) =>
  zone(page).dispatchEvent('dragenter', { dataTransfer: await carry(page) });

const leave = async (page: Page) =>
  zone(page).dispatchEvent('dragleave', {
    dataTransfer: await carry(page),
    clientX: -1,
    clientY: -1,
  });

const drop = async (page: Page, names: string[], type?: string) =>
  zone(page).dispatchEvent('drop', { dataTransfer: await carry(page, names, type) });

const upload = (page: Page, names: string[]) =>
  page
    .locator('input[type=file]')
    .first()
    .setInputFiles(
      names.map((name) => ({ name, mimeType: 'image/png', buffer: Buffer.from('lurt') })),
    );

/** What the file input holds: what a form would send. */
const held = (page: Page) =>
  page
    .locator('input[type=file]')
    .first()
    .evaluate((input: HTMLInputElement) => Array.from(input.files ?? [], (file) => file.name));

test('stories have no axe violations', async ({ page }) => {
  await checkStoriesA11y(page, 'Forms/FileUpload');
});

test('has the sizes of the design', async ({ page }) => {
  await openStory(page, 'forms-fileupload--all-states');
  await settle(page);
  for (const [state, height] of [
    ['default', 191],
    ['drag', 149],
    ['error', 191],
    ['disabled', 191],
  ] as const) {
    const box = await boxOf(page.getByTestId(state).locator('[data-dropzone-surface]'));
    expect([box.width, box.height], state).toEqual([360, height]);
  }
  for (const [state, height] of [
    ['uploading', 69],
    ['done', 64],
    ['failed', 64],
  ] as const) {
    const row = page.getByTestId(state).locator('[data-file-row]');
    expect((await boxOf(row)).height, state).toBe(height);
    await expect(row).toHaveCSS('border-radius', '16px');
  }
  const bar = page.getByTestId('uploading').getByRole('progressbar').locator('> div');
  expect((await boxOf(bar)).height).toBe(6);
  const button = await boxOf(page.getByTestId('default').getByRole('button'));
  expect(button.height).toBe(32);
});

test('rows of a list are 6px apart, with the corners of one tile', async ({ page }) => {
  await openStory(page, 'forms-fileupload--files');
  await settle(page);
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).nth(0)).toHaveCSS('border-radius', '16px 16px 8px 8px');
  await expect(rows(page).nth(1)).toHaveCSS('border-radius', '8px');
  await expect(rows(page).nth(2)).toHaveCSS('border-radius', '8px 8px 16px 16px');
  const [first, second] = [await boxOf(rows(page).nth(0)), await boxOf(rows(page).nth(1))];
  expect(second.y - first.y - first.height).toBe(6);
  const drop = await boxOf(surface(page));
  expect(first.y - drop.y - drop.height).toBe(12);
});

test('the button and a press on the dropzone open the file dialog', async ({ page }) => {
  await openStory(page, 'forms-fileupload--playground');
  await tabTo(page, browse(page));
  await expectFocusVisible(browse(page));
  for (const key of ['Enter', 'Space']) {
    const chooser = page.waitForEvent('filechooser');
    await page.keyboard.press(key);
    expect((await chooser).isMultiple()).toBe(true);
  }
  const chooser = page.waitForEvent('filechooser');
  await page.getByText('Drop files here').click();
  await (
    await chooser
  ).setFiles({
    name: 'cover.png',
    mimeType: 'image/png',
    buffer: Buffer.from('lurt'),
  });
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('cover.png');
});

test('dropped and chosen files are the ones a form sends', async ({ page }) => {
  await openStory(page, 'forms-fileupload--in-form');
  await drop(page, ['a.png', 'b.png']);
  await upload(page, ['c.png']);
  await expect.poll(() => held(page)).toEqual(['a.png', 'b.png', 'c.png']);
  await removeButton(page, 'b.png').click();
  await expect.poll(() => held(page)).toEqual(['a.png', 'c.png']);
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Sent' })).toHaveText(
    'Sent: a.png, c.png',
  );

  // Picking after a removal adds to what is left, not to what the dialog had.
  await upload(page, ['d.png']);
  await expect.poll(() => held(page)).toEqual(['a.png', 'c.png', 'd.png']);

  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(rows(page)).toHaveCount(0);
  await expect.poll(() => held(page)).toEqual([]);
});

test('a form without a required file is not sent', async ({ page }) => {
  await openStory(page, 'forms-fileupload--in-form');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(browse(page)).toBeFocused();
  await expect(zone(page)).toHaveAttribute('data-invalid', '');
  await expect(browse(page)).toHaveAccessibleDescription(/.+PNG, PDF/);
  await expect(page.getByRole('status').filter({ hasText: 'Sent' })).toHaveCount(0);
  await expectNoAxeViolations(page);
  await upload(page, ['a.png']);
  await expect(zone(page)).not.toHaveAttribute('data-invalid');
});

test('inside a Field of a Form, the field validates and sends the file', async ({ page }) => {
  await openStory(page, 'forms-fileupload--in-field');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(browse(page)).toBeFocused();
  await expect(zone(page)).toHaveAttribute('data-invalid', '');
  await expectNoAxeViolations(page);
  const chooser = page.waitForEvent('filechooser');
  await page.getByText('Contract', { exact: true }).click();
  await (
    await chooser
  ).setFiles({
    name: 'signed.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('lurt'),
  });
  await expect(zone(page)).not.toHaveAttribute('data-invalid');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Sent' })).toHaveText('Sent: signed.pdf');
});

test('a file dropped in a Field answers its validation and is sent', async ({ page }) => {
  await openStory(page, 'forms-fileupload--in-field');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(zone(page)).toHaveAttribute('data-invalid', '');
  await drop(page, ['signed.pdf'], 'application/pdf');
  await expect(zone(page)).not.toHaveAttribute('data-invalid');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Sent' })).toHaveText('Sent: signed.pdf');
});

test('a file dropped beside the dropzone does not leave the page', async ({ page }) => {
  await openStory(page, 'forms-fileupload--playground');
  const taken = await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File(['lurt'], 'a.png', { type: 'image/png' }));
    const init = { bubbles: true, cancelable: true, dataTransfer: data };
    return ['dragover', 'drop'].map(
      (type) => !document.body.dispatchEvent(new DragEvent(type, init)),
    );
  });
  expect(taken).toEqual([true, true]);
});

test('a real drag stays over the dropzone across its parts', async ({
  page,
  browserName,
}, testInfo) => {
  test.skip(browserName !== 'chromium', 'CDP makes the drag');
  await openStory(page, 'forms-fileupload--playground');
  await settle(page);
  const file = testInfo.outputPath('cover.png');
  writeFileSync(file, 'lurt');
  const session = await page.context().newCDPSession(page);
  const data = { items: [], files: [file], dragOperationsMask: 1 };
  const send = (type: 'dragEnter' | 'dragOver' | 'drop' | 'dragCancel', x: number, y: number) =>
    session.send('Input.dispatchDragEvent', { type, x, y, data });

  await page.evaluate(() => {
    const element = document.querySelector('[data-dropzone]')!;
    const log: boolean[] = [];
    Object.assign(window, { dragLog: log });
    new MutationObserver(() => log.push(element.hasAttribute('data-dragging'))).observe(element, {
      attributeFilter: ['data-dragging'],
    });
  });
  const box = await boxOf(zone(page));
  const x = box.x + box.width / 2;
  await send('dragEnter', x, box.y + 4);
  // Down through every part, to the edge the surface leaves behind.
  for (let y = box.y + 4; y < box.y + box.height - 2; y += 6) {
    await send('dragOver', x, y);
    await frames(page, 1);
  }
  await page.waitForTimeout(400);
  await send('dragOver', x, box.y + box.height - 3);
  const log = () => page.evaluate(() => (window as unknown as { dragLog: boolean[] }).dragLog);
  expect(await log(), 'it left and came back on the way').toEqual([true]);
  // Its place is held while what is inside is smaller.
  expect((await boxOf(zone(page))).height).toBe(box.height);
  await expect.poll(async () => (await boxOf(surface(page))).height).toBe(149);

  await send('dragOver', x, box.y + box.height + 60);
  await expect(zone(page)).not.toHaveAttribute('data-dragging');
  await send('dragOver', x, box.y + 40);
  await expect(zone(page)).toHaveAttribute('data-dragging', '');
  await send('drop', x, box.y + 40);
  await expect(rows(page)).toContainText('cover.png');
  await expect(zone(page)).not.toHaveAttribute('data-dragging');

  // Beside the dropzone, the file is not opened.
  const url = page.url();
  await send('dragEnter', 5, 600);
  await send('dragOver', 5, 600);
  await send('drop', 5, 600);
  await page.waitForTimeout(300);
  expect(page.url()).toBe(url);
});

test.describe('motion', () => {
  const zoneParts = {
    surface: '[data-dropzone-surface]',
    action: '[data-dropzone-action] button',
    root: '[data-dropzone]',
  };

  test('the dropzone eases to the drag layout and back', async ({ page }) => {
    await openStory(page, 'forms-fileupload--playground');
    await settle(page);
    const data = await carry(page);
    const over = await recordMotion(page, {
      targets: zoneParts,
      action: () => zone(page).dispatchEvent('dragenter', { dataTransfer: data }),
    });
    await expectSmooth(over);
    expect(over.settled.surface!.height).toBe(149);
    expect(over.settled.root!.height).toBe(191);
    const back = await recordMotion(page, { targets: zoneParts, action: () => leave(page) });
    await expectSmooth(back);
    expect(back.settled.surface!.height).toBe(191);
    await expect(zone(page)).toHaveJSProperty('style.minHeight', '');
  });

  test('the drag layout turns around halfway', async ({ page }) => {
    await openStory(page, 'forms-fileupload--playground');
    await settle(page);
    const recording = await recordMotion(page, {
      targets: zoneParts,
      action: async () => {
        await enter(page);
        await frames(page, 12);
        await leave(page);
      },
    });
    // It goes and comes back, without a jump.
    await expectSmooth(recording, {
      ignore: ['backward', 'jitter', 'overshoot'],
      allowReturn: true,
    });
  });

  test('the error arrives and leaves softly', async ({ page }) => {
    await openStory(page, 'forms-fileupload--limits');
    await settle(page);
    const targets = {
      surface: '[data-dropzone-surface]',
      list: '#storybook-root ul',
      action: '#storybook-root button',
    };
    await expectSmooth(
      await recordMotion(page, {
        targets: { surface: targets.surface, action: targets.action },
        action: () => drop(page, ['a.txt'], 'text/plain'),
      }),
    );
    await expect(zone(page)).toHaveAttribute('data-invalid', '');
    await expectSmooth(
      await recordMotion(page, {
        targets: { surface: targets.surface, action: targets.action },
        action: () => drop(page, ['a.png']),
      }),
    );
  });

  const listParts = {
    surface: '[data-dropzone-surface]',
    list: '#storybook-root ul',
    first: '#storybook-root li:nth-child(1)',
    second: '#storybook-root li:nth-child(2)',
  };

  test('the first rows unfold under the dropzone', async ({ page }) => {
    await openStory(page, 'forms-fileupload--in-form');
    await settle(page);
    const recording = await recordMotion(page, {
      targets: { ...listParts, send: '#storybook-root button[type=submit]' },
      action: () => upload(page, ['a.png', 'b.png']),
    });
    await expectSmooth(recording);
    expect(recording.settled.first!.height).toBe(64);
  });

  test('a removed row folds away and the others close up', async ({ page }) => {
    await openStory(page, 'forms-fileupload--files');
    await settle(page);
    for (const name of ['brand-video.mp4', 'contract.pdf', 'cover.png']) {
      const action = page.getByRole('button', {
        name: new RegExp(`^(Remove|Cancel upload of) ${name}$`),
      });
      await expectSmooth(
        await recordMotion(page, {
          targets: { surface: listParts.surface, list: listParts.list, first: listParts.first },
          action: () => action.click(),
        }),
        // The first row leaves at the end, and the next one is then the first.
        name === 'cover.png' ? { ignore: ['abrupt-exit'] } : {},
      );
    }
    await expect(rows(page)).toHaveCount(0);
  });

  test('a row in the middle goes without a jump, and its neighbours meet', async ({ page }) => {
    await openStory(page, 'forms-fileupload--files');
    await settle(page);
    const recording = await recordMotion(page, {
      // Each by its status, which stays with it as the rows change places.
      targets: {
        above: '#storybook-root li[data-status=done]',
        leaving: '#storybook-root li[data-status=uploading]',
        below: '#storybook-root li[data-status=failed]',
      },
      action: () => page.getByRole('button', { name: 'Cancel upload of brand-video.mp4' }).click(),
    });
    await expectSmooth(recording);
    // The one below comes up by the height of the row and its gap.
    expect(recording.frames[0]!.targets.below!.y - recording.settled.below!.y).toBeCloseTo(75, 0);
  });

  test('a row eases from one status to the next', async ({ page }) => {
    await openStory(page, 'forms-fileupload--row-states');
    await settle(page);
    const next = page.getByRole('button', { name: 'Next state' });
    // 10% to 70%, to done, to failed, and round to the start.
    for (let step = 0; step < 4; step++) {
      const recording = await recordMotion(page, {
        targets: {
          row: '[data-file-row]',
          action: '[data-file-action]',
          ...(step === 0 && { bar: '[role=progressbar] > div > div' }),
        },
        action: () => next.click(),
      });
      await expectSmooth(recording);
    }
  });

  test.describe('reduced', () => {
    test.use(emulate.reducedMotion);

    test('nothing moves over the dropzone', async ({ page }) => {
      await openStory(page, 'forms-fileupload--playground');
      await settle(page);
      for (const action of [() => enter(page), () => leave(page)]) {
        await expectSmooth(await recordMotion(page, { targets: zoneParts, action }), {
          reducedMotion: true,
        });
      }
    });

    test('rows only fade', async ({ page }) => {
      await openStory(page, 'forms-fileupload--files');
      await settle(page);
      await expectSmooth(
        await recordMotion(page, {
          targets: { new: '#storybook-root li:nth-child(4)', surface: '[data-dropzone-surface]' },
          action: () => upload(page, ['new.png']),
        }),
        { reducedMotion: true },
      );
      await expectSmooth(
        await recordMotion(page, {
          targets: { new: '#storybook-root li:nth-child(4)' },
          action: () => removeButton(page, 'new.png').click(),
        }),
        { reducedMotion: true },
      );
    });
  });
});

test('focus moves to a neighbour of a removed row, then to the button', async ({ page }) => {
  await openStory(page, 'forms-fileupload--files');
  await settle(page);
  const cancel = page.getByRole('button', { name: 'Cancel upload of brand-video.mp4' });
  await tabTo(page, cancel);
  await expectFocusVisible(cancel);
  await page.keyboard.press('Enter');
  const retry = page.getByRole('button', { name: 'Retry contract.pdf' });
  await expect(retry).toBeFocused();
  await settle(page);
  await expectFocusVisible(retry);
  await pressTab(page, { shift: true });
  await expect(removeButton(page, 'contract.pdf')).toBeFocused();
  await expectFocusVisible(removeButton(page, 'contract.pdf'));
  await page.keyboard.press('Enter');
  await expect(removeButton(page, 'cover.png')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(browse(page)).toBeFocused();
  await expect(rows(page)).toHaveCount(0);
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('works with taps', async ({ page }) => {
    await openStory(page, 'forms-fileupload--files');
    await settle(page);
    const chooser = page.waitForEvent('filechooser');
    await page.getByText('Drop files here').tap();
    await chooser;
    await removeButton(page, 'cover.png').tap();
    await expect(rows(page)).toHaveCount(2);
    await expectTargetSize(page.getByRole('button'));
  });
});

test('right to left: icons, buttons and progress are mirrored', async ({ page }) => {
  await openStory(page, 'forms-fileupload--files', { dir: 'rtl' });
  await settle(page);
  const row = rows(page).nth(1);
  const box = await boxOf(row);
  const button = await boxOf(row.getByRole('button'));
  const icon = await boxOf(row.locator('> span').first());
  expect(button.x - box.x).toBe(8);
  expect(box.x + box.width - icon.x - icon.width).toBe(12);
  const bar = row.getByRole('progressbar').locator('> div');
  const track = await boxOf(bar);
  const fill = await boxOf(bar.locator('> div'));
  expect(Math.abs(fill.x + fill.width - track.x - track.width)).toBeLessThan(1);
  await expectNoAxeViolations(page);
});

for (const [name, settings] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);

    for (const dir of ['ltr', 'rtl'] as const) {
      test(`long names fit, ${dir}`, async ({ page }) => {
        await openStory(page, 'forms-fileupload--long-names', { dir });
        await settle(page);
        await expectNoHorizontalScroll(page);
        await expectTargetSize(page.getByRole('button'));
        for (const row of await rows(page).all()) {
          const outer = await boxOf(row);
          for (const part of await row.locator('bdi, button, [role=img]').all()) {
            const inner = await boxOf(part);
            expect(inner.x).toBeGreaterThanOrEqual(outer.x);
            expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
          }
        }
      });
    }

    test('the dropzone fits', async ({ page }) => {
      await openStory(page, 'forms-fileupload--files');
      await expectNoHorizontalScroll(page);
    });
  });
}

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('borders, states and focus stay visible', async ({ page }) => {
    await openStory(page, 'forms-fileupload--all-states');
    await settle(page);
    const dashes = (state: string) => page.getByTestId(state).locator('rect');
    await expect(dashes('default')).toHaveCSS('stroke', await systemColor(page, 'CanvasText'));
    await expect(dashes('drag')).toHaveCSS('stroke', await systemColor(page, 'Highlight'));
    await expect(dashes('disabled')).toHaveCSS('stroke', await systemColor(page, 'GrayText'));
    // Red is dropped: the wider line and the words say it.
    await expect(dashes('error')).toHaveCSS('stroke', await systemColor(page, 'CanvasText'));
    await expect(dashes('error')).toHaveCSS('stroke-width', '4px');
    await expect(page.getByTestId('done').locator('[data-file-row]')).toHaveCSS(
      'outline-style',
      'solid',
    );
    const button = page.getByTestId('default').getByRole('button');
    await tabTo(page, button);
    await expectFocusVisible(button);
    const remove = page.getByTestId('done').getByRole('button');
    await tabTo(page, remove);
    await expectFocusVisible(remove);
  });
});
