// Points of docs/quality.md that a pager has no use for: popups, Escape and
// focus traps, forms, loading and error states, swiping. It announces nothing:
// focus stays on what was pressed, and the page's own content is the caller's.
import type { Locator, Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectOutlineOnFocusAlone,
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
  type StoryOptions,
} from '../../../test/browser';

const motion = 'navigation-pagination--motion';
const playground = 'navigation-pagination--playground';
const pager = '[data-testid=pager]';

// The list items: the pill, Previous, the seven slots, Next.
const slot = (index: number) => `${pager} li:nth-child(${index + 3}) [data-slot]`;
const targets = {
  pill: `${pager} li:first-child > span`,
  next: `${pager} li:last-child button`,
  nav: pager,
  // Numbers that pass through the third slot on the way to other pages.
  label3: `${slot(2)} > [data-label="3"]`,
  label5: `${slot(2)} > [data-label="5"]`,
  label6: `${slot(2)} > [data-label="6"]`,
  label8: `${slot(2)} > [data-label="8"]`,
  stays: slot(1),
  joins: `${pager} li:nth-child(9) [data-slot]`,
};

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** The pill lies exactly under the current page. */
async function expectPillOnCurrent(page: Page) {
  await settle(page);
  const pill = (await page.locator('nav ul > li:first-child > span').first().boundingBox())!;
  const current = (await page.locator('nav [aria-current]').first().boundingBox())!;
  for (const side of ['x', 'y', 'width', 'height'] as const) {
    expect(Math.abs(pill[side] - current[side]), `pill ${side}`).toBeLessThanOrEqual(0.5);
  }
}

/** Clicks and records; targets that are not there during a transition are fine. */
async function expectSmoothAfter(page: Page, name: string, options?: AnalyzeOptions) {
  const recording = await recordMotion(page, {
    targets,
    action: () => button(page, name).click(),
  });
  await expectSmooth(recording, { ...options, ignore: ['missing', ...(options?.ignore ?? [])] });
}

/** Opacity of every number label on each frame: the highest one any had when it was removed. */
async function cutOff(page: Page, action: () => Promise<unknown>) {
  await page.evaluate(() => {
    const seen = new Map<Element, number>();
    const state = { worst: 0, stop: false };
    const tick = () => {
      for (const [label, opacity] of seen) {
        if (label.isConnected) continue;
        state.worst = Math.max(state.worst, opacity);
        seen.delete(label);
      }
      for (const label of document.querySelectorAll('[data-slot] > span')) {
        seen.set(label, Number(getComputedStyle(label).opacity));
      }
      if (!state.stop) requestAnimationFrame(tick);
    };
    tick();
    Object.assign(window, { labels: state });
  });
  await action();
  await settle(page);
  return page.evaluate(() => {
    const { labels } = window as unknown as { labels: { worst: number; stop: boolean } };
    labels.stop = true;
    return labels.worst;
  });
}

/** A computed style on every frame while the action runs. */
async function framesOf(
  element: Locator,
  property: string,
  action: () => Promise<unknown>,
  pseudo = '',
) {
  const handle = await element.evaluateHandle(
    (node, [name, part]) => {
      const frames: string[] = [];
      const tick = () => {
        frames.push(getComputedStyle(node, part || null).getPropertyValue(name!));
        if (frames.length < 40) requestAnimationFrame(tick);
      };
      tick();
      return frames;
    },
    [property, pseudo],
  );
  await action();
  await element.page().waitForFunction((frames) => frames.length >= 40, handle);
  return handle.jsonValue();
}

test('every story passes axe in both themes', async ({ page }) => {
  await checkStoriesA11y(page, 'Navigation/Pagination');
});

