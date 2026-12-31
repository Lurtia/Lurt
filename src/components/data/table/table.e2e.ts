// The table in real browsers. Not covered here, and why:
// - forms: the table holds no form value; its checkboxes are the caller's.
// - swipe: the design has none.
// - disabled as a whole: a table is not a control. Rows can be disabled.
// - Escape and focus trapping: the table opens no layer.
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

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const checkbox = (page: Page, name: string) => page.getByRole('checkbox', { name, exact: true });
const table = (page: Page) => page.getByRole('table');
const member = (page: Page, id: string) => page.locator(`[data-member=${id}]`);
// Clicks while things still move, without waiting for them to stop.
const click = (page: Page, name: string) => button(page, name).click({ force: true });
const search = (page: Page, value: string) => page.getByRole('textbox').fill(value, { force: true });

/** The layer on show is marked, so that what is recorded is the one that replaces it. */
async function next(page: Page, box: string) {
  await page.locator(`${box} > div > *`).evaluate((layer) => layer.setAttribute('data-old', ''));
  return `${box} > div > :not([data-old])`;
}

const members = (page: Page, options?: Parameters<typeof openStory>[2]) =>
  openStory(page, 'data-table--members', options);

/** The rows of the body as they are read, by the name in each. */
const order = (page: Page) =>
  page
    .locator('[data-member]:not([data-exiting])')
    .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-member')));

const rows = {
  anna: '[data-member=anna]',
  marek: '[data-member=marek]',
  julia: '[data-member=julia]',
  piotr: '[data-member=piotr]',
  card: '.shadow-soft-4',
};
const body = {
  card: '.shadow-soft-4',
  header: '[role=table] > div:first-child',
  body: '[role=table] > div:last-child',
};
const bar = { bar: '[class*="bg-row-selected"][class*="min-h-12"]', table: '[role=table]' };

/**
 * Turned round halfway: things go back by design, and they still may not jump.
 * The harness compares a frame with its neighbours, which WebKit's uneven frame
 * times upset as soon as the speed changes, so the size of each step is checked.
 */
async function turns(page: Page, targets: Record<string, string>, action: () => Promise<unknown>) {
  const recording = await recordMotion(page, { targets, action });
  await expectSmooth(recording, {
    allowReturn: true,
    ignore: ['jitter', 'backward', 'overshoot', 'jump'],
  });
  // Four times slowed, nothing travels this far in a frame unless it snaps.
  const limits = { y: 24, height: 24, opacity: 0.2 };
  const snaps: string[] = [];
  for (const name of Object.keys(targets)) {
    for (const [index, frame] of recording.frames.entries()) {
      const last = recording.frames[index - 1];
      const now = frame.targets[name];
      const before = last?.targets[name];
      if (!last || !now || !before || before.opacity < 0.05) continue;
      // A dropped frame covers the ground of several.
      const frames = Math.max(1, (frame.time - last.time) / 17);
      for (const [property, limit] of Object.entries(limits)) {
        const key = property as keyof typeof limits;
        const step = Math.abs(now[key] - before[key]);
        if (step > limit * frames) snaps.push(`${name} ${key} by ${step} at frame ${index}`);
      }
    }
  }
  expect(snaps).toEqual([]);
}

async function smooth(
  page: Page,
  targets: Record<string, string>,
  action: () => Promise<unknown>,
  options?: AnalyzeOptions,
  slowDown = 4,
) {
  await expectSmooth(await recordMotion(page, { targets, action, slowDown }), options);
}

