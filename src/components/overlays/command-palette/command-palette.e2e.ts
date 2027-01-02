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
  test,
} from '../../../test/browser';

const story = (name: string) => `overlays-command-palette--${name}`;

const popup = '[role=dialog]';
const viewport = '[data-command-viewport]';
const search = '[data-command-search]';
const footer = '[data-command-footer]';
const message = '[data-command-message]';
const backdrop = '.bg-overlay';
const row = (value: string) => `[data-row="option:${value}"]`;

const dialog = (page: Page) => page.getByRole('dialog', { name: 'Command palette' });
const input = (page: Page) => page.getByRole('combobox');
const option = (page: Page, name: string | RegExp) => page.getByRole('option', { name });
const trigger = (page: Page) => page.getByRole('button', { name: 'Search' });
const highlighted = (page: Page) => page.locator('[role=option][data-highlighted]');
const box = async (locator: Locator) => (await locator.boundingBox())!;

async function openPalette(page: Page) {
  await trigger(page).click();
  await dialog(page).waitFor();
  await expect(input(page)).toBeFocused();
  await settle(page);
}

test.describe('title headings with dividers', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`are readable and ruled off, ${theme}`, async ({ page }) => {
      await openStory(page, story('title-headings'), { theme });
      await settle(page);
      const colors = await page
        .locator('[role=group] [aria-hidden=true]:not([data-command-message])')
        .evaluateAll((nodes) =>
          nodes
            .filter((node) => getComputedStyle(node).borderTopWidth === '1px')
            .map((node) => getComputedStyle(node).borderTopColor),
        );
      // None above the first group, one above each of the others.
      expect(colors.length).toBeGreaterThan(1);
      expect(colors[0]).toBe('rgba(0, 0, 0, 0)');
      for (const color of colors.slice(1)) expect(color).not.toBe('rgba(0, 0, 0, 0)');
      await expectNoAxeViolations(page);
    });
  }

  test('eases the line away as the group above it is filtered out', async ({ page }) => {
    await openStory(page, story('title-headings'));
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { list: viewport },
        action: async () => {
          await input(page).fill('New project');
          await expect(page.locator('[role=listbox] [role=group]')).toHaveCount(1);
        },
      }),
    );
  });
});

test.describe('layout', () => {
  test('is the panel of the design', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 640 });
    await openStory(page, story('default'));
    await settle(page);
    const panel = await box(dialog(page));
    expect(panel.width).toBe(440);
    expect(panel.height).toBe(420);
    expect(panel.x).toBe(260);
    expect(panel.y).toBe(56);
    const pill = await box(page.locator(search));
    expect([pill.width, pill.height]).toEqual([416, 48]);
    expect([pill.x - panel.x, pill.y - panel.y]).toEqual([12, 12]);
    const first = await box(option(page, /Design system/));
    const second = await box(option(page, /Invite people/));
    expect([first.width, first.height]).toEqual([416, 40]);
    expect(second.y - first.y - first.height).toBe(4);
    expect((await box(page.locator(footer))).height).toBe(48);
  });

  test('is as high as the design with the results of a search and with none', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 640 });
    await openStory(page, story('search'));
    await settle(page);
    expect((await box(dialog(page))).height).toBe(376);
    await openStory(page, story('no-results'));
    await settle(page);
    expect((await box(dialog(page))).height).toBe(294);
  });

  test('runs the loading line 24px in, along the bottom of the search field', async ({ page }) => {
    await openStory(page, story('loading'));
    await settle(page);
    const [pill, line] = await Promise.all([
      box(page.locator(search)),
      box(page.locator('[data-field-loading]')),
    ]);
    expect(line.x - pill.x).toBe(24);
    expect(pill.x + pill.width - line.x - line.width).toBe(24);
    expect(pill.y + pill.height - line.y - line.height).toBe(5);
    expect(line.height).toBe(2);
  });

  test('scrolls a long list between the search field and the footer', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 640 });
    await openStory(page, story('long-list'));
    await openPalette(page);
    const list = page.locator(viewport);
    const overflows = () => list.evaluate((el) => el.scrollHeight - el.clientHeight);
    expect((await box(dialog(page))).height).toBe(560);
    expect(await overflows()).toBeGreaterThan(10000);
    const top = await box(page.locator(search));
    const bottom = await box(page.locator(footer));

    await page.keyboard.press('End');
    await expect(option(page, 'File 300')).toHaveAttribute('data-highlighted');
    await expect(option(page, 'File 300')).toBeInViewport({ ratio: 1 });
    expect(await box(page.locator(search))).toEqual(top);
    expect(await box(page.locator(footer))).toEqual(bottom);

    await page.keyboard.press('Home');
    await expect(option(page, 'File 1').first()).toHaveAttribute('data-highlighted');
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeLessThanOrEqual(1);

    // Up past the top of the view, the row keeps a heading's room above it.
    await page.keyboard.press('End');
    for (let step = 0; step < 12; step++) await page.keyboard.press('ArrowUp');
    await expect(highlighted(page)).toBeInViewport({ ratio: 1 });

    // Typing goes back to the top.
    await input(page).fill('File 2');
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(0);
  });

  test('fits a short window, the list taking what is left', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 320 });
    await openStory(page, story('default'));
    await settle(page);
    const panel = await box(dialog(page));
    expect(panel.y + panel.height).toBeLessThanOrEqual(320);
    await expect(page.locator(footer)).toBeInViewport({ ratio: 1 });
    expect(await page.locator(viewport).evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(
      true,
    );
  });
});

