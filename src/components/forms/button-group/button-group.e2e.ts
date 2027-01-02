import type { Locator, Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectFocusReturns,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  expectTargetSize,
  openStory,
  pressTab,
  recordMotion,
  settle,
  tabSequence,
  tabTo,
  test,
  type AnalyzeOptions,
} from '../../../test/browser';

const themes = ['light', 'dark'] as const;
const variants = ['primary', 'secondary', 'soft'];
const sizes = [
  ['sm', 16],
  ['md', 20],
  ['lg', 24],
] as const;

/** The buttons of the motion story, or the copy that is folding away. */
const members = {
  group: '[data-testid=group]',
  first: '[data-testid=first]',
  start: '[data-testid=start]',
  middle: '[data-testid=middle]',
  end: '[data-testid=end]',
  last: '[data-testid=last]',
};

const toggle = (page: Page, which: 'first' | 'middle' | 'last') =>
  page.getByRole('button', { name: `Toggle ${which}` });

// A change of mind halfway goes back the way it came, on purpose.
const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward', 'flicker', 'missing'] };

async function smoothToggle(page: Page, button: Locator, options: AnalyzeOptions = {}) {
  const recording = await recordMotion(page, { targets: members, action: () => button.click() });
  await expectSmooth(recording, { ...options, ignore: ['missing', ...(options.ignore ?? [])] });
}

const corners = (element: Locator) =>
  element.evaluate((node) => getComputedStyle(node).borderRadius);

/** A computed style on every frame while the action runs. */
async function framesOf(element: Locator, property: string, action: () => Promise<unknown>) {
  const handle = await element.evaluateHandle((node, name) => {
    const frames: string[] = [];
    const tick = () => {
      frames.push(getComputedStyle(node).getPropertyValue(name));
      if (frames.length < 150) requestAnimationFrame(tick);
    };
    tick();
    return frames;
  }, property);
  await action();
  await element.page().waitForFunction((frames) => frames.length >= 150, handle);
  return handle.jsonValue();
}

test.describe('shape', () => {
  test('is a pill outside, with 6px corners and 2px between', async ({ page }) => {
    await openStory(page, 'forms-buttongroup--matrix');
    for (const variant of variants) {
      for (const [size, outer] of sizes) {
        const row = page.getByRole('group', { name: `${variant} ${size} row` }).getByRole('button');
        await expect(row.nth(0)).toHaveCSS('border-radius', `${outer}px 6px 6px ${outer}px`);
        await expect(row.nth(1)).toHaveCSS('border-radius', '6px');
        await expect(row.nth(2)).toHaveCSS('border-radius', `6px ${outer}px ${outer}px 6px`);
        const column = page
          .getByRole('group', { name: `${variant} ${size} column` })
          .getByRole('button');
        await expect(column.nth(0)).toHaveCSS('border-radius', `${outer}px ${outer}px 6px 6px`);
        await expect(column.nth(2)).toHaveCSS('border-radius', `6px 6px ${outer}px ${outer}px`);

        const boxes = await Promise.all((await row.all()).map((button) => button.boundingBox()));
        expect(boxes[0]!.height).toBe(outer * 2);
        expect(boxes[1]!.x - (boxes[0]!.x + boxes[0]!.width)).toBeCloseTo(2, 1);
        const stacked = await Promise.all((await column.all()).map((b) => b.boundingBox()));
        expect(stacked[1]!.y - (stacked[0]!.y + stacked[0]!.height)).toBeCloseTo(2, 1);
        for (const box of stacked) expect(box!.width).toBeCloseTo(160, 2);
      }
    }
  });

  test('mirrors the corners right to left', async ({ page }) => {
    await openStory(page, 'forms-buttongroup--playground', { dir: 'rtl' });
    const buttons = page.getByRole('button');
    await expect(buttons.first()).toHaveCSS('border-radius', '6px 16px 16px 6px');
    await expect(buttons.last()).toHaveCSS('border-radius', '16px 6px 6px 16px');
    const first = (await buttons.first().boundingBox())!;
    expect(first.x).toBeGreaterThan((await buttons.last().boundingBox())!.x);
  });

  test('keeps its shape while the popups of its buttons open', async ({ page }) => {
    await openStory(page, 'forms-buttongroup--with-popups');
    // Open popups hide or inert the page around them, so no roles here.
    const buttons = page.locator('[data-orientation] > button');
    const shape = async () => ({
      corners: await Promise.all((await buttons.all()).map(corners)),
      widths: await buttons.evaluateAll((all) => all.map((b) => (b as HTMLElement).offsetWidth)),
    });
    const closed = await shape();
    for (const name of ['Share', 'More']) {
      await buttons.filter({ hasText: name }).click();
      await settle(page);
      expect(await shape(), name).toEqual(closed);
      await page.keyboard.press('Escape');
      await settle(page);
      expect(await shape(), name).toEqual(closed);
    }
    await expect(page.locator('[data-button-group-ghost]')).toHaveCount(0);
  });

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`lines the menu up with the end of the group, ${dir}`, async ({ page }) => {
      await openStory(page, 'forms-splitbutton--playground', { dir });
      await page.getByRole('button', { name: 'More publishing options' }).click();
      await page.getByRole('menu').waitFor();
      await settle(page);
      const group = (await page.locator('.button-group').boundingBox())!;
      const menu = (await page.getByRole('menu').boundingBox())!;
      expect(menu.width).toBeCloseTo(240, 0);
      expect(menu.y - (group.y + group.height)).toBeCloseTo(8, 0);
      const end = (box: typeof group) => (dir === 'ltr' ? box.x + box.width : box.x);
      expect(end(menu)).toBeCloseTo(end(group), 0);
    });
  }

  test('keeps the corners while its menu is open', async ({ page }) => {
    await openStory(page, 'forms-splitbutton--playground');
    const main = page.getByRole('button', { name: 'Publish', exact: true });
    const more = page.getByRole('button', { name: 'More publishing options' });
    const closed = [await corners(main), await corners(more)];
    expect(closed).toEqual(['20px 6px 6px 20px', '6px 20px 20px 6px']);
    const width = (await page.getByRole('group').boundingBox())!.width;
    await more.click();
    await expect(page.getByRole('menu')).toBeVisible();
    await settle(page);
    // The open menu makes the page around it inert, so no roles here.
    const buttons = page.locator('.button-group > button');
    expect([await corners(buttons.first()), await corners(buttons.last())]).toEqual(closed);
    expect((await page.locator('.button-group').boundingBox())!.width).toBe(width);
  });
});

