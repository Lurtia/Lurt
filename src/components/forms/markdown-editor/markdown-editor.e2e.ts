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
} from '../../../test/browser';

const playground = 'forms-markdowneditor--playground';
const card = '[data-testid=field] [data-markdown-editor]';
const menu = '[data-editor-menu]';
const below = '[data-testid=below]';

const text = (page: Page) => page.getByRole('textbox', { name: 'Description' });
const option = (page: Page, name: string) => page.getByRole('option', { name });
const file = (name: string, mimeType = 'text/plain') => ({
  name,
  mimeType,
  buffer: Buffer.alloc(2000),
});

async function open(page: Page, options?: Parameters<typeof openStory>[2]) {
  await openStory(page, playground, options);
  await text(page).click();
}

test('the list of @ comes, narrows, grows back and goes', async ({ page }) => {
  await open(page);
  const record = (action: () => Promise<unknown>) =>
    recordMotion(page, {
      targets: { menu, alan: '[data-row="item:alan"]' },
      action,
    });

  const opening = await record(async () => {
    await page.keyboard.type('@');
    await expect(option(page, 'Alan Turing')).toBeVisible();
  });
  await expectSmooth(opening, { properties: ['opacity'] });
  const narrowing = await record(() => page.keyboard.type('al'));
  await expectSmooth(narrowing, { properties: ['height', 'opacity'] });
  const widening = await record(() => page.keyboard.press('Backspace'));
  await expectSmooth(widening, { properties: ['height', 'opacity'] });
  const closing = await record(() => page.keyboard.press('Escape'));
  await expectSmooth(closing, { properties: ['opacity'] });
  await expect(page.locator(menu)).toHaveCount(0);
});

test('the list stands under its character and keeps to the window', async ({ page }) => {
  await open(page);
  await page.keyboard.type('Some words and /');
  await expect(page.locator(menu)).toBeVisible();
  // The box around the popup, which does not scale as the popup comes in.
  const positioner = page.locator(menu).locator('..');
  const list = (await positioner.boundingBox())!;
  const field = (await text(page).boundingBox())!;
  expect(list.y).toBeGreaterThan(field.y + 20);
  expect(list.x).toBeGreaterThan(field.x + 60);
  // It does not move as the query is typed.
  await page.keyboard.type('head');
  await expect(option(page, 'Heading 3')).toBeVisible();
  await expect.poll(async () => (await positioner.boundingBox())!.x).toBeCloseTo(list.x, 0);
  await expectNoAxeViolations(page);
});

test('the arrows move the highlight and the list scrolls to it', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 520 });
  await open(page);
  await page.keyboard.type('/');
  await page.keyboard.press('ArrowUp');
  const last = option(page, 'Signature');
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  await expect(text(page)).toHaveValue('Best regards,\nThe team');
});

test('a row is picked with the pointer, and the caret stays in the text', async ({ page }) => {
  await open(page);
  await page.keyboard.type('@');
  await option(page, 'Grace Hopper').click();
  await expect(text(page)).toHaveValue('[@Grace Hopper](mention:grace) ');
  await expect(text(page)).toBeFocused();
});

test('the text grows line by line, and what is below follows', async ({ page }) => {
  await open(page);
  await page.keyboard.type('one\ntwo\nthree\nfour');
  await settle(page);
  const recording = await recordMotion(page, {
    targets: { card, below },
    action: () => page.keyboard.press('Shift+Enter'),
  });
  await expectSmooth(recording, { properties: ['y', 'height'] });
  await page.keyboard.type('\n\n\n');
  await settle(page);
  const shrinking = await recordMotion(page, {
    targets: { card, below },
    action: async () => {
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.press('Backspace');
    },
  });
  await expectSmooth(shrinking, { properties: ['y', 'height'] });
});