test.describe('motion', () => {
  test.beforeEach(({ page }) => members(page));

  test('sorts the rows', async ({ page }) => {
    await smooth(page, rows, () => click(page, 'Last active'));
    await smooth(page, rows, () => click(page, 'Last active'));
    expect(await order(page)).toEqual(['piotr', 'julia', 'marek', 'anna']);
    // And at the real speed.
    await smooth(page, rows, () => click(page, 'Last active'), undefined, 1);
  });

  test('sorts again while the rows are still on their way', async ({ page }) => {
    await turns(page, rows, async () => {
      await click(page, 'Last active');
      await page.waitForTimeout(150);
      await click(page, 'Last active');
      await page.waitForTimeout(100);
      await click(page, 'Member');
      await page.waitForTimeout(50);
      await click(page, 'Member');
    });
  });

  test('sorts while rows are leaving', async ({ page }) => {
    await turns(page, rows, async () => {
      await search(page, 'a ');
      await page.waitForTimeout(350);
      await click(page, 'Last active');
    });
  });

  test('removes rows and brings them back', async ({ page }) => {
    await smooth(page, rows, () => search(page, 'a k'));
    await smooth(page, rows, () => search(page, ''));
  });

  test('brings back rows that are still leaving', async ({ page }) => {
    await turns(page, rows, async () => {
      await search(page, 'a k');
      await page.waitForTimeout(350);
      await search(page, '');
      await page.waitForTimeout(100);
      await search(page, 'a k');
      await page.waitForTimeout(100);
      await search(page, '');
    });
  });

  test('swaps rows, loading and error', async ({ page }) => {
    await smooth(page, body, () => click(page, 'Show loading'));
    await smooth(page, body, () => click(page, 'Show error'));
    await smooth(page, body, () => click(page, 'Show rows'));
  });

  test('changes state again halfway', async ({ page }) => {
    await turns(page, body, async () => {
      await click(page, 'Show loading');
      await page.waitForTimeout(300);
      await click(page, 'Show rows');
      await page.waitForTimeout(100);
      await click(page, 'Show error');
      await page.waitForTimeout(100);
      await click(page, 'Show rows');
    });
  });

  test('shows the empty state and leaves it', async ({ page }) => {
    await smooth(page, body, () => search(page, 'zzz'));
    await smooth(page, body, () => search(page, ''));
  });

  test('follows rows that change while the body is still resizing', async ({ page }) => {
    await search(page, 'zzz');
    await expect(member(page, 'anna')).toHaveCount(0);
    // The recorder rewinds what is already running: let the empty state arrive.
    await settle(page);
    await turns(page, { card: body.card, body: body.body }, async () => {
      await search(page, '');
      await page.waitForTimeout(200);
      await search(page, 'a ');
    });
  });

  test('closes and opens the selection bar, and reverses it', async ({ page }) => {
    await smooth(page, bar, () => click(page, 'Clear'));
    await smooth(page, bar, () => checkbox(page, 'Select all rows').click());
    await turns(page, bar, async () => {
      await click(page, 'Clear');
      await page.waitForTimeout(200);
      await checkbox(page, 'Select all rows').click({ force: true });
      await page.waitForTimeout(100);
      await checkbox(page, 'Select all rows').click({ force: true });
    });
  });

  test('removes the selected rows', async ({ page }) => {
    await smooth(page, rows, () => click(page, 'Remove'));
  });

  test('swaps the sort icons and the loading placeholder of the check column', async ({ page }) => {
    const sortIcon = (nth: number) =>
      `[role=columnheader][aria-sort] button > span:last-child > span:nth-child(${nth})`;
    await smooth(page, { none: sortIcon(1), ascending: sortIcon(2), descending: sortIcon(3) }, () =>
      click(page, 'Member'),
    );
    await smooth(page, { check: '[role=columnheader]:first-child > :not(.sr-only)' }, () =>
      click(page, 'Show loading'),
    );
  });

  test('cross-fades the count in the bar and the summary under the table', async ({ page }) => {
    const count = await next(page, '[aria-hidden=true]:has(> div > div)');
    await smooth(page, { count }, () => checkbox(page, 'Select all rows').click());
    const summary = await next(page, '[role=status]:has(> div)');
    await smooth(page, { summary }, () => search(page, 'a k'));
    await expect(page.locator(summary)).toHaveText('Showing 1 of 24 members');
  });

  test('paints every column of a table scrolled sideways while its body resizes', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 420, height: 800 });
    await table(page).evaluate((element) => {
      element.scrollLeft = element.scrollWidth;
      // Slowed down, to look halfway.
      document.documentElement.style.setProperty('--lurt-duration-base', '4000ms');
    });
    // A click from a script scrolls nothing back.
    await button(page, 'Show loading').evaluate((element: HTMLElement) => element.click());
    await page.waitForTimeout(500);
    // The box that clips while it resizes is as wide as the rows.
    const widths = await table(page).evaluate((element) => {
      const box = element.lastElementChild!.firstElementChild!;
      const row = box.querySelector(':scope > :not([inert]) [role=row]')!;
      return [box.getBoundingClientRect().width, row.getBoundingClientRect().width];
    });
    expect(widths[0]).toBeGreaterThanOrEqual(widths[1]! - 1);
  });
});