test.describe('keyboard and focus', () => {
  test('opens with the hotkey from a text field and gives focus back', async ({ page }) => {
    await openStory(page, story('playground'));
    const note = page.getByRole('textbox', { name: 'Note' });
    await note.click();
    await page.keyboard.press('ControlOrMeta+k');
    await expect(input(page)).toBeFocused();
    await settle(page);
    await page.keyboard.press('ControlOrMeta+k');
    await expect(dialog(page)).toBeHidden();
    await expect(note).toBeFocused();
    await page.keyboard.press('ControlOrMeta+k');
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(note).toBeFocused();
  });

  test('gives focus back to the button that opened it', async ({ page }) => {
    await openStory(page, story('playground'));
    await trigger(page).focus();
    await page.keyboard.press('Enter');
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(trigger(page)).toBeFocused();
  });

  test('leaves focus where the app puts it once closed', async ({ page }) => {
    await openStory(page, story('after-close'));
    await openPalette(page);
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toBeHidden();
    const note = page.getByRole('textbox', { name: 'Note' });
    await expect(note).toBeFocused();
    // Not taken back by the trigger afterwards.
    await settle(page);
    await expect(note).toBeFocused();
  });

  test('keeps Tab inside, between the field and the esc button', async ({ page }) => {
    await openStory(page, story('playground'));
    await openPalette(page);
    const close = page.getByRole('button', { name: 'Close, esc' });
    await pressTab(page);
    await expectFocusVisible(close);
    await pressTab(page);
    await expect(input(page)).toBeFocused();
    await pressTab(page, { shift: true });
    await expect(close).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toBeHidden();
    await expect(trigger(page)).toBeFocused();
  });

  test('walks the list with the keys and selects text with Shift', async ({ page }) => {
    await openStory(page, story('playground'));
    await openPalette(page);
    await page.keyboard.type('road');
    await expect(highlighted(page)).toHaveAccessibleName('Roadmap 2027');
    await page.keyboard.press('ArrowDown');
    await expect(highlighted(page)).toHaveAccessibleName('Road trip budget');
    await page.keyboard.press('End');
    await expect(highlighted(page)).toHaveAccessibleName('roadshow-cover.png');
    await page.keyboard.press('Home');
    await expect(highlighted(page)).toHaveAccessibleName('Roadmap 2027');
    const id = await highlighted(page).getAttribute('id');
    await expect(input(page)).toHaveAttribute('aria-activedescendant', id!);
    await expect(input(page)).toBeFocused();

    const selection = () =>
      input(page).evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd]);
    await page.keyboard.press('End');
    await page.keyboard.press('Shift+Home');
    await expect.poll(selection).toEqual([0, 4]);

    await page.keyboard.press('Enter');
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByTestId('ran')).toHaveText('Ran: roadshow-cover.png');
  });

  test('leaves focus in the dialog a command opens, and returns it after', async ({ page }) => {
    await openStory(page, story('behaviours'));
    await openPalette(page);
    await page.keyboard.press('Enter');
    const modal = page.getByRole('dialog', { name: 'New project' });
    await expect(modal.getByRole('textbox', { name: 'Name' })).toBeFocused();
    await expect(dialog(page)).toBeHidden();
    await settle(page);
    await expect(modal.getByRole('textbox', { name: 'Name' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
    await expect(trigger(page)).toBeFocused();
  });

  test('closes alone inside a modal', async ({ page }) => {
    await openStory(page, story('in-modal'));
    await page.getByRole('button', { name: 'Open a modal' }).click();
    const inner = page.getByRole('button', { name: 'Search from the modal' });
    await inner.click();
    await expect(input(page)).toBeFocused();
    await settle(page);
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
    await expect(inner).toBeFocused();
  });

  test('leaves the hotkey to the modal that is open', async ({ page }) => {
    await openStory(page, story('behaviours'));
    await openPalette(page);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused();
    await settle(page);
    await page.keyboard.press('ControlOrMeta+k');
    await settle(page);
    await expect(dialog(page)).toBeHidden();
  });
});

test.describe('pointer', () => {
  test('highlights the row under it and runs it', async ({ page }) => {
    await openStory(page, story('playground'));
    await openPalette(page);
    await option(page, /Upload file/).hover();
    await expect(option(page, /Upload file/)).toHaveAttribute('data-highlighted');
    await expect(highlighted(page)).toHaveCount(1);
    // The pointer leaves: Enter still has something to run.
    await page.mouse.move(2, 2);
    await expect(option(page, /Upload file/)).toHaveAttribute('data-highlighted');
    await option(page, /Upload file/).click();
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByTestId('ran')).toHaveText('Ran: Upload file');
  });

  test('keeps the keys in the field after a press beside the commands', async ({ page }) => {
    await openStory(page, story('playground'));
    await openPalette(page);
    const panel = await box(dialog(page));
    const spots = [
      page.locator(footer),
      page.getByText('Actions', { exact: true }),
      page.getByRole('option', { name: /Toggle dark mode/ }),
    ];
    await spots[0]!.click();
    await expect(input(page)).toBeFocused();
    await spots[1]!.click();
    await expect(input(page)).toBeFocused();
    // The padding beside the rows, which is where a scrollbar would be.
    await page.mouse.click(panel.x + 4, panel.y + 150);
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(highlighted(page)).toHaveCount(1);
    await expect(dialog(page)).toBeVisible();
  });

  test('runs a command once, however fast it is pressed again', async ({ page }) => {
    await openStory(page, story('playground'));
    await openPalette(page);
    await option(page, /Invite people/).dblclick();
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByTestId('ran')).toHaveAttribute('data-count', '1');
    await openPalette(page);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByTestId('ran')).toHaveAttribute('data-count', '2');
  });

  test('closes with a press outside', async ({ page }) => {
    await openStory(page, story('playground'));
    await openPalette(page);
    await page.mouse.click(5, 300);
    await expect(dialog(page)).toBeHidden();
  });

  test('swaps the shortcut of the highlighted row for ↵ in the same place', async ({ page }) => {
    await openStory(page, story('default'));
    await settle(page);
    const item = option(page, /New project/);
    const opacity = (part: string) =>
      item.locator(part).evaluate((el) => Number(getComputedStyle(el).opacity));
    const label = await box(item.getByText('New project'));
    expect(await opacity('[data-shortcut]')).toBe(1);
    expect(await opacity('[data-enter-key]')).toBe(0);
    await item.hover();
    await settle(page);
    expect(await opacity('[data-shortcut]')).toBe(0);
    expect(await opacity('[data-enter-key]')).toBe(1);
    expect(await box(item.getByText('New project'))).toEqual(label);
  });
});