test('long text scrolls inside the editor', async ({ page }) => {
  await openStory(page, 'forms-markdowneditor--long-text');
  const field = page.getByRole('textbox', { name: 'Description' });
  expect((await field.boundingBox())!.height).toBeLessThan(200);
  expect(await field.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeGreaterThan(100);
});

test('the preview eases in and back', async ({ page }) => {
  await open(page);
  const filling = await recordMotion(page, {
    targets: { card, below },
    action: () => text(page).fill('# Title\n\n- one\n- two\n\n\n\n\nend'),
  });
  await expectSmooth(filling, { properties: ['y', 'height'] });
  const record = (name: string) =>
    recordMotion(page, {
      targets: { card, below },
      action: () => page.getByRole('tab', { name }).click(),
    });
  await expectSmooth(await record('Preview'), { properties: ['y', 'height'] });
  await expect(page.getByRole('heading', { name: 'Title' })).toBeVisible();
  await expectSmooth(await record('Write'), { properties: ['y', 'height'] });
  await expect(text(page)).toHaveValue('# Title\n\n- one\n- two\n\n\n\n\nend');
});

test('the rows of uploads unfold and fold away', async ({ page }) => {
  await open(page);
  const input = page.locator('input[type=file]');
  const rows = page.getByRole('list', { name: 'Uploads' });
  const unfolding = await recordMotion(page, {
    targets: { card, below },
    slowDown: 1,
    action: async () => {
      await input.setInputFiles([file('notes.txt')]);
      await rows.waitFor();
    },
  });
  // The row settles 5px lower once it is done, so the heights do not only grow.
  await expectSmooth(unfolding, { properties: ['y', 'height'], ignore: ['backward', 'overshoot'] });
  const folding = await recordMotion(page, {
    targets: { card, below },
    slowDown: 1,
    action: () => rows.waitFor({ state: 'detached' }),
  });
  await expectSmooth(folding, { properties: ['y', 'height'] });
  await expect(text(page)).toHaveValue('[notes.txt](https://files.example.com/notes.txt)\n');
});

test('every file that arrived while the field was read only goes in', async ({ page }) => {
  await open(page);
  const readOnly = (on: boolean) =>
    page.evaluate(
      ([storyId, updatedArgs]) => {
        const { __STORYBOOK_ADDONS_CHANNEL__: channel } = window as unknown as {
          __STORYBOOK_ADDONS_CHANNEL__: { emit: (event: string, data: unknown) => void };
        };
        channel.emit('updateStoryArgs', { storyId, updatedArgs });
      },
      [playground, { readOnly: on }] as const,
    );
  await page
    .locator('input[type=file]')
    .setInputFiles([file('a.txt'), file('b.txt'), file('c.txt')]);
  await readOnly(true);
  await expect(text(page)).not.toBeEditable();
  // All sent, and held by a field that may not be changed.
  await expect(
    page.getByRole('progressbar').and(page.locator('[aria-valuenow="100"]')),
  ).toHaveCount(3);
  await expect(text(page)).toHaveValue('');
  await readOnly(false);
  const links = ['a.txt', 'b.txt', 'c.txt'].map(
    (name) => `[${name}](https://files.example.com/${name})`,
  );
  await expect(text(page)).toHaveValue(`${links.join('\n\n')}\n`);
});

test('dropped files are uploaded, and the card says it takes them', async ({ page }) => {
  await open(page);
  const data = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['x'], 'drop.png', { type: 'image/png' }));
    return transfer;
  });
  await page.locator(card).dispatchEvent('dragover', { dataTransfer: data });
  await expect(page.locator(card)).toHaveAttribute('data-dragging', '');
  await page.locator(card).dispatchEvent('drop', { dataTransfer: data });
  await expect(page.locator(card)).not.toHaveAttribute('data-dragging');
  await expect(text(page)).toHaveValue('![drop.png](https://files.example.com/drop.png)\n');
});

test('files dropped elsewhere go in through actionsRef, after the text', async ({ page }) => {
  await openStory(page, 'forms-markdowneditor--drop-elsewhere');
  const data = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['x'], 'drop.png', { type: 'image/png' }));
    return transfer;
  });
  await page.getByTestId('drop-zone').dispatchEvent('drop', { dataTransfer: data });
  await expect(page.getByRole('list', { name: 'Uploads' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Comment' })).toHaveValue(
    'The logs are below.\n\n![drop.png](https://files.example.com/drop.png)\n',
  );
});

test('Cmd+Z takes a format back', async ({ page }) => {
  // With text nobody typed: WebKit takes typing back together with the format.
  await openStory(page, 'forms-markdowneditor--filled');
  const field = page.getByRole('textbox').first();
  const before = await field.inputValue();
  await field.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.getByRole('button', { name: 'Bold' }).first().click();
  await expect(field).not.toHaveValue(before);
  await page.keyboard.press('ControlOrMeta+z');
  await expect(field).toHaveValue(before);
});

test('the toolbar is one stop, and the arrows move within it', async ({ page }) => {
  await openStory(page, playground);
  const heading = page.getByRole('button', { name: 'Heading', exact: true });
  await tabTo(page, heading);
  await expectFocusVisible(heading);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: 'Bold' })).toBeFocused();
  await pressTab(page);
  await expect(text(page)).toBeFocused();
  await expectTargetSize(page.locator(`${card} button`));
});