// A box the caller scrolls, with no `position` of its own: the status region
// after the table, out of sight, must not stick out of it and stretch the page.
test('does not stretch the page from a box that scrolls', async ({ page }) => {
  await members(page);
  await table(page).waitFor();
  const heights = await page.evaluate(() => {
    const own = document.querySelector('[role=table]')!;
    const scroller = document.createElement('div');
    scroller.style.cssText = 'height: 120px; overflow: auto';
    const filler = document.createElement('div');
    filler.style.height = '5000px';
    own.before(scroller);
    // The table and the status region that follows it.
    scroller.append(filler, own, own.nextElementSibling!);
    const root = document.documentElement;
    return { page: root.scrollHeight, view: root.clientHeight };
  });
  expect(heights.page).toBeLessThanOrEqual(heights.view);
});

test.describe('rows removed from a popup', () => {
  test.beforeEach(({ page }) => openStory(page, 'data-table--row-actions'));

  async function choose(page: Page, name: string, item: string) {
    await button(page, `Actions for ${name}`).focus();
    await page.keyboard.press('Enter');
    const entry = page.getByRole('menuitem', { name: item, exact: true });
    await expect(entry).toBeVisible();
    await entry.focus();
    await page.keyboard.press('Enter');
  }

  test('a menu hands the focus to the next row', async ({ page }) => {
    await choose(page, 'Marek Nowak', 'Remove');
    await expect(member(page, 'marek')).toHaveCount(0);
    await expect(button(page, 'Actions for Julia Sikora')).toBeFocused();
  });

  test('a dialog opened from the menu does too', async ({ page }) => {
    await choose(page, 'Piotr Wilk', 'Remove, but ask');
    await button(page, 'Remove').click();
    await expect(member(page, 'piotr')).toHaveCount(0);
    await expect(button(page, 'Actions for Julia Sikora')).toBeFocused();
  });

  test('a cancelled dialog leaves it where it came from', async ({ page }) => {
    await choose(page, 'Marek Nowak', 'Remove, but ask');
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button(page, 'Actions for Marek Nowak')).toBeFocused();
  });
});

test.describe('motion of stacked rows', () => {
  test('removes them, brings them back and gives way to the empty state', async ({ page }) => {
    await openStory(page, 'data-table--narrow');
    const row = (name: string) => `[data-slot=table-row]:has([aria-label="Select ${name}"])`;
    const stacked = {
      anna: row('Anna Kowalska'),
      marek: row('Marek Nowak'),
      julia: row('Julia Sikora'),
      card: body.card,
    };
    await smooth(page, stacked, () => search(page, 'marek'));
    await smooth(page, stacked, () => search(page, ''));
    await smooth(page, { card: body.card }, () => search(page, 'zzz'));
    await smooth(page, { card: body.card }, () => search(page, ''));
  });
});

test.describe('what changes under a table', () => {
  test.beforeEach(({ page }) => openStory(page, 'data-table--changes'));

  const parts = {
    header: '[role=columnheader]:not([data-table-check])',
    cell: '[role=cell]:not([data-table-check])',
    check: '[data-table-check] > div',
    footer: 'nav',
    card: '.shadow-soft-4',
  };
  const place = (locator: Locator) => locator.evaluate((element) => element.getBoundingClientRect().x);
  const name = (page: Page) => page.getByRole('cell', { name: /Anna Kowalska/ }).last();
  // Only what is on the page from the start to the end.
  const column = { header: parts.header, cell: parts.cell };

  test('opens and closes the check column', async ({ page }) => {
    const before = await place(name(page));
    await smooth(page, column, () => click(page, 'Select'));
    await expect(checkbox(page, 'Select Anna Kowalska')).toBeVisible();
    expect(await place(name(page))).toBe(before + 56);
    await smooth(page, column, () => click(page, 'Done'));
    await expect(page.locator('[data-table-check]')).toHaveCount(0);
    expect(await place(name(page))).toBe(before);
    // And halfway back again.
    await turns(page, column, async () => {
      await click(page, 'Select');
      await page.waitForTimeout(250);
      await click(page, 'Done');
      await page.waitForTimeout(150);
      await click(page, 'Select');
    });
  });

  test('fades its checkboxes, which take no focus on the way out', async ({ page }) => {
    await smooth(page, { check: parts.check }, () => click(page, 'Select'));
    await checkbox(page, 'Select Anna Kowalska').focus();
    await button(page, 'Done').evaluate((element: HTMLElement) => element.click());
    // The focus has moved on to what follows, never to the page.
    await expect(button(page, 'Page 1')).toBeFocused();
    await expect(page.locator('[data-table-check]')).toHaveCount(0);
  });

  test('makes room for a summary that was not there', async ({ page }) => {
    await smooth(page, { footer: parts.footer, card: parts.card }, () => click(page, 'Load'));
    await expect(page.getByRole('status').filter({ hasText: 'of 24 members' })).toHaveCount(1);
  });

  test('cross-fades a summary made of elements', async ({ page }) => {
    await click(page, 'Load');
    await settle(page);
    const summary = await next(page, '[role=status]:has(> div)');
    await smooth(page, { summary }, () => click(page, 'Load'));
    await expect(page.locator(summary)).toHaveText('Showing 3 of 25 members');
  });

  test('fades a new description of the empty state, and eases the tile', async ({ page }) => {
    await click(page, 'Search');
    await settle(page);
    await smooth(page, { card: parts.card }, () => click(page, 'Search'));
    await expect(
      page.getByRole('status').filter({ hasText: 'No members found. Nobody is called "zz".' }),
    ).toHaveCount(1);
    await expect(button(page, 'Clear search')).toBeVisible();
  });

  test('has an accessible check column, summary and empty state', async ({ page }) => {
    for (const step of ['Select', 'Load', 'Search', 'Search']) {
      await button(page, step).click();
      await settle(page);
      await expectNoAxeViolations(page);
    }
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('only fades', async ({ page }) => {
      const still: AnalyzeOptions = { reducedMotion: true };
      await smooth(page, { check: parts.check }, () => click(page, 'Select'), still);
      await smooth(page, { check: parts.check }, () => click(page, 'Done'), still);
      await smooth(page, { footer: parts.footer }, () => click(page, 'Load'), still);
    });
  });
});