test.describe('layout', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`36px items with the pill under the current page, ${dir}`, async ({ page }) => {
      await openStory(page, motion, { dir });
      for (const item of await page.locator(`${pager} button`).all()) {
        const box = (await item.boundingBox())!;
        expect([box.width, box.height]).toEqual([36, 36]);
      }
      await expectPillOnCurrent(page);
      for (const name of ['Page 7', 'Next page', 'Jump to last', 'Jump to first', 'Toggle count']) {
        await button(page, name).click();
        await expectPillOnCurrent(page);
      }
    });
  }

  test('runs from the right in RTL, with mirrored arrows', async ({ page }) => {
    await openStory(page, motion, { dir: 'rtl' });
    const x = async (name: string) => (await button(page, name).boundingBox())!.x;
    expect(await x('Previous page')).toBeGreaterThan(await x('Page 1'));
    expect(await x('Page 1')).toBeGreaterThan(await x('Next page'));
    for (const name of ['Previous page', 'Next page']) {
      await expect(button(page, name).locator('svg')).toHaveCSS('rotate', '180deg');
    }
  });

  test('numbers glide towards their new slot in RTL', async ({ page }) => {
    await openStory(page, motion, { dir: 'rtl' });
    const recording = await recordMotion(page, {
      targets,
      action: () => button(page, 'Page 7').click(),
    });
    await expectSmooth(recording, { ignore: ['missing'] });
    // Forward is leftwards: the leaving number moves right, towards the lower slot.
    const xs = recording.frames.flatMap((frame) => frame.targets.label5?.x ?? []);
    expect(xs.at(-1)!).toBeGreaterThan(xs[0]! + 10);
  });

  test('long numbers stay inside their items', async ({ page }) => {
    await openStory(page, 'navigation-pagination--long-content');
    const overflowing = await page
      .locator('[data-slot] > span:not([data-leaving])')
      .evaluateAll((labels) =>
        labels
          .filter((label) => label.scrollWidth > label.clientWidth)
          .map((label) => label.textContent),
      );
    expect(overflowing).toEqual([]);
  });
});

for (const [name, settings] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);
    for (const options of [{}, { dir: 'rtl' }] satisfies StoryOptions[]) {
      test(`fits ${options.dir ?? 'ltr'}`, async ({ page }) => {
        await openStory(page, motion, options);
        await expectNoHorizontalScroll(page);
        await expectTargetSize(page.locator(`${pager} button:not([aria-hidden])`));
        for (const target of ['Page 7', 'Next page', 'Jump to last']) {
          await button(page, target).click();
          await expectPillOnCurrent(page);
        }
        await openStory(page, 'navigation-pagination--long-content', options);
        await expectNoHorizontalScroll(page);
        await openStory(page, 'navigation-pagination--examples', options);
        await expectNoHorizontalScroll(page);
      });
    }
  });
}