test.describe('motion', () => {
  test('opens and closes smoothly', async ({ page }) => {
    await openStory(page, story('playground'));
    await settle(page);
    const targets = { popup, backdrop };
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: async () => {
          await trigger(page).click();
          await dialog(page).waitFor();
        },
      }),
    );
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: async () => {
          await page.keyboard.press('Escape');
          await dialog(page).waitFor({ state: 'hidden' });
        },
      }),
    );
  });

  test('turns back halfway, both ways', async ({ page }) => {
    await openStory(page, story('playground'));
    await settle(page);
    const opened = await recordMotion(page, {
      targets: { popup },
      action: async () => {
        await page.keyboard.press('ControlOrMeta+k');
        await page.waitForTimeout(250);
        await page.keyboard.press('ControlOrMeta+k');
        await dialog(page).waitFor({ state: 'hidden' });
      },
    });
    // Turning back is meant to move against the first direction.
    const options = { ignore: ['jitter', 'backward'] as ('jitter' | 'backward')[] };
    await expectSmooth(opened, options);
    await openPalette(page);
    const closed = await recordMotion(page, {
      targets: { popup },
      action: async () => {
        await page.keyboard.press('ControlOrMeta+k');
        await page.waitForTimeout(150);
        await page.keyboard.press('ControlOrMeta+k');
        await expect(input(page)).toBeFocused();
      },
    });
    await expectSmooth(closed, options);
    await expect(dialog(page)).toBeVisible();
  });

  test('eases the height as a search takes results away and gives them back', async ({ page }) => {
    await openStory(page, story('playground'));
    await openPalette(page);
    const targets = { popup, viewport, footer, search };
    const type = async (text: string) => {
      await expectSmooth(
        await recordMotion(page, { targets, action: () => input(page).fill(text) }),
      );
      await settle(page);
    };
    // Nine commands to four, to one, to none, and back.
    await type('road');
    await type('roadmap.');
    await type('roadmap.q');
    await expect(page.locator(message)).toBeVisible();
    await type('roadmap.');
    await type('');
    await expect(option(page, /./)).toHaveCount(9);
  });

  test('turns the height back halfway', async ({ page }) => {
    await openStory(page, story('playground'));
    await openPalette(page);
    const recording = await recordMotion(page, {
      targets: { popup, footer },
      action: async () => {
        await input(page).fill('zzz');
        await page.waitForTimeout(300);
        await input(page).fill('');
      },
    });
    await expectSmooth(recording, { ignore: ['jitter', 'backward'] });
  });

  test('eases between hundreds of results and a few', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 640 });
    await openStory(page, story('long-list'));
    await openPalette(page);
    for (const text of ['File 299', '', 'zzz', '']) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { popup, footer },
          action: () => input(page).fill(text),
        }),
      );
      await settle(page);
    }
  });

  test('folds the rows that leave', async ({ page }) => {
    await openStory(page, story('playground'));
    await openPalette(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { gone: row('design'), stays: row('invite') },
        action: () => input(page).fill('in'),
      }),
      // The row ends up gone, which is what folding is for.
    );
  });

  test('keeps the results while loading, and eases to those that arrive', async ({ page }) => {
    await openStory(page, story('server-search'));
    await openPalette(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { popup, footer },
        action: async () => {
          await input(page).fill('roadm');
          await expect(page.locator('[data-field-loading]')).toBeVisible();
          await expect(option(page, /./)).toHaveCount(4);
          await expect(option(page, /./)).toHaveCount(2);
        },
        slowDown: 1,
      }),
    );
  });

  test('runs a command and closes without folding what the command changed', async ({ page }) => {
    await openStory(page, story('playground'));
    await openPalette(page);
    await input(page).fill('road');
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { popup, footer },
        action: async () => {
          await page.keyboard.press('Enter');
          await dialog(page).waitFor({ state: 'hidden' });
        },
      }),
    );
  });

  test.describe('reduced', () => {
    test.use(emulate.reducedMotion);

    test('only fades', async ({ page }) => {
      await openStory(page, story('playground'));
      await settle(page);
      await expectSmooth(
        await recordMotion(page, {
          targets: { popup, backdrop },
          action: async () => {
            await trigger(page).click();
            await dialog(page).waitFor();
          },
        }),
        { reducedMotion: true },
      );
      await settle(page);
      const resize = await page.evaluate(() => document.getAnimations().length);
      expect(resize).toBeLessThan(2);
      await input(page).fill('road');
      // No height is animated.
      expect(await page.locator(viewport).evaluate((el) => el.getAnimations().length)).toBe(0);
      await settle(page);
      await expectSmooth(
        await recordMotion(page, {
          targets: { popup },
          action: async () => {
            await page.keyboard.press('Escape');
            await dialog(page).waitFor({ state: 'hidden' });
          },
        }),
        { reducedMotion: true },
      );
    });
  });
});