test.describe('motion', () => {
  test('buttons fold in and out, at either end and between', async ({ page }) => {
    await openStory(page, 'forms-buttongroup--motion');
    for (const which of ['middle', 'middle', 'first', 'last', 'first', 'last'] as const) {
      await smoothToggle(page, toggle(page, which));
      await settle(page);
    }
    await expect(page.locator('[data-button-group-ghost]')).toHaveCount(0);
  });

  test('a column folds too', async ({ page }) => {
    await openStory(page, 'forms-buttongroup--motion', { args: { orientation: 'vertical' } });
    for (const which of ['middle', 'middle', 'last', 'last'] as const) {
      await smoothToggle(page, toggle(page, which));
    }
  });

  test('the corner of the new end eases', async ({ page }) => {
    await openStory(page, 'forms-buttongroup--motion');
    const end = page.locator(members.end);
    for (let time = 0; time < 2; time++) {
      const frames = await framesOf(end, 'border-top-right-radius', () =>
        toggle(page, 'last').click(),
      );
      expect(new Set(frames).size).toBeGreaterThan(4);
      await settle(page);
    }
    await expect(end).toHaveCSS('border-top-right-radius', '20px');
  });

  test('reverses halfway and takes rapid toggling', async ({ page }) => {
    await openStory(page, 'forms-buttongroup--motion');
    for (const which of ['middle', 'last'] as const) {
      for (const [times, pause] of [
        [2, 250],
        [7, 60],
      ]) {
        const recording = await recordMotion(page, {
          targets: members,
          action: async () => {
            for (let index = 0; index < times!; index++) {
              await toggle(page, which).click();
              await page.waitForTimeout(pause!);
            }
          },
        });
        await expectSmooth(recording, reversed);
      }
    }
    await settle(page);
    await expect(page.locator('[data-button-group-ghost]')).toHaveCount(0);
    // Nine clicks each: the middle one is gone and the last one is there.
    await expect(page.locator(members.group).getByRole('button')).toHaveText([
      'Copy',
      'Archive',
      'Delete',
    ]);
  });

  test('is smooth at the real speed', async ({ page }) => {
    await openStory(page, 'forms-buttongroup--motion');
    const recording = await recordMotion(page, {
      targets: members,
      slowDown: 1,
      action: () => toggle(page, 'middle').click(),
    });
    await expectSmooth(recording, { ignore: ['missing'] });
  });

  test('under reduced motion buttons only fade', async ({ page }) => {
    await openStory(page, 'forms-buttongroup--motion', { reducedMotion: true });
    for (const which of ['middle', 'middle', 'last', 'last'] as const) {
      const before = await page.locator(members.end).boundingBox();
      await smoothToggle(page, toggle(page, which), { reducedMotion: true });
      expect(before).not.toBeNull();
    }
  });

  test('the split button eases to the width of a new label', async ({ page }) => {
    await openStory(page, 'forms-splitbutton--merge');
    const targets = {
      group: '.button-group',
      main: '.button-group > button:first-of-type',
      more: '.button-group > button:last-of-type',
    };
    for (const option of ['Squash and merge', 'Create a merge commit']) {
      await page.getByRole('button', { name: 'More merge options' }).click();
      const item = page.getByRole('menuitemradio', { name: option });
      await item.waitFor();
      await settle(page);
      const recording = await recordMotion(page, { targets, action: () => item.click() });
      // The pressed look and the chevron go as the label changes.
      await expectSmooth(recording);
      await settle(page);
    }
    await expect(page.getByRole('button', { name: 'Merge pull request' })).toBeVisible();
  });

  test('the spinner of the main action joins without a jump', async ({ page }) => {
    await openStory(page, 'forms-splitbutton--loading');
    const targets = {
      group: '.button-group',
      main: '.button-group > button:first-of-type',
      more: '.button-group > button:last-of-type',
    };
    const main = page.getByRole('button', { name: 'Publish', exact: true });
    await expectSmooth(await recordMotion(page, { targets, action: () => main.click() }));
  });

  test('under reduced motion a new label only fades', async ({ page }) => {
    await openStory(page, 'forms-splitbutton--merge', { reducedMotion: true });
    await page.getByRole('button', { name: 'More merge options' }).click();
    const item = page.getByRole('menuitemradio', { name: 'Squash and merge' });
    await item.waitFor();
    await settle(page);
    const recording = await recordMotion(page, {
      targets: { group: '.button-group', more: '.button-group > button:last-of-type' },
      action: () => item.click(),
    });
    await expectSmooth(recording, { reducedMotion: true });
  });

  test('the menu opens and closes smoothly and the chevron turns', async ({ page }) => {
    await openStory(page, 'forms-splitbutton--playground');
    const more = page.getByRole('button', { name: 'More publishing options' });
    const chevron = page.locator('.button-group > button:last-of-type > span');
    const menu = page.getByRole('menu');
    // Long enough to be seen on the way, even where opening the menu takes a while.
    await page.evaluate(() =>
      document.documentElement.style.setProperty('--lurt-duration-quick', '600ms'),
    );
    const turn = await framesOf(chevron, 'rotate', () => more.click());
    expect(new Set(turn).size).toBeGreaterThan(4);
    await page.keyboard.press('Escape');
    await menu.waitFor({ state: 'hidden' });
    await settle(page);
    for (const action of [
      async () => {
        await more.click();
        await menu.waitFor();
      },
      async () => {
        await page.keyboard.press('Escape');
        await menu.waitFor({ state: 'hidden' });
      },
    ]) {
      await expectSmooth(await recordMotion(page, { targets: { menu: '[role=menu]' }, action }));
    }
  });
});