test.describe('motion with shrunk items', () => {
  test.use(emulate.reflow);

  test('pages and changes count smoothly', async ({ page }) => {
    await openStory(page, motion);
    for (const name of ['Page 7', 'Jump to last', 'Toggle count', 'Toggle count']) {
      await expectSmoothAfter(page, name);
      await expectPillOnCurrent(page);
    }
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('pages with taps and leaves no hover behind', async ({ page }) => {
    await openStory(page, playground);
    await button(page, 'Page 3').tap();
    await button(page, 'Next page').tap();
    await button(page, 'Next page').tap();
    await expect(button(page, 'Page 5')).toHaveAttribute('aria-current', 'page');
    await expect(button(page, 'Next page')).toHaveCSS('touch-action', 'manipulation');
    await expectPillOnCurrent(page);
  });
});

test.describe('keyboard and focus', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`shows focus on arrows, numbers and the current page, ${theme}`, async ({ page }) => {
      await openStory(page, playground, { theme, args: { defaultPage: 3 } });
      for (const name of ['Previous page', 'Page 1', 'Page 3', 'Page 12', 'Next page']) {
        await tabTo(page, button(page, name));
        await settle(page);
        await expectFocusVisible(button(page, name));
      }
    });
  }

  test('focus follows the current page as the numbers step', async ({ page }) => {
    await openStory(page, motion);
    await tabTo(page, button(page, 'Page 7'));
    await page.keyboard.press('Enter');
    await expect(button(page, 'Page 7')).toBeFocused();
    await settle(page);
    await expectFocusVisible(button(page, 'Page 7'));
  });

  test('a mouse click leaves no focus ring behind', async ({ page }) => {
    await openStory(page, motion);
    for (const name of ['Page 7', 'Page 8', 'Next page']) {
      await button(page, name).click();
      await expect(page.locator(`${pager} button:focus-visible`)).toHaveCount(0);
    }
  });

  test('focus leaves a slot that turns into a gap', async ({ page }) => {
    await openStory(page, motion);
    await button(page, 'Jump to first').click();
    await tabTo(page, button(page, 'Page 2'));
    // A controlled page changed from elsewhere: the focus stays in the pager.
    await button(page, 'Jump to last').dispatchEvent('click');
    await expect(button(page, 'Page 12')).toBeFocused();
  });

  test('an arrow that reaches the end keeps focus', async ({ page }) => {
    await openStory(page, playground, { args: { count: 2 } });
    await tabTo(page, button(page, 'Next page'));
    await page.keyboard.press('Enter');
    await expect(button(page, 'Next page')).toBeFocused();
    await expect(button(page, 'Next page')).toHaveAttribute('aria-disabled', 'true');
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  /** What the pixels of an item look like. */
  const look = (locator: Locator) => locator.screenshot({ animations: 'disabled' });

  test('draws an outline on a page on focus alone', async ({ page }) => {
    await openStory(page, motion);
    const next = button(page, 'Page 7');
    await expectOutlineOnFocusAlone(next, () => tabTo(page, next));
    await expectFocusVisible(next);
  });

  test('keeps the current, disabled and gap states apart', async ({ page }) => {
    await openStory(page, motion);
    const current = button(page, 'Page 6');
    const pill = page.locator(`${pager} li:first-child > span > span`);
    const colour = (locator: Locator, property: string) =>
      locator.evaluate((node, name) => getComputedStyle(node).getPropertyValue(name), property);

    const highlight = await colour(pill, 'background-color');
    expect(highlight).not.toBe(await colour(page.locator('body'), 'background-color'));
    expect(await colour(current, 'color')).not.toBe(await colour(button(page, 'Page 5'), 'color'));

    // The same number, current and not.
    const asCurrent = await look(current);
    await button(page, 'Page 7').click();
    await page.mouse.move(0, 0);
    await settle(page);
    expect((await look(button(page, 'Page 7'))).equals(asCurrent)).toBe(false);

    const enabled = await colour(button(page, 'Page 1'), 'color');
    await button(page, 'Toggle disabled').click();
    await settle(page);
    expect(await colour(button(page, 'Page 1'), 'color')).not.toBe(enabled);
    expect(await colour(pill, 'background-color')).not.toBe(highlight);
  });
});

test.describe('motion', () => {
  test('steps forwards and back', async ({ page }) => {
    await openStory(page, motion);
    for (const name of ['Page 7', 'Page 6', 'Next page', 'Previous page']) {
      await expectSmoothAfter(page, name);
    }
  });

  test('a number that changes slot is drawn once, moving, not twice', async ({ page }) => {
    await openStory(page, motion);
    // 7 goes from the fifth slot to the fourth: one copy arrives, one leaves.
    const recording = await recordMotion(page, {
      targets: {
        arriving: `${slot(3)} > [data-label="7"]`,
        leaving: `${slot(4)} > [data-label="7"][data-leaving]`,
      },
      action: () => button(page, 'Page 7').click(),
    });
    const copies = recording.frames.flatMap(({ targets: { arriving, leaving } }) =>
      arriving && leaving ? [[arriving.x, leaving.x] as const] : [],
    );
    expect(copies.length).toBeGreaterThan(10);
    for (const [arriving, leaving] of copies) {
      expect(Math.abs(arriving - leaving)).toBeLessThanOrEqual(1);
    }
    expect(copies[0]![0] - copies.at(-1)![0]).toBeGreaterThan(30);
  });

  test('jumps to the ends and back', async ({ page }) => {
    await openStory(page, motion);
    for (const name of ['Jump to last', 'Jump to first', 'Page 5', 'Page 4']) {
      await expectSmoothAfter(page, name);
    }
  });

  test('slots join and leave with the count', async ({ page }) => {
    await openStory(page, motion);
    for (const times of [1, 2]) {
      // The seventh slot and the Next arrow move while slots 4 to 7 go and come.
      await expectSmoothAfter(page, 'Toggle count');
      await expect(page.locator(`${pager} [data-slot]`)).toHaveCount(times === 1 ? 3 : 7);
    }
  });

  test('items widen and narrow with the digits of the count', async ({ page }) => {
    await openStory(page, motion);
    for (const width of [44, 36]) {
      await expectSmoothAfter(page, 'Toggle long numbers');
      expect((await button(page, 'Page 1').boundingBox())!.width).toBe(width);
      await expectPillOnCurrent(page);
    }
  });

  test('turns back halfway', async ({ page }) => {
    await openStory(page, motion);
    for (const [forth, back] of [
      ['Jump to last', 'Jump to first'],
      ['Toggle count', 'Toggle count'],
    ] as const) {
      const recording = await recordMotion(page, {
        targets,
        action: async () => {
          await button(page, forth).click();
          await page.waitForTimeout(250);
          await button(page, back).click();
        },
      });
      // Going back the way it came is the point.
      await expectSmooth(recording, { ignore: ['jitter', 'backward', 'flicker', 'missing'] });
      await expectPillOnCurrent(page);
    }
  });

  test('paging faster than the numbers fade cuts none off', async ({ page }) => {
    await openStory(page, motion);
    for (const pause of [20, 60, 120]) {
      await button(page, 'Jump to first').click();
      await settle(page);
      const worst = await cutOff(page, async () => {
        for (let index = 0; index < 8; index++) {
          await button(page, 'Next page').click();
          await page.waitForTimeout(pause);
        }
      });
      expect(worst, `a label was removed at this opacity, ${pause}ms apart`).toBeLessThan(0.1);
      await expectPillOnCurrent(page);
      await expect(page.locator(`${pager} [data-leaving]`)).toHaveCount(0);
    }
  });

  test('hover, press and focus fade', async ({ page }) => {
    await openStory(page, motion);
    const target = button(page, 'Page 5');
    const steps = async (property: string, action: () => Promise<unknown>, pseudo?: string) =>
      new Set(await framesOf(target, property, action, pseudo)).size;
    const fill = (action: () => Promise<unknown>) => steps('background-color', action, '::before');

    expect(await fill(() => target.hover()), 'hover in').toBeGreaterThan(3);
    expect(await fill(() => page.mouse.down()), 'press').toBeGreaterThan(2);
    // Let go away from the button, so that the page stays where it is.
    const release = async () => {
      await page.mouse.move(0, 0);
      await page.mouse.up();
    };
    expect(await fill(release), 'release and leave').toBeGreaterThan(3);

    await tabTo(page, button(page, 'Page 1'));
    expect(await steps('box-shadow', () => pressTab(page)), 'focus ring').toBeGreaterThan(3);
    await expect(target).toBeFocused();
  });

  test('disabling fades the pill instead of switching it', async ({ page }) => {
    await openStory(page, motion);
    const pill = page.locator(`${pager} li:first-child > span > span`);
    for (let index = 0; index < 2; index++) {
      const colours = await framesOf(pill, 'background-color', () =>
        button(page, 'Toggle disabled').click(),
      );
      expect(new Set(colours).size, 'steps between the two colours').toBeGreaterThan(3);
    }
  });

  test('an inert region around the pager does not restyle the current page', async ({ page }) => {
    await openStory(page, motion);
    const current = button(page, 'Page 6');
    const color = () => current.evaluate((node) => getComputedStyle(node).color);
    const before = await color();
    // Such as results made inert while they load.
    await page.locator('#storybook-root').evaluate((root) => root.setAttribute('inert', ''));
    await settle(page);
    expect(await color()).toBe(before);
  });

  test('a hover hint stays under the pill', async ({ page }) => {
    await openStory(page, motion);
    const target = button(page, 'Page 7');
    await target.click();
    await settle(page);
    await button(page, 'Page 8').hover();
    await settle(page);
    // No slot wrapper may make a stacking context: the fill would rise over the pill.
    const contexts = await page
      .locator(`${pager} li.motion-item > button`)
      .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).clipPath));
    expect(new Set(contexts)).toEqual(new Set(['none']));
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('nothing glides, slides or grows', async ({ page }) => {
    await openStory(page, motion);
    for (const name of ['Page 7', 'Jump to last', 'Toggle count', 'Toggle count', 'Page 9']) {
      await expectSmoothAfter(page, name, { reducedMotion: true });
    }
    // The items take their new width at once.
    await expect(page.locator(`${pager} ul`)).toHaveCSS('transition-property', 'none');
    await expectPillOnCurrent(page);
  });
});