test.describe('right to left', () => {
  test('mirrors the field, the rows and the footer', async ({ page }) => {
    await openStory(page, story('default'), { dir: 'rtl' });
    await settle(page);
    const close = await box(page.getByRole('button', { name: 'Close, esc' }));
    const field = await box(input(page));
    expect(close.x).toBeLessThan(field.x);
    const item = option(page, /New project/);
    const label = await box(item.getByText('New project'));
    const hint = await box(item.locator('[data-shortcut]'));
    expect(hint.x).toBeLessThan(label.x);
    // A key hint keeps its own direction, and the arrows their order.
    await expect(item.locator('[data-shortcut]')).toHaveCSS('direction', 'ltr');
    await expect(page.locator(`${footer} kbd`).first()).toHaveCSS('direction', 'ltr');
    const [move, open] = await Promise.all([
      box(page.getByText('to move')),
      box(page.getByText('to open')),
    ]);
    expect(open.x).toBeLessThan(move.x);
  });
});

test.describe('identifiers', () => {
  test('stand before the label and keep their order in right to left', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openStory(page, story('identifiers'), { dir });
      await openPalette(page);
      const item = option(page, /Export to CSV/);
      const key = await box(item.locator('[data-identifier]'));
      const label = await box(item.getByText('Export to CSV'));
      if (dir === 'ltr') expect(key.x + key.width).toBeLessThan(label.x);
      else expect(label.x + label.width).toBeLessThan(key.x);
      await expect(item.locator('[data-identifier]')).toHaveCSS('direction', 'ltr');
      await expect(item).toHaveAccessibleName('WEB-7 Export to CSV');
    }
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`are accessible in ${theme}`, async ({ page }) => {
      await openStory(page, story('identifiers'), { theme });
      await openPalette(page);
      await page.keyboard.type('web');
      await settle(page);
      await expectNoAxeViolations(page);
    });
  }

  test.describe('narrow', () => {
    test.use(emulate.reflow);
    test('fit beside a long label', async ({ page }) => {
      await openStory(page, story('identifiers'));
      await openPalette(page);
      await expectNoHorizontalScroll(page);
      expect(await page.locator(viewport).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
        true,
      );
    });
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('outlines the field, the highlighted row and the focused button', async ({ page }) => {
    await openStory(page, story('playground'));
    await openPalette(page);
    await expect(page.locator(search)).toHaveCSS('outline-style', 'solid');
    await expect(page.locator(search)).toHaveCSS('outline-width', '2px');
    await expect(highlighted(page)).toHaveCSS('outline-style', 'solid');
    await expect(option(page, /Invite people/).first()).toHaveCSS('outline-style', 'none');
    await expect(page.locator(viewport)).toHaveCSS('outline-style', 'none');
    await pressTab(page);
    await expectFocusVisible(page.getByRole('button', { name: 'Close, esc' }));
    await expect(page.locator(search)).toHaveCSS('outline-width', '1px');
  });
});