test.describe('keyboard and focus', () => {
  test('each button is a stop of Tab, in reading order', async ({ page }) => {
    await openStory(page, 'forms-buttongroup--playground');
    expect(await tabSequence(page, 3)).toEqual([
      'button "Copy"',
      'button "Duplicate"',
      'button "Archive"',
    ]);
  });

  for (const theme of themes) {
    for (const variant of variants) {
      test(`shows the focus of each button, ${variant} ${theme}`, async ({ page }) => {
        await openStory(page, 'forms-buttongroup--playground', { theme, args: { variant } });
        for (const button of await page.getByRole('button').all()) {
          await pressTab(page);
          await settle(page);
          await expectFocusVisible(button);
          // Over the neighbours, which come later in the DOM.
          await expect(button).toHaveCSS('z-index', '1');
        }
      });
    }
  }

  test('the menu opens with the keyboard and gives the focus back', async ({ page }) => {
    await openStory(page, 'forms-splitbutton--playground');
    const more = page.getByRole('button', { name: 'More publishing options' });
    await tabTo(page, more);
    await settle(page);
    await expectFocusVisible(more);
    await expectFocusReturns(more, page.getByRole('menu'));
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Schedule' })).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.getByRole('menuitem', { name: 'Discard' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu')).toBeHidden();
    await expect(more).toBeFocused();
  });

  test('keeps the focus while the main action runs', async ({ page }) => {
    await openStory(page, 'forms-splitbutton--loading');
    const main = page.getByRole('button', { name: 'Publish', exact: true });
    const more = page.getByRole('button', { name: 'More publishing options' });
    await tabTo(page, main);
    await page.keyboard.press('Enter');
    await expect(main).toHaveAttribute('aria-busy', 'true');
    await expect(more).toHaveAttribute('aria-disabled', 'true');
    await pressTab(page);
    await expect(more).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await more.click({ force: true });
    await settle(page);
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(main).not.toHaveAttribute('aria-busy', 'true', { timeout: 10_000 });
    await more.press('Enter');
    await expect(page.getByRole('menu')).toBeVisible();
  });

  test('a button that removes itself hands the focus on', async ({ page }) => {
    await openStory(page, 'forms-buttongroup--removal');
    const button = (name: string) => page.getByRole('button', { name });
    await tabTo(page, button('Duplicate'));
    await page.keyboard.press('Enter');
    await expect(button('Archive')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(button('Copy')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button')).toHaveCount(0);
  });

  test('a removal does not take the focus the user has put elsewhere', async ({ page }) => {
    await openStory(page, 'forms-buttongroup--motion');
    await page.locator(members.middle).click();
    await page.mouse.click(600, 500);
    await toggle(page, 'middle').evaluate((element: HTMLButtonElement) => element.click());
    await expect(page.locator(members.middle)).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  });
});