test.describe('links', () => {
  const links = 'navigation-pagination--links';
  const plain = (page: Page) => page.getByRole('navigation', { name: 'Pagination, plain links' });
  const routed = (page: Page) => page.getByRole('navigation', { name: 'Pagination, router' });
  const link = (nav: Locator, name: string) => nav.getByRole('link', { name, exact: true });
  const router = '[aria-label="Pagination, router"]';
  const parts = {
    pill: `${router} li:first-child > span`,
    nav: router,
    stays: `${router} li:nth-child(4) [data-slot]`,
    label3: `${router} li:nth-child(5) [data-slot] > [data-label="3"]`,
    label6: `${router} li:nth-child(5) [data-slot] > [data-label="6"]`,
  };

  test('look like the buttons, and are followed by the browser', async ({ page }) => {
    await openStory(page, links);
    const third = link(plain(page), 'Page 3');
    await expect(third).toHaveCSS('text-decoration-line', 'none');
    const box = (await third.boundingBox())!;
    expect([box.width, box.height]).toEqual([36, 36]);
    await third.click();
    await expect.poll(() => page.url()).toContain('#page-3');
    await expect(third).toHaveAttribute('aria-current', 'page');
  });

  test('open in a new tab and leave this page where it is', async ({ page, context }) => {
    await openStory(page, links);
    const third = link(plain(page), 'Page 3');
    const [opened] = await Promise.all([
      context.waitForEvent('page'),
      third.click({ modifiers: ['ControlOrMeta'] }),
    ]);
    await opened.close();
    await expect(link(plain(page), 'Page 1')).toHaveAttribute('aria-current', 'page');
  });

  test('slide the pill as an app takes the click', async ({ page }) => {
    await openStory(page, links);
    const url = page.url();
    for (const name of ['Page 4', 'Next page', 'Page 12', 'Previous page']) {
      const recording = await recordMotion(page, {
        targets: parts,
        action: () => link(routed(page), name).click(),
      });
      await expectSmooth(recording, { ignore: ['missing'] });
      await settle(page);
    }
    expect(page.url()).toBe(url);
    await expect(link(routed(page), 'Page 11')).toHaveAttribute('aria-current', 'page');
  });

  test('are walked with Tab, a disabled arrow too, and followed with Enter', async ({ page }) => {
    await openStory(page, links);
    const previous = link(plain(page), 'Previous page');
    await tabTo(page, previous);
    await expectFocusVisible(previous);
    await expect(previous).toHaveAttribute('aria-disabled', 'true');
    await pressTab(page);
    await expect(link(plain(page), 'Page 1')).toBeFocused();
    await pressTab(page);
    await page.keyboard.press('Enter');
    await expect.poll(() => page.url()).toContain('#page-2');
    await expect(link(plain(page), 'Page 2')).toBeFocused();
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`are accessible (${theme})`, async ({ page }) => {
      await openStory(page, links, { theme });
      await expectNoAxeViolations(page);
    });
  }
});