test('Tab leaves the text', async ({ page }) => {
  await open(page);
  await pressTab(page);
  await expect(text(page)).not.toBeFocused();
});

test('the editor fits a phone, and its list too', async ({ page }) => {
  await page.setViewportSize(emulate.reflow.viewport);
  await open(page);
  await expectNoHorizontalScroll(page);
  await page.keyboard.type('a line that is long enough to wrap on a narrow screen @');
  await expect(page.locator(menu)).toBeVisible();
  await expect(page.locator(menu)).toBeInViewport({ ratio: 1 });
  await expectNoHorizontalScroll(page);
});

test('from the right, the list opens to the left of its character', async ({ page }) => {
  await open(page, { dir: 'rtl' });
  await page.keyboard.type('@');
  await expect(page.locator(menu)).toBeVisible();
  const list = (await page.locator(menu).boundingBox())!;
  const field = (await text(page).boundingBox())!;
  await expect
    .poll(async () => {
      const box = (await page.locator(menu).boundingBox())!;
      return box.x + box.width;
    })
    .toBeGreaterThan(field.x + field.width - 60);
  expect(list.width).toBeGreaterThan(200);
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('nothing moves as the list opens, the text grows and the tabs switch', async ({ page }) => {
    await open(page);
    // One change to a recording: each is over in a frame.
    const still = async (action: () => Promise<unknown>, targets: Record<string, string>) => {
      const recording = await recordMotion(page, { targets, action });
      await expectSmooth(recording, { reducedMotion: true, ignore: ['jitter'] });
    };
    await still(() => page.keyboard.type('@'), { menu });
    await expect(page.locator(menu)).toBeVisible();
    await still(() => page.keyboard.press('Escape'), { card, below });
    await still(() => text(page).fill('one\ntwo\nthree\nfour\nfive\nsix\nseven'), { card, below });
    await still(() => page.getByRole('tab', { name: 'Preview' }).click(), { card, below });
  });
});

test('focus and the highlighted row show in forced colours', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit has no forced colours');
  await open(page, { forcedColors: true });
  await expect(page.locator(card)).toHaveCSS('outline-color', await systemColor(page, 'Highlight'));
  await page.keyboard.type('@');
  await expect(page.getByRole('option').first()).toHaveCSS('outline-style', 'solid');
  await expect(page.getByRole('listbox')).toHaveCSS('outline-style', 'none');
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap formats and picks from the list', async ({ page }) => {
    await openStory(page, playground);
    await text(page).tap();
    await page.getByRole('button', { name: 'Mention a person' }).tap();
    await option(page, 'Ada Lovelace').tap();
    await expect(text(page)).toHaveValue('[@Ada Lovelace](mention:ada) ');
    await expect(text(page)).toBeFocused();
  });
});

test.describe('lists of your own', () => {
  async function openTriggers(page: Page, options?: Parameters<typeof openStory>[2]) {
    await openStory(page, 'forms-markdowneditor--triggers', options);
    await page.getByRole('textbox', { name: 'Comment' }).click();
  }

  test('the search comes, its rows replace the spinner and the list goes', async ({ page }) => {
    await openTriggers(page);
    const record = (action: () => Promise<unknown>) =>
      recordMotion(page, { targets: { menu }, action, slowDown: 1 });
    await expectSmooth(
      await record(async () => {
        await page.keyboard.type('#');
        await expect(page.getByText('Searching…').first()).toBeVisible();
      }),
      { properties: ['opacity'] },
    );
    await expectSmooth(await record(() => expect(option(page, 'Add a dark theme')).toBeVisible()), {
      properties: ['height'],
    });
    await expectNoAxeViolations(page);
    await page.keyboard.type('dark');
    await expect(page.getByRole('option')).toHaveCount(1);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('textbox', { name: 'Comment' })).toHaveValue('[#27](/issues/27) ');
    await expect(page.locator(menu)).toHaveCount(0);
  });

  test('an emoji is picked with a tap or the keys, in a narrow dark page', async ({ page }) => {
    await page.setViewportSize(emulate.reflow.viewport);
    await openTriggers(page, { theme: 'dark' });
    await page.keyboard.type(':');
    await expect(page.locator(menu)).toHaveCount(0);
    await page.keyboard.type('roc');
    await expect(option(page, 'rocket')).toBeVisible();
    await expect(page.locator(menu)).toBeInViewport({ ratio: 1 });
    await expectNoHorizontalScroll(page);
    await expectNoAxeViolations(page);
    await option(page, 'rocket').click();
    await expect(page.getByRole('textbox', { name: 'Comment' })).toHaveValue('🚀 ');
  });
});