test.describe('the check column of stacked rows', () => {
  test('is at rest where it was: the checkbox, its gap, the person', async ({ page }) => {
    await openStory(page, 'data-table--narrow');
    const box = (await checkbox(page, 'Select Anna Kowalska').boundingBox())!;
    const person = (await page.getByText('Anna Kowalska', { exact: true }).boundingBox())!;
    // The checkbox, 12px, the 40px avatar and 12px.
    expect(person.x - box.x).toBe(20 + 12 + 40 + 12);
    await checkbox(page, 'Select Anna Kowalska').focus();
    await expectFocusVisible(checkbox(page, 'Select Anna Kowalska'));
  });
});

test.describe('motion in the simple table', () => {
  test.beforeEach(({ page }) => members(page, { args: { variant: 'simple' } }));

  test('removes and adds rows', async ({ page }) => {
    await smooth(page, rows, () => search(page, 'a k'));
    await smooth(page, rows, () => search(page, ''));
  });

  test('keeps the line of a row while it collapses, and fades that of a new first row', async ({
    page,
  }) => {
    const line = (id: string) =>
      member(page, id).evaluate((row) => Number(getComputedStyle(row, '::before').opacity));
    expect(await line('julia')).toBe(1);
    // Slowed down, to look halfway.
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--lurt-duration-base', '2000ms');
    });
    // Anna, the first row, leaves; Julia takes the top.
    await search(page, 'julia');
    await expect(member(page, 'anna')).toHaveAttribute('data-exiting');
    await expect.poll(() => line('julia')).toBe(0);
    // What collapses is cut off by a path that leaves room for the line above.
    const clip = await member(page, 'anna').evaluate((row) => getComputedStyle(row).clipPath);
    expect(clip).toContain('-3px');
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  const still: AnalyzeOptions = { reducedMotion: true };

  test('moves and resizes nothing', async ({ page }) => {
    await members(page);
    const tiles = { anna: rows.anna, julia: rows.julia, piotr: rows.piotr };
    await smooth(page, tiles, () => click(page, 'Last active'), still);
    await smooth(page, tiles, () => search(page, 'a k'), still);
    await smooth(page, tiles, () => search(page, ''), still);
    await smooth(page, body, () => click(page, 'Show loading'), still);
    // Two steps here: the rows give way at once, the header once it has faded.
    const parts = { header: body.header, body: body.body };
    await smooth(page, parts, () => click(page, 'Show error'), still);
    await smooth(page, body, () => click(page, 'Show rows'), still);
    await smooth(page, bar, () => click(page, 'Clear'), still);
    await smooth(page, bar, () => checkbox(page, 'Select all rows').click(), still);
  });
});