for (const width of [320, 375, 430]) {
  test(`long numbers do not run into each other at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openStory(page, 'navigation-pagination--long-content');
    await settle(page);
    // The text of a number, not its box, against the item it is on.
    const spilt = await page
      .locator('[data-slot] > span:not([data-leaving])')
      .evaluateAll((labels) =>
        labels
          .filter((label) => {
            const range = document.createRange();
            range.selectNodeContents(label);
            const item = label.parentElement!.getBoundingClientRect();
            return range.getBoundingClientRect().width > item.width + 0.5;
          })
          .map((label) => label.textContent),
      );
    expect(spilt).toEqual([]);
    await expectNoHorizontalScroll(page);
  });
}

test('siblings left out for want of room come back with it', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openStory(page, 'navigation-pagination--long-content');
  await settle(page);
  const nav = page.getByRole('navigation', { name: 'Pagination, thousands of pages' });
  const slots = nav.locator('li:not([inert]) > [data-slot]');
  const narrow = await slots.count();
  // As wide as its items, with no room held for the ones it left out.
  const slack = () =>
    nav.evaluate((element) => element.clientWidth - element.querySelector('ul')!.scrollWidth);
  expect(await slack()).toBeLessThanOrEqual(1);

  await page.setViewportSize({ width: 1000, height: 800 });
  await expect.poll(() => slots.count()).toBeGreaterThan(narrow);
});

const layouts = 'navigation-pagination--layouts';

test.describe('containers sized by what they hold, at 320px', () => {
  test.use(emulate.reflow);

  for (const options of [{}, { dir: 'rtl' }] satisfies StoryOptions[]) {
    test(`keep the pager inside them, ${options.dir ?? 'ltr'}`, async ({ page }) => {
      await openStory(page, layouts, options);
      await settle(page);
      await expectNoHorizontalScroll(page);
      for (const id of [
        'grid',
        'fit',
        'table',
        'inline',
        'absolute',
        'flex',
        'row',
        'boxed',
        'columns',
      ]) {
        const container = page.getByTestId(id);
        const outer = (await container.boundingBox())!;
        const list = (await container.locator('nav ul').boundingBox())!;
        expect.soft(list.x, `${id}: start`).toBeGreaterThanOrEqual(outer.x - 0.5);
        expect
          .soft(list.x + list.width, `${id}: end`)
          .toBeLessThanOrEqual(outer.x + outer.width + 0.5);
        // Fewer siblings, rather than items too small to press.
        await expectTargetSize(container.locator('nav button:not([aria-hidden])'));
      }
    });
  }

  for (const [where, id, name] of [
    ['a row', 'row', 'Pagination, in a tight row'],
    ['a box in a row', 'boxed', 'Pagination, in a box in a tight row'],
    ['a column of a grid', 'columns', 'Pagination, in a tight column'],
  ] as const) {
    test(`${where} beside text that does not wrap leaves the pager its least width`, async ({
      page,
    }) => {
      await openStory(page, layouts);
      await page
        .getByTestId(id)
        .locator('span')
        .first()
        .evaluate((text) => {
          text.textContent = 'Rows 491 to 500 of 1000 in total';
        });
      await settle(page);
      const nav = page.getByRole('navigation', { name });
      // Seven items of 24px and the gaps between them.
      await expect.poll(async () => (await nav.boundingBox())!.width).toBeGreaterThanOrEqual(192);
      await expectTargetSize(nav.locator('button:not([aria-hidden])'));
    });
  }

  test('a box narrower than that still holds the pager', async ({ page }) => {
    await openStory(page, layouts);
    const narrow = page.getByTestId('fit');
    await narrow.evaluate((element) => (element.style.width = '10rem'));
    await settle(page);
    const box = (await narrow.boundingBox())!;
    const list = (await narrow.locator('nav ul').boundingBox())!;
    expect(list.x + list.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
  });
});

test.describe('long numbers in a tight row, at 320px', () => {
  test.use(emulate.reflow);

  test('stay large enough to read', async ({ page }) => {
    await openStory(page, layouts);
    await settle(page);
    const nav = page.getByRole('navigation', { name: 'Pagination, long numbers in a tight row' });
    const numbers = nav.locator('[data-slot]:not([aria-hidden]) [data-label]');
    const sizes = await numbers.evaluateAll((labels) =>
      labels.map((label) => parseFloat(getComputedStyle(label).fontSize)),
    );
    expect(sizes.length).toBeGreaterThan(0);
    // 10px, less what WebKit takes by rounding a shrunk item to whole pixels.
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(9.5);
    await expectNoHorizontalScroll(page);
  });
});

test('the least width of a pager eases in as pages arrive', async ({ page }) => {
  await openStory(page, layouts);
  const nav = '[aria-label="Pagination, growing"]';
  for (const width of [356, 116]) {
    await expectSmooth(
      await recordMotion(page, {
        targets: { nav, after: `${nav} + button` },
        action: () => button(page, 'More pages').click(),
      }),
    );
    await settle(page);
    expect((await page.locator(nav).boundingBox())!.width).toBe(width);
  }
});