test('a button outside opens the file picker', async ({ page }) => {
  await openStory(page, 'forms-markdowneditor--attach-from-outside');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Attach file' }).click();
  await (await chooser).setFiles([file('notes.txt')]);
  await expect(page.getByRole('textbox', { name: 'Comment' })).toHaveValue(
    /\[notes\.txt\]\(https:\/\/files\.example\.com\/notes\.txt\)/,
  );
});

test.describe('buttons inside the field', () => {
  const field = '[data-markdown-editor]';
  const send = (page: Page) => page.getByRole('button', { name: 'Send' });

  async function openActions(
    page: Page,
    story = 'actions-while-writing',
    options?: Parameters<typeof openStory>[2],
  ) {
    await openStory(page, `forms-markdowneditor--${story}`, options);
    await page.getByRole('textbox').click();
    await settle(page);
  }

  test('come and go smoothly, under the text and at its end', async ({ page }) => {
    await openActions(page);
    const editor = page.locator(field);
    await expectSmooth(
      await recordMotion(page, {
        targets: { field, send: '[data-editor-actions]' },
        action: async () => {
          await page.keyboard.type('a');
          await send(page).waitFor();
        },
      }),
    );
    await settle(page);
    const [card, button, text] = await Promise.all([
      editor.boundingBox(),
      send(page).boundingBox(),
      page.getByRole('textbox').boundingBox(),
    ]);
    expect(button!.y).toBeGreaterThanOrEqual(text!.y + text!.height);
    // 8px in, and the 1px border.
    expect(card!.x + card!.width - button!.x - button!.width).toBe(9);
    await expectSmooth(
      await recordMotion(page, {
        targets: { field },
        action: async () => {
          await page.keyboard.press('Backspace');
          await send(page).waitFor({ state: 'detached' });
        },
      }),
    );
  });

  test('show their focus, and send', async ({ page }) => {
    await openActions(page, 'actions');
    await page.keyboard.type('Ship it');
    const attach = page.getByRole('button', { name: 'Attach', exact: true }).last();
    await pressTab(page);
    await expectFocusVisible(attach);
    await pressTab(page);
    await expectFocusVisible(send(page));
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('sent')).toHaveText('Sent: Ship it');
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`are accessible in ${theme}, from the right and narrow`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 600 });
      await openActions(page, 'actions', { theme, dir: 'rtl' });
      await page.keyboard.type('Ship it');
      await send(page).waitFor();
      await settle(page);
      await expectNoAxeViolations(page);
      await expectNoHorizontalScroll(page);
    });
  }

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);
    test('only fade', async ({ page }) => {
      await openActions(page);
      await expectSmooth(
        await recordMotion(page, {
          targets: { send: '[data-editor-actions]' },
          action: async () => {
            await page.keyboard.type('a');
            await send(page).waitFor();
          },
        }),
        { reducedMotion: true },
      );
    });
  });
});