test.describe('names and roles', () => {
  test('names every column header, also while loading', async ({ page }) => {
    await members(page);
    for (const state of ['rows', 'loading']) {
      await button(page, `Show ${state}`).click();
      await settle(page);
      const headers = await page.getByRole('columnheader').all();
      expect(headers).toHaveLength(6);
      for (const header of headers) await expect(header).toHaveAccessibleName(/\S/);
    }
  });

  test('tells which column is sorted', async ({ page }) => {
    await members(page);
    const header = (name: string) => page.getByRole('columnheader', { name });
    await expect(header('Member')).toHaveAttribute('aria-sort', 'ascending');
    await button(page, 'Role').click();
    await expect(header('Role')).toHaveAttribute('aria-sort', 'ascending');
    await expect(header('Member')).not.toHaveAttribute('aria-sort');
  });

  test('says what took the place of the rows', async ({ page }) => {
    await members(page);
    const said = (text: string) => expect(page.getByRole('status').filter({ hasText: text }));
    await button(page, 'Show loading').click();
    await said('Loading').toHaveCount(1);
    await button(page, 'Show error').click();
    await said("Couldn't load members. Check your connection and try again.").toHaveCount(1);
    await button(page, 'Show rows').click();
    await said('Loading').toHaveCount(0);
    await search(page, 'zzz');
    await said('No members found. Try a different name or clear the search.').toHaveCount(1);
  });
});