test.describe('accessibility', () => {
  for (const title of ['Forms/ButtonGroup', 'Forms/SplitButton']) {
    test(`${title} has accessible stories`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'axe reads the same in every engine');
      await checkStoriesA11y(page, title);
    });
  }

  for (const theme of themes) {
    test(`is accessible with the menu open, ${theme}`, async ({ page }) => {
      for (const variant of variants) {
        await openStory(page, 'forms-splitbutton--playground', { theme, args: { variant } });
        await page.getByRole('button', { name: 'More publishing options' }).click();
        await page.getByRole('menu').waitFor();
        await expectNoAxeViolations(page);
      }
    });
  }
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test.use(emulate.forcedColors);

  test('keeps an edge around each button and shows focus', async ({ page }) => {
    for (const variant of variants) {
      await openStory(page, 'forms-buttongroup--playground', {
        forcedColors: true,
        args: { variant },
      });
      for (const button of await page.getByRole('button').all()) {
        await expect(button).toHaveCSS('outline-style', 'solid');
        await pressTab(page);
        await settle(page);
        await expectFocusVisible(button);
      }
    }
  });
});

test.describe('layout', () => {
  test.describe('320px wide', () => {
    test.use(emulate.reflow);

    for (const dir of ['ltr', 'rtl'] as const) {
      test(`long labels wrap inside the group, ${dir}`, async ({ page }) => {
        for (const story of [
          'forms-buttongroup--long-content',
          'forms-buttongroup--playground',
          'forms-splitbutton--long-content',
        ]) {
          await openStory(page, story, { dir });
          await expectNoHorizontalScroll(page);
          // Also next to a label that has wrapped, the buttons of a row line up.
          for (const row of await page.locator('[data-orientation=horizontal]').all()) {
            const heights = await row
              .locator('> button')
              .evaluateAll((all) => all.map((button) => button.getBoundingClientRect().height));
            expect(new Set(heights).size, story).toBeLessThanOrEqual(1);
          }
          for (const button of await page.getByRole('button').all()) {
            expect(
              await button.evaluate((element) => element.scrollWidth - element.clientWidth),
              story,
            ).toBeLessThanOrEqual(0);
          }
        }
      });
    }
  });

  test.describe('200% zoom', () => {
    test.use(emulate.zoom200);

    test('fits', async ({ page }) => {
      for (const story of ['forms-buttongroup--examples', 'forms-buttongroup--long-content']) {
        await openStory(page, story);
        await expectNoHorizontalScroll(page);
      }
    });
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('works with taps and is big enough to hit', async ({ page }) => {
    await openStory(page, 'forms-splitbutton--playground', { args: { size: 'sm' } });
    await expectTargetSize(page.getByRole('button'));
    await page.getByRole('button', { name: 'More publishing options' }).tap();
    await page.getByRole('menuitem', { name: 'Schedule' }).tap();
    await expect(page.getByRole('menu')).toBeHidden();
  });
});