test.describe('toolbar="selection"', () => {
  const story = 'forms-markdowneditor--toolbar-on-selection';
  const bubble = '[data-editor-bubble]';
  const field = (page: Page) => page.getByRole('textbox', { name: 'Description' });
  const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'Formatting' });

  /** The first `count` characters, by the keys. */
  async function select(page: Page, count: number) {
    await field(page).evaluate((el: HTMLTextAreaElement) => {
      el.focus();
      el.setSelectionRange(0, 0);
    });
    for (let step = 0; step < count; step++) await page.keyboard.press('Shift+ArrowRight');
  }

  /** Focused by the keys: the ring shows. Blurring it, to compare, would close the toolbar. */
  async function expectRing(button: Locator) {
    await expect(button).toBeFocused();
    expect(await button.evaluate((el) => el.matches(':focus-visible'))).toBe(true);
    await expect(button).not.toHaveCSS('box-shadow', 'none');
  }

  async function openSelection(page: Page, options?: Parameters<typeof openStory>[2]) {
    await openStory(page, story, options);
    await field(page).click();
    await settle(page);
  }

  test('comes and goes smoothly, above what is selected', async ({ page }) => {
    await openSelection(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { bubble },
        action: async () => {
          await select(page, 6);
          await toolbar(page).waitFor();
        },
      }),
    );
    await settle(page);
    const [tools, text] = await Promise.all([
      page.locator(bubble).boundingBox(),
      field(page).boundingBox(),
    ]);
    // The first line is 10px into the field, and the toolbar 8px above it.
    expect(Math.round(text!.y + 10 - tools!.y - tools!.height)).toBeGreaterThanOrEqual(6);
    expect(tools!.height).toBe(40);
    await expectSmooth(
      await recordMotion(page, {
        targets: { bubble },
        action: async () => {
          await page.keyboard.press('ArrowRight');
          await toolbar(page).waitFor({ state: 'detached' });
        },
      }),
    );
  });

  test('waits for a drag to end, and goes with a click', async ({ page }) => {
    await openSelection(page);
    const text = (await field(page).boundingBox())!;
    await page.mouse.move(text.x + 16, text.y + 20);
    await page.mouse.down();
    await page.mouse.move(text.x + 130, text.y + 20, { steps: 5 });
    await settle(page);
    await expect(toolbar(page)).toHaveCount(0);
    await page.mouse.up();
    await expect(toolbar(page)).toBeVisible();
    // Inside the selection, which only collapses once the pointer is up.
    await page.mouse.click(text.x + 60, text.y + 20);
    await expect(toolbar(page)).toHaveCount(0);
  });

  test('formats by the pointer and by the keys', async ({ page }) => {
    await openSelection(page);
    await select(page, 6);
    await toolbar(page).getByRole('button', { name: 'Bold' }).click();
    await expect(field(page)).toHaveValue(/^\*\*Select\*\* a few/);
    await expect(field(page)).toBeFocused();
    await expect(toolbar(page)).toBeVisible();
    await page.keyboard.press('Alt+F10');
    const heading = toolbar(page).getByRole('button', { name: 'Heading', exact: true });
    await expectRing(heading);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(toolbar(page).getByRole('button', { name: 'Italic' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(field(page)).toHaveValue(/^\*\*_Select_\*\* a few/);
    await expect(field(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(toolbar(page)).toHaveCount(0);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`is accessible in ${theme}, and fits a narrow screen from the right`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 600 });
      await openSelection(page, { theme, dir: 'rtl' });
      // Not by the arrows: which way they go depends on the direction.
      await page.keyboard.press('ControlOrMeta+a');
      await toolbar(page).waitFor();
      await settle(page);
      await expectNoAxeViolations(page);
      await expectNoHorizontalScroll(page);
      const tools = (await page.locator(bubble).boundingBox())!;
      expect(tools.x).toBeGreaterThanOrEqual(0);
      expect(tools.x + tools.width).toBeLessThanOrEqual(320);
      await expectTargetSize(toolbar(page).getByRole('button'));
    });
  }

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);
    test('only fades', async ({ page }) => {
      await openSelection(page);
      await expectSmooth(
        await recordMotion(page, {
          targets: { bubble },
          action: async () => {
            await select(page, 6);
            await toolbar(page).waitFor();
          },
        }),
        { reducedMotion: true },
      );
    });
  });

  test.describe('forced colours', () => {
    test.use(emulate.forcedColors);
    test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
    test('has an outline', async ({ page }) => {
      await openSelection(page);
      await select(page, 6);
      await expect(page.locator(bubble)).toHaveCSS('outline-style', 'solid');
      await page.keyboard.press('Alt+F10');
      const heading = toolbar(page).getByRole('button', { name: 'Heading', exact: true });
      await expect(heading).toBeFocused();
      await expect(heading).toHaveCSS('outline-style', 'solid');
    });
  });

  test.describe('touch', () => {
    test.use(emulate.touch);
    test('stands below the selection, clear of the menu of the system', async ({ page }) => {
      await openStory(page, story);
      await field(page).tap();
      await select(page, 6);
      await toolbar(page).waitFor();
      await settle(page);
      const [tools, text] = await Promise.all([
        page.locator(bubble).boundingBox(),
        field(page).boundingBox(),
      ]);
      expect(tools!.y).toBeGreaterThan(text!.y + 30);
    });
  });
});

test('no line between groups is left at the end of a wrapped row', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await openStory(page, playground);
  const toolbar = page.getByRole('toolbar').first();
  // A line that shows has a button on each side of it, on its own row.
  const loose = () =>
    toolbar.evaluate((bar) =>
      [...bar.querySelectorAll<HTMLElement>('[role="separator"]')].filter((line) => {
        if (getComputedStyle(line).opacity === '0') return false;
        const { top, bottom } = line.getBoundingClientRect();
        return [line.previousElementSibling, line.nextElementSibling].some((other) => {
          const box = other?.getBoundingClientRect();
          return box && (box.top >= bottom || box.bottom <= top);
        });
      }).length,
    );
  await expect.poll(loose).toBe(0);
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 667 });
    await expect.poll(loose).toBe(0);
  }
});