test.describe('keyboard', () => {
  test('reaches the header, then the rows, in reading order', async ({ page }) => {
    await members(page);
    await checkbox(page, 'Select all rows').focus();
    const order = [
      button(page, 'Member'),
      button(page, 'Role'),
      button(page, 'Last active'),
      checkbox(page, 'Select Anna Kowalska'),
      button(page, 'Actions for Anna Kowalska'),
      checkbox(page, 'Select Julia Sikora'),
    ];
    for (const stop of order) {
      await pressTab(page);
      await expect(stop).toBeFocused();
    }
  });

  test('sorts with Enter and Space', async ({ page }) => {
    await members(page);
    await tabTo(page, button(page, 'Role'));
    await page.keyboard.press('Enter');
    await expect(page.getByRole('columnheader', { name: 'Role' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    await page.keyboard.press('Space');
    await expect(page.getByRole('columnheader', { name: 'Role' })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
  });

  test('presses a clickable row with Enter and Space, but not a disabled one', async ({ page }) => {
    await openStory(page, 'data-table--clickable-rows');
    const row = page.getByRole('row', { name: /Admin handbook/ });
    await tabTo(page, row);
    await expectFocusVisible(row);
    await page.keyboard.press('Enter');
    await expect(page.getByText('Opened: Anna Kowalska')).toBeVisible();
    await tabTo(page, page.getByRole('row', { name: /Developer handbook/ }));
    await page.keyboard.press('Space');
    await expect(page.getByText('Opened: Marek Nowak')).toBeVisible();
    await expect(page.getByRole('row', { name: /Designer handbook/ })).not.toHaveAttribute(
      'tabindex',
    );
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`shows focus on every part in ${theme}`, async ({ page }) => {
      await members(page, { theme });
      for (const part of [
        checkbox(page, 'Select all rows'),
        button(page, 'Role'),
        checkbox(page, 'Select Anna Kowalska'),
        button(page, 'Actions for Anna Kowalska'),
        button(page, 'Clear'),
      ]) {
        await members(page, { theme });
        await tabTo(page, part);
        await expectFocusVisible(part);
      }
    });
  }
});

test.describe('focus after what held it has gone', () => {
  test.beforeEach(({ page }) => members(page));

  const focused = (page: Page) => expect(page.locator(':focus'));

  async function press(page: Page, locator: Locator, key = 'Enter') {
    await locator.focus();
    await page.keyboard.press(key);
  }

  test('"Clear" moves it to "select all"', async ({ page }) => {
    await press(page, button(page, 'Clear'));
    await expect(checkbox(page, 'Select all rows')).toBeFocused();
  });

  test('"Remove" moves it on, never to the page', async ({ page }) => {
    await press(page, button(page, 'Remove'));
    await expect(member(page, 'marek')).toHaveCount(0);
    await expect(checkbox(page, 'Select all rows')).toBeFocused();
  });

  test('a removed row hands it to the same control of the next one', async ({ page }) => {
    // The search field filters while the focus stays on a row: typing from a
    // script stands in for rows that change on their own.
    await button(page, 'Actions for Anna Kowalska').focus();
    await page.getByRole('textbox').evaluate((input: HTMLInputElement) => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      set.call(input, 'j');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(button(page, 'Actions for Julia Sikora')).toBeFocused();
  });

  test('"Clear search" moves it to the rows', async ({ page }) => {
    await search(page, 'zzz');
    await press(page, button(page, 'Clear search'));
    await expect(checkbox(page, 'Select Anna Kowalska')).toBeFocused();
  });

  test('"Try again" keeps it in the table', async ({ page }) => {
    await button(page, 'Show error').click();
    await press(page, button(page, 'Try again'));
    await focused(page).not.toHaveCount(0);
    await expect(checkbox(page, 'Select Anna Kowalska')).toBeFocused();
  });

  test('loading keeps it on the table', async ({ page }) => {
    await button(page, 'Actions for Anna Kowalska').focus();
    // A click from a script leaves the focus where it is.
    await button(page, 'Show loading').evaluate((element: HTMLElement) => element.click());
    await expect(table(page)).toBeFocused();
  });
});

test.describe('contrast', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`a selected row under the pointer is readable in ${theme}`, async ({ page }) => {
      await members(page, { theme });
      await member(page, 'marek').hover();
      await expectNoAxeViolations(page);
    });
  }
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  const outline = (locator: Locator, pseudo?: string) =>
    locator.evaluate((element, pseudo) => {
      const style = getComputedStyle(element, pseudo);
      return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`;
    }, pseudo);

  test('keeps tiles, selection and focus visible', async ({ page }) => {
    await openStory(page, 'data-table--clickable-rows');
    const [first, second] = [
      page.getByRole('row', { name: /Admin handbook/ }),
      page.getByRole('row', { name: /Developer handbook/ }),
    ];
    expect(await outline(first!)).toContain('solid 1px');
    await tabTo(page, first!);
    expect(await outline(first!)).toContain('solid 2px');
    expect(await outline(first!)).not.toBe(await outline(second!));

    await members(page);
    const ring = (id: string) =>
      member(page, id).evaluate((element) => {
        const { borderTopWidth, opacity } = getComputedStyle(element, '::after');
        return `${borderTopWidth} ${opacity}`;
      });
    expect(await ring('marek')).toBe('2px 1');
    expect(await ring('anna')).toBe('2px 0');
  });

  test('outlines a sort header only while it has focus', async ({ page }) => {
    await members(page);
    await expect(button(page, 'Role')).toHaveCSS('outline-style', 'none');
    await tabTo(page, button(page, 'Role'));
    await expect(button(page, 'Role')).toHaveCSS('outline-style', 'solid');
  });

  test('draws the lines of the simple table', async ({ page }) => {
    await openStory(page, 'data-table--simple');
    const line = await page
      .getByRole('row', { name: /John Smith/ })
      .evaluate((row) => getComputedStyle(row, '::before').backgroundColor);
    expect(line).not.toBe(
      await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
    );
  });
});

test.describe('right to left', () => {
  test('mirrors the columns and the padding', async ({ page }) => {
    await members(page, { dir: 'rtl' });
    const check = await checkbox(page, 'Select Anna Kowalska').boundingBox();
    const actions = await button(page, 'Actions for Anna Kowalska').boundingBox();
    expect(check!.x).toBeGreaterThan(actions!.x);
    await expect(button(page, 'Role')).toHaveCSS('text-align', 'start');
    const summary = page.getByRole('status').filter({ hasText: 'Showing 4 of 24 members' });
    await expect(summary).toHaveCSS('padding-right', '16px');
    await expect(summary).toHaveCSS('padding-left', '0px');
  });
});

test.describe('a sorted number column', () => {
  test('keeps its header at the end, over the numbers', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openStory(page, 'data-table--end-aligned', { dir });
      const header = (await button(page, 'Seats').boundingBox())!;
      const label = (await button(page, 'Seats').getByText('Seats').boundingBox())!;
      const space =
        dir === 'ltr'
          ? header.x + header.width - (label.x + label.width)
          : label.x - header.x;
      // The padding, the icon and the gap before it.
      expect(space).toBeLessThan(40);
    }
  });
});

test('scrolls in a parent that does not stretch it, and settles', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // It did not: the story failed to render, or the table kept changing its width.
  await openStory(page, 'data-table--unstretched');
  await settle(page);
  for (const table of await page.getByRole('table').all()) {
    await expect(table).toHaveAttribute('tabindex', '0');
    const [width, room] = await table.evaluate((element) => [
      element.getBoundingClientRect().width,
      element.parentElement!.getBoundingClientRect().width,
    ]);
    // Its own width, or else the parent's and the padding for the focus ring.
    const label = await table.getAttribute('aria-label');
    expect(width).toBe(label === 'With a width of its own' ? 240 : room! + 8);
  }
  await expectNoHorizontalScroll(page);
  expect(errors).toEqual([]);
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('fits, the table scrolling in its own box', async ({ page }) => {
    await members(page);
    await expectNoHorizontalScroll(page);
    await expect(table(page)).toHaveAttribute('tabindex', '0');
  });
});

test.describe('320px', () => {
  test.use(emulate.reflow);

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`scrolls the table by keyboard, ${dir}`, async ({ page, browserName }) => {
      await openStory(page, 'data-table--long-content', { dir });
      await expectNoHorizontalScroll(page);
      await tabTo(page, table(page));
      await expectFocusVisible(table(page));
      // Headless WebKit scrolls no box with the arrow keys, not even a plain one.
      if (browserName !== 'webkit') {
        await page.keyboard.press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft');
        await expect
          .poll(() => table(page).evaluate((element) => Math.abs(element.scrollLeft)))
          .toBeGreaterThan(0);
      }
      await expectNoAxeViolations(page);
    });
  }

  test('keeps the columns readable', async ({ page }) => {
    await openStory(page, 'data-table--simple');
    const cell = await page.getByRole('cell', { name: 'Kate Moore' }).boundingBox();
    expect(cell!.width).toBeGreaterThanOrEqual(96);
  });

  test('fits the stacked rows', async ({ page }) => {
    await openStory(page, 'data-table--narrow');
    await expect(table(page)).not.toHaveAttribute('tabindex');
    await expectNoHorizontalScroll(page);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('sorts, selects and opens with a tap', async ({ page }) => {
    await members(page);
    await button(page, 'Role').tap();
    await expect(page.getByRole('columnheader', { name: 'Role' })).toHaveAttribute('aria-sort');
    await checkbox(page, 'Select Anna Kowalska').tap();
    await expect(checkbox(page, 'Select Anna Kowalska')).toBeChecked();
    await openStory(page, 'data-table--clickable-rows');
    await page.getByRole('cell', { name: 'Admin handbook' }).tap();
    await expect(page.getByText('Opened: Anna Kowalska')).toBeVisible();
  });
});

test('targets are large enough', async ({ page }) => {
  await members(page);
  await expectTargetSize(page.getByRole('table').getByRole('button'));
  // The 20px checkbox has no other target within a 24px circle: its cell is 56px.
  const cell = await page.getByRole('cell', { name: 'Select Anna Kowalska' }).boundingBox();
  expect(cell!.width).toBeGreaterThanOrEqual(56);
});

test('a table that opens on an error does not fold its header on screen', async ({ page }) => {
  // From the first frame, before the story is up.
  await page.addInitScript(() => {
    const seen = new Set<number>();
    Object.assign(window, { heights: seen });
    const tick = () => {
      const table = document.querySelector('[role=table]');
      if (table) seen.add(table.getBoundingClientRect().height);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await openStory(page, 'data-table--load-error');
  await settle(page);
  await expect(page.getByRole('columnheader')).toHaveCount(0);
  const heights = await page.evaluate(() => [
    ...(window as unknown as { heights: Set<number> }).heights,
  ]);
  expect(heights).toHaveLength(1);
});

test('gives the columns of a row to its cells, the last fraction whole', async ({ page }) => {
  await openStory(page, 'data-table--clickable-rows');
  const rows = await page.getByRole('row').all();
  expect(rows.length).toBeGreaterThan(1);
  for (const row of rows) {
    const laid = await row.evaluate((element) => {
      const [first, , last] = [...element.children].map((cell) => cell.getBoundingClientRect());
      const own = element.getBoundingClientRect();
      return {
        tracks: getComputedStyle(element).gridTemplateColumns.split(' ').length,
        cells: element.children.length,
        short: own.right - last!.right,
        fraction: own.width - first!.width,
      };
    });
    expect(laid.tracks).toBe(laid.cells);
    expect(laid.short).toBeCloseTo(0, 1);
    expect(laid.fraction).toBeCloseTo(160 + 72, 1);
  }
});

const firstBodyRow = '[role=table] > div:last-child [role=row]';

test('goes to compact rows and back without a jump', async ({ page }) => {
  await openStory(page, 'data-table--compact');
  const row = page.locator(firstBodyRow).first();
  await expect(row).toHaveCSS('height', '48px');
  const recording = await recordMotion(page, {
    targets: { row: firstBodyRow },
    action: () => click(page, 'Compact rows'),
  });
  await expectSmooth(recording);
  await expect(row).toHaveCSS('height', '68px');
});

test.describe('compact rows with reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('take their height at once', async ({ page }) => {
    await openStory(page, 'data-table--compact');
    const row = page.locator(firstBodyRow).first();
    await expect(row).toHaveCSS('height', '48px');
    await expect(row).not.toHaveCSS('transition-property', /min-height/);
    await button(page, 'Compact rows').click();
    await expect(row).toHaveCSS('height', '68px');
  });
});

test.describe('on surface-inset', () => {
  /** The fill and the edge of everything that shares the colour of the surface in the dark. */
  const looks = (page: Page) =>
    page.getByTestId('inset').evaluate((inset) => {
      const look = (selector: string) => {
        const style = getComputedStyle(inset.querySelector(selector)!);
        return { fill: style.backgroundColor, edge: style.boxShadow };
      };
      return {
        surface: getComputedStyle(inset).backgroundColor,
        parts: {
          track: look('[role=radiogroup]'),
          accordion: look('[data-list-key]'),
          row: look('[data-variant=tiled] [data-slot=table-row][data-list-key]'),
          header: look('[data-variant=simple] [role=row]'),
          cell: look('table tbody td'),
        },
      };
    });

  test('tracks and rows keep an edge in the dark, and have none in the light', async ({ page }) => {
    await openStory(page, 'data-table--on-surface-inset', { theme: 'dark' });
    await settle(page);
    const dark = await looks(page);
    for (const [part, { fill, edge }] of Object.entries(dark.parts)) {
      // The fill is the surface's own colour: the edge is what shows the part.
      expect(fill, part).toBe(dark.surface);
      expect(edge, part).toContain('rgb(26, 29, 36)');
    }
    await expectNoAxeViolations(page);

    await openStory(page, 'data-table--on-surface-inset', { theme: 'light' });
    await settle(page);
    const light = await looks(page);
    for (const [part, { fill, edge }] of Object.entries(light.parts)) {
      expect(fill, part).not.toBe(light.surface);
      expect(edge, part).not.toMatch(/rgb\(/);
    }
    await expectNoAxeViolations(page);
  });

  test('a selected row needs no edge, and the focus ring takes its place', async ({ page }) => {
    await openStory(page, 'data-table--on-surface-inset', { theme: 'dark' });
    const selected = page.getByTestId('inset').locator('[data-variant=tiled] [data-selected]');
    await expect(selected).not.toHaveCSS('box-shadow', /26, 29, 36/);
    const tile = page.locator('[data-list-key]').filter({ hasText: 'Can I change my plan?' });
    await tabTo(page, tile.getByRole('button'));
    await settle(page);
    await expect(tile).toHaveCSS('box-shadow', /2px inset/);
    await expect(tile).not.toHaveCSS('box-shadow', /26, 29, 36/);
  });
});

test('the selection bar keeps its text readable on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await members(page);
  await page.getByRole('checkbox').nth(1).click({ force: true });
  const bar = page.locator('.table-bar-contrast > [aria-hidden]');
  await expect(bar).toContainText('1 selected on this page');
  await settle(page);
  // Squeezed, it broke inside its words; now the actions wrap under it.
  expect((await bar.boundingBox())!.width).toBeGreaterThan(130);
  await expectNoHorizontalScroll(page);
});

test('leaves the tables of the app alone', async ({ page }) => {
  await openStory(page, 'data-table--playground');
  // The app's own element, with the attribute shadcn marks its tables with, and
  // a class of its own transition in the layer Tailwind puts utilities in.
  await page.addStyleTag({ content: '@layer utilities { .app { transition: color 1s; } }' });
  await page.evaluate(() => {
    const own = document.createElement('div');
    own.dataset.slot = 'table';
    own.className = 'app';
    own.id = 'own';
    document.body.append(own);
  });
  await expect(page.locator('#own')).toHaveCSS('transition-property', 'color');
  // Lurt's own still eases its check column.
  await expect(page.getByRole('table')).toHaveCSS(
    'transition-property',
    '--table-check-width, --table-check-opacity',
  );
});
