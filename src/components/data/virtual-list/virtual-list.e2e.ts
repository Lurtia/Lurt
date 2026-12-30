import type { Locator, Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  openStory,
  recordMotion,
  settle,
  tabTo,
  test,
} from '../../../test/browser';

const viewport = '[data-slot=scroll-area-viewport]';
const row = (key: string) => `[data-virtual-row="${key}"]`;
const rows = '[data-virtual-row]';

const box = async (page: Page, selector: string) =>
  (await page.locator(selector).first().boundingBox())!;

async function open(page: Page, story: string, options?: Parameters<typeof openStory>[2]) {
  await openStory(page, `data-virtuallist--${story}`, options);
  await page.locator(rows).first().waitFor();
  await settle(page);
}

const press = (page: Page, name: string) => () =>
  page.getByRole('button', { name, exact: true }).click();

/** The drawn rows, top to bottom: none lies over the next. */
async function expectNoOverlap(page: Page) {
  const boxes = await page.locator(rows).evaluateAll((all) =>
    all
      .map((each) => each.getBoundingClientRect())
      .map(({ top, bottom }) => [top, bottom] as const)
      .sort((a, b) => a[0] - b[0]),
  );
  for (let at = 1; at < boxes.length; at++) {
    expect(boxes[at]![0]).toBeGreaterThanOrEqual(boxes[at - 1]![1] - 0.5);
  }
}

/** The row is wholly inside the box that scrolls. */
async function expectInView(page: Page, locator: Locator) {
  const around = await box(page, viewport);
  const inner = (await locator.boundingBox())!;
  expect(inner.y).toBeGreaterThanOrEqual(around.y - 1);
  expect(inner.y + inner.height).toBeLessThanOrEqual(around.y + around.height + 1);
}

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test('draws the rows in view, and others as it scrolls', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'playground');
  expect(await page.locator(rows).count()).toBeLessThan(30);
  await expectNoOverlap(page);
  await page.locator(viewport).evaluate((element) => (element.scrollTop = 250_000));
  await expect(page.locator(row('WEB-1'))).toHaveCount(1);
  await expect(page.getByRole('listitem').nth(10)).toBeInViewport();
  await settle(page);
  await expectNoOverlap(page);
  // Nothing of the view is left blank.
  const around = await box(page, viewport);
  const covered = await page.evaluate(
    ([x, y]) => !!document.elementFromPoint(x!, y!)?.closest('[data-virtual-row]'),
    [around.x + 40, around.y + around.height / 2],
  );
  expect(covered).toBe(true);
  expect(errors).toEqual([]);
});

// The list is far longer than the page: nothing in it may count towards the
// page's height, such as the table's `sr-only` status after the rows.
test('a long table scrolls in its box, and not the page', async ({ page }) => {
  await open(page, 'table-rows');
  const heights = await page.evaluate(() => {
    const root = document.documentElement;
    return { page: root.scrollHeight, view: root.clientHeight };
  });
  expect(await page.locator(viewport).evaluate((each) => each.scrollHeight)).toBeGreaterThan(
    100_000,
  );
  expect(heights.page).toBeLessThanOrEqual(heights.view);
});

test('the keys move the focus and keep it in view', async ({ page }) => {
  await open(page, 'playground');
  const first = page.locator(row('WEB-1'));
  await tabTo(page, first);
  await expectFocusVisible(first);
  for (let at = 0; at < 12; at++) await page.keyboard.press('ArrowDown');
  await expect(page.locator(row('WEB-13'))).toBeFocused();
  await expectInView(page, page.locator(row('WEB-13')));
  await page.keyboard.press('PageDown');
  await expectInView(page, page.locator(':focus'));
  await page.keyboard.press('End');
  await expect(page.locator(row('WEB-10000'))).toBeFocused();
  await expectInView(page, page.locator(':focus'));
  await page.keyboard.press('PageUp');
  await expectInView(page, page.locator(':focus'));
  await page.keyboard.press('Home');
  await expect(first).toBeFocused();
  await expectInView(page, first);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Opened WEB-1');
  // One Tab stop: the next leaves the list.
  await page.keyboard.press('Tab');
  await expect(page.locator(`${rows}:focus`)).toHaveCount(0);
});

test('the focus stays on its row while the list is scrolled away', async ({ page }) => {
  await open(page, 'playground');
  await tabTo(page, page.locator(row('WEB-1')));
  await page.locator(viewport).evaluate((element) => (element.scrollTop = 100_000));
  await expect(page.locator(row('WEB-1'))).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator(row('WEB-2'))).toBeFocused();
  await expectInView(page, page.locator(':focus'));
});