for (const [name, settings] of [
  ['320px wide', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);

    test('fits, and everything can be reached', async ({ page }) => {
      for (const id of ['default', 'long-content', 'no-results']) {
        await openStory(page, story(id));
        await settle(page);
        await expectNoHorizontalScroll(page);
        const panel = await box(dialog(page));
        const size = page.viewportSize()!;
        expect(panel.x).toBeGreaterThanOrEqual(0);
        expect(panel.x + panel.width).toBeLessThanOrEqual(size.width);
        await expect(page.locator(search)).toBeInViewport({ ratio: 1 });
        expect(
          await page.locator(viewport).evaluate((el) => el.scrollWidth <= el.clientWidth),
        ).toBe(true);
        await expectTargetSize(dialog(page).getByRole('button'));
      }
      await openStory(page, story('long-content'));
      await settle(page);
      await page.keyboard.press('End');
      await expect(option(page, 'No icon and no shortcut')).toBeInViewport({ ratio: 1 });
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('opens, scrolls and runs by taps', async ({ page }) => {
    await openStory(page, story('playground'));
    await trigger(page).tap();
    await dialog(page).waitFor();
    await expect(input(page)).toBeFocused();
    await settle(page);
    await option(page, /Invite people/).tap();
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByTestId('ran')).toHaveText('Ran: Invite people');
    await trigger(page).tap();
    await page.getByRole('button', { name: 'Close', exact: true }).tap();
    await expect(dialog(page)).toBeHidden();
  });

  test('closes with an X where there is no key to press', async ({ page }) => {
    await openStory(page, story('playground'));
    await trigger(page).tap();
    await dialog(page).waitFor();
    await settle(page);
    const close = page.getByRole('button', { name: 'Close', exact: true });
    await expect(close.locator('svg')).toBeVisible();
    await expect(close).not.toContainText('esc');
    const shown = await box(close);
    expect([shown.width, shown.height]).toEqual([28, 28]);
    // 44px to the finger, past what is drawn.
    await page.touchscreen.tap(shown.x + shown.width / 2, shown.y - 7);
    await expect(dialog(page)).toBeHidden();
  });
});

test.describe('accessibility', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`is accessible open, in ${theme}`, async ({ page }) => {
      for (const id of ['default', 'search', 'no-results', 'loading', 'long-content']) {
        await openStory(page, story(id), { theme });
        await settle(page);
        await expectNoAxeViolations(page);
      }
      await openStory(page, story('long-list'), { theme });
      await openPalette(page);
      await expectNoAxeViolations(page);
    });
  }

  test('has accessible stories as they open', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'axe reads the same tree in each');
    await checkStoriesA11y(page, 'Overlays/Command palette');
  });
});