test('rows of different heights never overlap, and stay put scrolling up', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'board-column');
  await expectNoOverlap(page);
  // Far down, past rows that were never measured.
  await page.locator(viewport).evaluate((element) => (element.scrollTop = 20_000));
  await settle(page);
  await expectNoOverlap(page);
  for (let step = 0; step < 12; step++) {
    // Up through rows measured for the first time: what is on screen moves by the step.
    const moved = await page.locator(viewport).evaluate(async (element) => {
      const frame = () => new Promise((done) => requestAnimationFrame(done));
      const middle = element.getBoundingClientRect().top + 220;
      const held = [...element.querySelectorAll<HTMLElement>('[data-virtual-row]')].find(
        (each) => each.getBoundingClientRect().bottom > middle,
      )!;
      const before = held.getBoundingClientRect().top;
      element.scrollTop -= 150;
      await frame();
      await frame();
      await frame();
      return held.getBoundingClientRect().top - before;
    });
    expect(moved).toBeCloseTo(150, -0.5);
    await expectNoOverlap(page);
  }
  expect(errors).toEqual([]);
});

test('the header of a table stays while its rows scroll', async ({ page }) => {
  await open(page, 'table-rows');
  const header = page.getByRole('columnheader', { name: 'Title' });
  const before = (await header.boundingBox())!;
  const cell = async () => (await page.getByRole('cell').nth(2).boundingBox())!.x;
  expect(await cell()).toBeCloseTo(before.x, 0);
  await page.locator(viewport).evaluate((element) => (element.scrollTop = 5000));
  await expect.poll(async () => (await header.boundingBox())!.y).toBeCloseTo(before.y, 0);
  // The row the keys go to is below the header, not under it.
  await page.getByRole('row').nth(3).focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('End');
  await page.keyboard.press('PageUp');
  const focused = (await page.locator(':focus').boundingBox())!;
  expect(focused.y).toBeGreaterThanOrEqual(before.y + before.height - 1);
  const all = page.getByRole('checkbox', { name: 'Select all issues' });
  await all.click();
  await expect(page.locator(':focus')).toHaveCount(1);
  await expect(page.getByRole('checkbox', { name: 'Select WEB-1999' })).toBeChecked();
  // Rows that were not drawn when it was pressed are selected too.
  await page.locator(viewport).evaluate((element) => (element.scrollTop = 60_000));
  await page.getByRole('checkbox', { name: 'Select WEB-860' }).click();
  await expect(all).toHaveAttribute('aria-checked', 'mixed');
});

test('a group can be scrolled to, and its heading takes no focus', async ({ page }) => {
  await open(page, 'groups');
  await page.getByRole('button', { name: 'Done' }).click();
  const heading = page.locator(row('Done'));
  await expect(heading).toBeVisible();
  const around = await box(page, viewport);
  expect(Math.abs((await heading.boundingBox())!.y - around.y)).toBeLessThan(2);
  await expect(heading).not.toHaveAttribute('tabindex');
});

test.describe('data that changes', () => {
  const targets = {
    first: row('WEB-1'),
    second: row('WEB-2'),
    third: row('WEB-3'),
    fourth: row('WEB-4'),
    fifth: row('WEB-5'),
  };

  test('rows make room and close up', async ({ page }) => {
    await open(page, 'changing-data');
    for (const name of ['Add', 'Add on top']) {
      await expectSmooth(await recordMotion(page, { targets, action: press(page, name) }));
      await settle(page);
      await expectNoOverlap(page);
    }
  });

  for (const name of ['Swap', 'Sort']) {
    test(`${name.toLowerCase()} slides rows to their new places`, async ({ page }) => {
      await open(page, 'changing-data');
      // The row Swap moves three places down; far enough for Sort to take it out of view.
      const recording = await recordMotion(page, {
        targets: { moving: row('WEB-4'), other: row('WEB-2') },
        action: press(page, name),
      });
      // Rows that pass each other are meant to cross, and one may leave the view.
      await expectSmooth(recording, { ignore: ['jitter', 'abrupt-enter', 'abrupt-exit'] });
      await settle(page);
      await expectNoOverlap(page);
    });
  }

  test('a row eases to its height, and those below follow', async ({ page }) => {
    await open(page, 'changing-data');
    const recording = await recordMotion(page, { targets, action: press(page, 'Grow') });
    await expectSmooth(recording);
    const heights = new Set(
      recording.frames.map((frame) => Math.round(frame.targets.second!.height)),
    );
    expect(heights.size).toBeGreaterThan(4);
    await expectSmooth(await recordMotion(page, { targets, action: press(page, 'Grow') }));
    await expectNoOverlap(page);
  });

  test('a row that leaves fades out, and one that joins fades in', async ({ page }) => {
    await open(page, 'changing-data');
    // The row, and then the copy that takes its place to fade out.
    const leaving = `${row('WEB-2')}, [data-exiting]`;
    const recording = await recordMotion(page, {
      targets: { leaving, next: row('WEB-3') },
      action: press(page, 'Remove'),
    });
    await expectSmooth(recording);
    const fading = recording.frames.filter((frame) => {
      const opacity = frame.targets.leaving?.opacity ?? 1;
      return opacity > 0.05 && opacity < 0.95;
    });
    expect(fading.length).toBeGreaterThan(3);
    await expect(page.locator('[data-exiting]')).toHaveCount(0);
    await expectSmooth(
      await recordMotion(page, { targets: { joined: row('WEB-31') }, action: press(page, 'Add') }),
    );
  });

  test('clearing and filling cross-fade', async ({ page }) => {
    await open(page, 'changing-data');
    const targets = { first: row('WEB-1'), list: '[data-slot=scroll-area]' };
    await expectSmooth(await recordMotion(page, { targets, action: press(page, 'Clear') }));
    await expect(page.locator(rows)).toHaveCount(0);
    await expect(page.getByText('No issues')).toBeVisible();
    await expectSmooth(await recordMotion(page, { targets, action: press(page, 'Clear') }));
    await expect(page.locator(row('WEB-1'))).toHaveCount(1);
  });

  test('the focus of a removed row moves to the next one', async ({ page }) => {
    await open(page, 'changing-data');
    await page.locator(row('WEB-2')).focus();
    // Pressed by a script, or the button would take the focus itself.
    await page.getByRole('button', { name: 'Remove' }).dispatchEvent('click');
    await expect(page.locator(row('WEB-3'))).toBeFocused();
  });

  test('rows added above the view leave it where it is', async ({ page }) => {
    await open(page, 'changing-data');
    await page.locator(viewport).evaluate((element) => (element.scrollTop = 400));
    await settle(page);
    const held = async () => (await page.locator(row('WEB-12')).boundingBox())!.y;
    const before = await held();
    await page.getByRole('button', { name: 'Add on top' }).dispatchEvent('click');
    await settle(page);
    expect(await held()).toBeCloseTo(before, 0);
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('rows take their places at once and only fade', async ({ page }) => {
    await open(page, 'changing-data');
    const before = (await box(page, row('WEB-3'))).y;
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    const moved = (await box(page, row('WEB-3'))).y;
    expect(moved).toBeGreaterThan(before);
    await settle(page);
    expect((await box(page, row('WEB-3'))).y).toBe(moved);
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('rows keep an edge and focus stays visible', async ({ page }) => {
    await open(page, 'playground');
    const first = page.locator(row('WEB-1'));
    await expect(first).toHaveCSS('outline-style', 'solid');
    await tabTo(page, first);
    await expectFocusVisible(first);
  });
});

test.describe('right to left', () => {
  test('the scrollbar is on the left and the rows fill the list', async ({ page }) => {
    await open(page, 'playground', { dir: 'rtl' });
    const bar = await box(page, '[data-slot=scroll-area-scrollbar]');
    const first = await box(page, row('WEB-1'));
    expect(bar.x + bar.width).toBeLessThanOrEqual(first.x + 1);
  });
});

for (const [name, device] of Object.entries({
  '200% zoom': emulate.zoom200,
  '320px': emulate.reflow,
})) {
  test.describe(name, () => {
    test.use(device);
    test('fits', async ({ page }) => {
      for (const story of ['playground', 'table-rows', 'board-column']) {
        await open(page, story);
        await expectNoHorizontalScroll(page);
      }
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap opens a row', async ({ page }) => {
    await open(page, 'playground');
    await page.locator(row('WEB-3')).tap();
    await expect(page.getByRole('status')).toHaveText('Opened WEB-3');
  });
});

test('dark, scrolled, is accessible', async ({ page }) => {
  await open(page, 'table-rows', { theme: 'dark' });
  await page.locator(viewport).evaluate((element) => (element.scrollTop = 5000));
  await settle(page);
  await expectNoAxeViolations(page);
});