test.describe('steps and details', () => {
  const chip = '[data-command-step]';
  async function openSteps(page: Page, options: Parameters<typeof openStory>[2] = {}) {
    await openStory(page, story('steps'), options);
    await openPalette(page);
  }

  const leaving = '[data-command-viewport] > [data-leaving]';

  /**
   * Whether the change of step is a cross-fade: a copy of the old list fades out
   * while the new one fades in under it, and nothing else jumps.
   */
  async function expectStep(page: Page, action: () => Promise<unknown>) {
    await expectSmooth(
      await recordMotion(page, { targets: { popup, viewport, search, footer, chip }, action }),
      { ignore: ['missing'] },
    );
  }

  test('highlights the first command of each list, from its top', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 320 });
    await openSteps(page);
    const list = page.locator(viewport);
    // The last but one leads nowhere: the second is the one that does.
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await option(page, /Road trip/).waitFor();
    await expect(highlighted(page)).toHaveAccessibleName('Roadmap 2027');
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(0);
    await page.keyboard.press('End');
    await page.keyboard.press('Escape');
    await option(page, /New issue/).waitFor();
    await expect(highlighted(page)).toHaveAccessibleName(/Assign to/);
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(0);
    await expect(input(page)).toHaveAttribute(
      'aria-activedescendant',
      (await highlighted(page).getAttribute('id'))!,
    );
  });

  test('goes on to a step and back smoothly', async ({ page }) => {
    await openSteps(page);
    await expectStep(page, async () => {
      await page.keyboard.press('Enter');
      await option(page, /Anna/).waitFor();
    });
    await expect(input(page)).toHaveAccessibleName('Assign, Find a person…');
    await expectStep(page, async () => {
      await page.keyboard.press('Escape');
      await option(page, /New issue/).waitFor();
    });
    await expect(dialog(page)).toBeVisible();
    await expect(page.locator(chip)).toHaveCount(0);
    await expect(page.locator(leaving)).toHaveCount(0);
  });

  test('fades the old list out over the new one', async ({ page }) => {
    await openSteps(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { leaving },
        action: async () => {
          await page.keyboard.press('Enter');
          await option(page, /Anna/).waitFor();
        },
      }),
      // The copy takes the place of the list at once, and is gone once unseen.
      { ignore: ['abrupt-enter', 'abrupt-exit', 'missing'] },
    );
  });

  test('keeps a blocked command highlightable and readable', async ({ page }) => {
    await openSteps(page);
    await page.keyboard.press('End');
    await expect(highlighted(page)).toContainText('Needs a connection');
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('marks matches, readably in the dark', async ({ page }) => {
    await openSteps(page, { theme: 'dark' });
    await page.keyboard.type('iss');
    await expect(page.locator('mark').first()).toBeVisible();
    await settle(page);
    await expectNoAxeViolations(page);
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);
    test('changes step without moving', async ({ page }) => {
      await openSteps(page);
      await expectSmooth(
        await recordMotion(page, {
          targets: { popup, search, chip },
          action: async () => {
            await page.keyboard.press('Enter');
            await option(page, /Anna/).waitFor();
          },
        }),
        { reducedMotion: true, ignore: ['missing'] },
      );
    });
  });

  test.describe('narrow', () => {
    test.use(emulate.reflow);
    test('fits a step with its chip', async ({ page }) => {
      await openSteps(page, { dir: 'rtl' });
      await page.keyboard.press('Enter');
      await option(page, /Anna/).waitFor();
      await settle(page);
      await expectNoHorizontalScroll(page);
      await expectTargetSize(page.locator(chip));
    });
  });
});

test.describe('on a touch screen', () => {
  // Firefox does not say its pointer is coarse when it is only emulated.
  test.skip(({ browserName }) => browserName === 'firefox');
  test.use(emulate.touch);

  test('shows no keys to press', async ({ page }) => {
    await openStory(page, story('default'));
    await expect(dialog(page)).toBeVisible();
    await expect(page.locator(footer)).toHaveCount(0);
  });
});
