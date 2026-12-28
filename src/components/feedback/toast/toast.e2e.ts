// Toast in real browsers. Not covered here: what a screen reader says when a
// toast appears, which needs a person with NVDA and VoiceOver. It takes no arrow
// keys, holds no form value and has no disabled state.
import type { Page } from '@playwright/test';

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
  swipe,
  tabTo,
  test,
  type StoryOptions,
} from '../../../test/browser';

/**
 * Numbers the toasts in the order they appear (`[data-t="1"]`) and gives each a
 * stand-in for its card, a pseudo-element, that can be recorded like an element
 * (`[data-card="1"]`). It works out the card's box at the moment it is measured,
 * so it is never a frame behind the recorder, and inherits the toast's opacity.
 */
async function open(page: Page, story: string, options?: StoryOptions) {
  await openStory(page, `feedback-toast--${story}`, options);
  await page.evaluate(() => {
    let count = 0;
    const tag = () => {
      for (const toast of document.querySelectorAll<HTMLElement>('[role$="dialog"]:not([data-t])')) {
        toast.dataset.t = String(++count);
        const card = document.createElement('div');
        card.dataset.card = String(count);
        card.style.cssText = 'position:absolute;inset:0;pointer-events:none';
        card.getBoundingClientRect = () => {
          const box = toast.getBoundingClientRect();
          const surface = getComputedStyle(toast, '::before');
          const height = parseFloat(surface.height);
          const top = surface.top === '0px' ? box.top : box.bottom - height;
          return new DOMRect(box.left, top, box.width, height);
        };
        toast.append(card);
      }
    };
    new MutationObserver(tag).observe(document.body, { childList: true, subtree: true });
  });
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const toast = (page: Page, n: number) => page.locator(`[data-t="${n}"]`);
const x = (page: Page, n: number) => toast(page, n).getByRole('button', { name: 'Close' });
const viewport = (page: Page) => page.getByRole('region', { name: 'Notifications' });

/** The toasts, their cards and what is on them. */
const targets = (...numbers: number[]) =>
  Object.fromEntries(
    numbers.flatMap((n) => [
      [`toast${n}`, `[data-t="${n}"]`],
      [`card${n}`, `[data-card="${n}"]`],
      [`icon${n}`, `[data-t="${n}"] span[aria-hidden="true"]`],
    ]),
  );
/** Of one that changes size: its own box takes the new one at once, by design. */
const changing = (n: number) =>
  Object.fromEntries(Object.entries(targets(n)).filter(([name]) => !name.startsWith('toast')));

async function add(page: Page, count: number) {
  // Dispatched, not clicked: a stack at the top covers the story's own buttons.
  for (let index = 0; index < count; index++) await button(page, 'Add').dispatchEvent('click');
  await settle(page);
}

/** The space between the cards of two toasts, on every frame of an action. */
async function gaps(page: Page, above: number, below: number, action: () => Promise<unknown>) {
  await page.evaluate(
    ([a, b]) => {
      const seen: number[] = [];
      (window as unknown as { gaps: number[] }).gaps = seen;
      const measure = () => {
        const top = document.querySelector(`[data-card="${a}"]`)!.getBoundingClientRect();
        const bottom = document.querySelector(`[data-card="${b}"]`)!.getBoundingClientRect();
        seen.push(bottom.top - top.bottom);
        requestAnimationFrame(measure);
      };
      requestAnimationFrame(measure);
    },
    [above, below],
  );
  await action();
  await settle(page);
  return page.evaluate(() => (window as unknown as { gaps: number[] }).gaps);
}

for (const slowDown of [1, 4]) {
  test(`comes, stacks and goes smoothly, slowed ${slowDown} times`, async ({ page }) => {
    await open(page, 'motion');
    for (const name of ['Add', 'Add', 'Add', 'Add', 'Close newest', 'Close oldest', 'Close all']) {
      await expectSmooth(
        await recordMotion(page, {
          // A target that the action does not create is reported as missing.
          targets: targets(1, 2, 3, 4),
          action: () => button(page, name).click(),
          slowDown,
        }),
        { ignore: ['missing'] },
      );
    }
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}

for (const slowDown of [1, 4]) {
  test(`eases the card when an update changes its height, slowed ${slowDown} times`, async ({
    page,
  }) => {
    await open(page, 'motion');
    await add(page, 2);
    // Two lines to four, four to one, and one to two.
    for (let step = 0; step < 4; step++) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { ...changing(1), ...targets(2) },
          action: () => button(page, 'Update oldest').click(),
          slowDown,
        }),
        // The text is replaced, not moved: only the card, icon and neighbour count.
        { properties: ['x', 'y', 'width', 'height', 'opacity'] },
      );
    }
  });
}

test('keeps the stack together while a toast changes height', async ({ page }) => {
  await open(page, 'motion');
  await add(page, 2);
  for (let step = 0; step < 3; step++) {
    const seen = await gaps(page, 1, 2, () => button(page, 'Update oldest').click());
    expect(Math.min(...seen)).toBeGreaterThan(10);
    expect(Math.max(...seen)).toBeLessThan(14);
  }
});

test('leaves the outgoing text where it was', async ({ page }) => {
  await open(page, 'motion');
  await add(page, 1);
  let measured = 0;
  // Two lines to four, four to one, and one to two.
  for (let step = 0; step < 4; step++) {
    const moved = await page.evaluate(async () => {
      const card = document.querySelector('[data-t="1"]')!;
      // The innermost box that holds each piece of text.
      const lines = () =>
        [...card.querySelectorAll('h2 span span, p span span, h2 > span, p > span')].filter(
          (element) => element.children.length === 0,
        );
      const before = new Map(
        lines().map((element) => [element.textContent, element.getBoundingClientRect().top]),
      );
      const update = [...document.querySelectorAll('button')].find(
        (element) => element.textContent === 'Update oldest',
      )!;
      update.click();
      await new Promise((done) => requestAnimationFrame(done));
      return lines()
        .filter((element) => element.closest('[inert]') && before.has(element.textContent))
        .map((element) =>
          Math.abs(element.getBoundingClientRect().top - before.get(element.textContent)!),
        );
    });
    for (const distance of moved) expect(distance).toBeLessThan(3);
    measured += moved.length;
    await settle(page);
  }
  // Or the lines above were never found.
  expect(measured).toBeGreaterThan(2);
});

test('takes an update while it is still arriving', async ({ page }) => {
  await open(page, 'motion');
  await add(page, 1);
  await expectSmooth(
    await recordMotion(page, {
      targets: { ...changing(1), ...targets(2) },
      action: async () => {
        await button(page, 'Add').click();
        await page.waitForTimeout(200);
        await button(page, 'Update oldest').click();
        await page.waitForTimeout(200);
        await button(page, 'Update oldest').click();
      },
    }),
    // Turning back is what an update in the other direction does.
    { ignore: ['jitter', 'backward', 'overshoot'] },
  );
});

test('survives being added to and closed over and over', async ({ page }) => {
  await open(page, 'motion');
  await expectSmooth(
    await recordMotion(page, {
      targets: targets(1, 2, 3),
      action: async () => {
        for (const name of ['Add', 'Add', 'Add', 'Close newest', 'Add', 'Close oldest', 'Add']) {
          await button(page, name).click();
          await page.waitForTimeout(120);
        }
      },
    }),
    { ignore: ['jitter', 'backward', 'overshoot'] },
  );
  await button(page, 'Close all').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

for (const slowDown of [1, 4]) {
  test(`slides the others when an id comes back mid-exit, slowed ${slowDown} times`, async ({
    page,
  }) => {
    await open(page, 'motion');
    await add(page, 2);
    await expectSmooth(
      await recordMotion(page, {
        targets: targets(1, 2),
        action: async () => {
          await button(page, 'Close oldest').click();
          await page.waitForTimeout(100);
          await button(page, 'Add it again').click();
        },
        slowDown,
      }),
      // The one coming back turns round half-way out.
      { ignore: ['jitter', 'backward', 'overshoot'] },
    );
    await expect(page.getByRole('dialog')).toHaveCount(2);
  });
}

test('closes while it is still arriving', async ({ page }) => {
  await open(page, 'motion');
  await expectSmooth(
    await recordMotion(page, {
      targets: targets(1),
      action: async () => {
        await button(page, 'Add').click();
        await page.waitForTimeout(500);
        await button(page, 'Close newest').click();
      },
    }),
    { ignore: ['jitter', 'backward', 'overshoot'] },
  );
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('is closed on its own over a modal dialog', async ({ page }) => {
  await open(page, 'over-a-modal');
  await button(page, 'Open dialog').click();
  const modal = page.getByRole('dialog', { name: 'Settings' });
  const save = button(page, 'Save');

  await save.click();
  await x(page, 2).click();
  await expect(page.locator('[data-tone][role="dialog"]')).toHaveCount(0);
  await expect(modal).toBeVisible();

  await save.click();
  await save.focus();
  await page.keyboard.press('F6');
  await pressTab(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-tone][role="dialog"]')).toHaveCount(0);
  await expect(modal).toBeVisible();
  await expect(save).toBeFocused();
});

test('closes the front toast, not the dialog, with Escape right after F6', async ({ page }) => {
  await open(page, 'over-a-modal');
  await button(page, 'Open dialog').click();
  const save = button(page, 'Save');
  await save.click();
  await save.focus();
  await page.keyboard.press('F6');
  await expect(viewport(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-tone][role="dialog"]')).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  await expect(save).toBeFocused();
});

for (const position of ['bottom-right', 'top-right'] as const) {
  test(`keeps the stack inside a short window: ${position}`, async ({ page }) => {
    await open(page, 'motion', { args: { position, timeout: 0 } });
    // Room for two toasts, not three.
    await page.setViewportSize({ width: 1280, height: 200 });
    await add(page, 2);
    const press = (name: string) => button(page, name).dispatchEvent('click');
    const hidden = async (n: number) => {
      await expect(toast(page, n)).toHaveCSS('opacity', '0');
      await expect(toast(page, n)).toHaveAttribute('inert', '');
    };

    for (const name of ['Add', 'Close newest']) {
      await expectSmooth(
        await recordMotion(page, { targets: targets(1, 2, 3), action: () => press(name) }),
        { ignore: ['missing'] },
      );
      if (name === 'Add') await hidden(1);
    }
    await expect(toast(page, 1)).toHaveCSS('opacity', '1');

    await press('Add');
    await settle(page);
    await hidden(1);
    for (const n of [2, 4]) {
      const box = (await toast(page, n).boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(200);
    }
    // Closing them all does not flash the one that was waiting.
    await expectSmooth(
      await recordMotion(page, { targets: targets(1, 2, 4), action: () => press('Close all') }),
    );
    await expect(page.locator('[data-tone][role="dialog"]')).toHaveCount(0);

    await add(page, 3);
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(page.getByRole('dialog')).toHaveCount(3);
  });
}

test('moves focus on to a toast that there was no room for', async ({ page }) => {
  await open(page, 'motion');
  await page.setViewportSize({ width: 1280, height: 120 });
  await add(page, 2);
  await toast(page, 2).focus();
  await page.keyboard.press('Escape');
  await expect(toast(page, 1)).toHaveCSS('opacity', '1');
  await expect(toast(page, 1)).toBeFocused();
});

for (const dir of ['ltr', 'rtl'] as const) {
  test(`scrolls a message that is taller than the window, ${dir}`, async ({ page }) => {
    await open(page, 'tall-message', { dir });
    await page.setViewportSize({ width: 320, height: 256 });
    await button(page, 'Show a long report').click();
    await settle(page);
    const card = (await toast(page, 1).boundingBox())!;
    expect(card.y).toBeGreaterThanOrEqual(0);
    expect(card.y + card.height).toBeLessThanOrEqual(256);
    await expectTargetSize(x(page, 1));
    await expectNoHorizontalScroll(page);
    await expectNoAxeViolations(page);

    const message = toast(page, 1).locator('[data-scrolls]');
    await expect(message).toHaveAttribute('data-base-ui-swipe-ignore', '');
    await button(page, 'Show a long report').focus();
    await page.keyboard.press('F6');
    await pressTab(page);
    await pressTab(page);
    await expectFocusVisible(message);
    // Again if need be: WebKit drops a key that follows focus at once.
    await expect(async () => {
      await page.keyboard.press('ArrowDown');
      expect(await message.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    }).toPass();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}

test.describe('swipe', () => {
  const drag = async (page: Page, dx: number, dy: number) => {
    const box = (await toast(page, 1).boundingBox())!;
    // Inside the window all the way: Firefox drops a pointer that leaves it.
    const from = { x: box.x + box.width / 2, y: box.y + 6 };
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + dx, from.y + dy, { steps: 8 });
  };

  for (const [name, dx, dy] of [
    ['to the side', 120, 0],
    ['down', 0, 60],
  ] as const) {
    test(`leaves ${name} from where it was let go`, async ({ page }) => {
      await open(page, 'motion');
      await add(page, 1);
      await drag(page, dx, dy);
      await expectSmooth(
        await recordMotion(page, { targets: targets(1), action: () => page.mouse.up() }),
      );
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });
  }

  test('springs back when let go too early', async ({ page }) => {
    await open(page, 'motion');
    await add(page, 1);
    const before = await toast(page, 1).boundingBox();
    await drag(page, 25, 0);
    await expectSmooth(
      await recordMotion(page, { targets: targets(1), action: () => page.mouse.up() }),
    );
    expect(await toast(page, 1).boundingBox()).toEqual(before);
  });

  for (const [dir, position, dx] of [
    ['ltr', 'bottom-right', 120],
    ['ltr', 'bottom-left', -120],
    ['rtl', 'bottom-right', -120],
    ['rtl', 'bottom-left', 120],
  ] as const) {
    test(`goes towards the near edge: ${position}, ${dir}`, async ({ page }) => {
      await open(page, 'motion', { dir, args: { position, timeout: 0 } });
      await add(page, 1);
      await drag(page, -dx, 0);
      await page.mouse.up();
      await settle(page);
      await expect(page.getByRole('dialog')).toHaveCount(1);
      await drag(page, dx, 0);
      await page.mouse.up();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });
  }
});

test('only fades under reduced motion', async ({ page }) => {
  await open(page, 'motion', { reducedMotion: true });
  for (const name of ['Add', 'Add', 'Update oldest', 'Update oldest', 'Update oldest']) {
    await expectSmooth(
      await recordMotion(page, {
        targets: targets(1, 2),
        action: () => button(page, name).click(),
      }),
      { reducedMotion: true, ignore: ['missing'] },
    );
  }
  for (const name of ['Close newest', 'Close all']) {
    await expectSmooth(
      await recordMotion(page, {
        targets: targets(1, 2),
        action: () => button(page, name).click(),
      }),
      { reducedMotion: true, ignore: ['missing'] },
    );
  }
});

for (const theme of ['light', 'dark'] as const) {
  test(`is reached with F6 and Tab and shows where focus is, ${theme}`, async ({ page }) => {
    await open(page, 'motion', { theme });
    await add(page, 2);
    await button(page, 'Add').focus();

    await page.keyboard.press('F6');
    await expect(viewport(page)).toBeFocused();
    // The stack has no box of its own: the toast at the edge shows the focus.
    const ring = () =>
      toast(page, 2).evaluate((element) => getComputedStyle(element, '::before').boxShadow);
    await settle(page);
    const focused = await ring();
    await pressTab(page);
    await expect(toast(page, 2)).toBeFocused();
    await settle(page);
    expect(await ring()).toBe(focused);
    await expectFocusVisible(toast(page, 2), page.locator('[data-card="2"]'));
    await pressTab(page);
    await expectFocusVisible(x(page, 2));
    await page.keyboard.press('F6');
    await expect(button(page, 'Add')).toBeFocused();
    await settle(page);
    expect(await ring()).not.toBe(focused);
    await expectNoAxeViolations(page);
  });
}

test('never drops focus on <body>', async ({ page }) => {
  await open(page, 'motion');
  await add(page, 2);

  // Tabbed into, not reached with F6.
  await tabTo(page, x(page, 2));
  await page.keyboard.press('Enter');
  await expect(toast(page, 1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);

  await add(page, 1);
  await button(page, 'Add').focus();
  await page.keyboard.press('F6');
  await pressTab(page);
  await page.keyboard.press('Escape');
  await expect(button(page, 'Add')).toBeFocused();
});

test('pauses its timer while it has focus or the pointer', async ({ page }) => {
  await openStory(page, 'feedback-toast--playground', { args: { timeout: 1000 } });
  await button(page, 'success').click();
  const shown = page.getByRole('dialog');
  await settle(page);
  await shown.hover();
  await page.waitForTimeout(1500);
  await expect(shown).toBeVisible();
  await page.mouse.move(0, 400);
  await expect(shown).toHaveCount(0);
});

test('brings in the X when a promise settles', async ({ page }) => {
  await open(page, 'playground', { args: { timeout: 0 } });
  await button(page, 'Promise').click();
  await settle(page);
  await expect(x(page, 1)).toHaveCount(0);
  await expectSmooth(
    await recordMotion(page, {
      targets: { ...targets(1), x: '[data-t="1"] button' },
      action: () => expect(x(page, 1)).toBeVisible(),
    }),
  );
});

test('mirrors in right-to-left', async ({ page }) => {
  await open(page, 'motion', { dir: 'rtl' });
  await add(page, 1);
  const card = (await toast(page, 1).boundingBox())!;
  const close = (await x(page, 1).boundingBox())!;
  // The end of the line is on the left.
  expect(card.x).toBeCloseTo(16, 0);
  expect(close.x - card.x).toBeCloseTo(6, 0);
  await expectNoAxeViolations(page);
});

for (const [position, side, edge] of [
  ['top-left', 16, 16],
  ['top-center', 470, 16],
  ['top-right', 924, 16],
  ['bottom-left', 16, 645],
  ['bottom-center', 470, 645],
  ['bottom-right', 924, 645],
] as const) {
  test(`sits at ${position}`, async ({ page }) => {
    await open(page, 'motion', { args: { position, timeout: 0 } });
    await page.setViewportSize({ width: 1280, height: 720 });
    await add(page, 2);
    const box = (await toast(page, 2).boundingBox())!;
    expect(box.x).toBeCloseTo(side, 0);
    expect(box.y).toBeCloseTo(edge, 0);
    if (position.startsWith('top')) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { ...changing(1), ...targets(2) },
          action: () => button(page, 'Update oldest').dispatchEvent('click'),
        }),
      );
    }
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`is accessible with every tone, ${theme}`, async ({ page }) => {
    await open(page, 'playground', { theme, args: { timeout: 0, limit: 6 } });
    for (const tone of ['neutral', 'success', 'warning', 'danger', 'info', 'loading']) {
      await button(page, tone).click();
    }
    await settle(page);
    await expectNoAxeViolations(page);
  });
}

test('names toasts that lack a title', async ({ page }) => {
  await open(page, 'missing-parts');
  await button(page, 'Show missing parts').click();
  await settle(page);
  await expect(page.getByRole('dialog', { name: 'Title only' })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'A message without a title.' })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Notifications' })).toBeVisible();
  await expectNoAxeViolations(page);
});

for (const [name, settings] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`wraps long content, ${dir}`, async ({ page }) => {
        await open(page, 'long-content', { dir });
        await button(page, 'Show long content').click();
        await settle(page);
        await expectNoHorizontalScroll(page);
        await expectTargetSize(page.getByRole('button', { name: 'Close' }));
        const size = page.viewportSize()!;
        for (const card of await page.getByRole('dialog').all()) {
          const outer = (await card.boundingBox())!;
          expect(outer.x).toBeGreaterThanOrEqual(0);
          expect(outer.y).toBeGreaterThanOrEqual(0);
          expect(outer.x + outer.width).toBeLessThanOrEqual(size.width);
          expect(
            await card.evaluate((element) =>
              [...element.querySelectorAll('h2, p, button')].every((child) => {
                const box = element.getBoundingClientRect();
                const inner = child.getBoundingClientRect();
                return (
                  inner.left >= box.left - 0.5 &&
                  inner.right <= box.right + 0.5 &&
                  child.scrollWidth <= child.clientWidth + 1
                );
              }),
            ),
          ).toBe(true);
        }
      });
    }
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('is dismissed with a tap', async ({ page }) => {
    await open(page, 'motion');
    await button(page, 'Add').tap();
    await settle(page);
    await expectTargetSize(x(page, 1));
    await x(page, 1).tap();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('is swiped away with a finger', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'touch events are sent through CDP');
    await open(page, 'motion');
    for (const [dx, dy] of [
      [140, 0],
      [0, 90],
    ] as const) {
      await add(page, 1);
      const box = (await page.getByRole('dialog').boundingBox())!;
      const from = { x: box.x + 90, y: box.y + box.height / 2 };
      await swipe(page, from, { x: from.x + dx, y: from.y + dy });
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('keeps the edge of the card and a focus ring of its own', async ({ page }) => {
    await open(page, 'motion');
    await add(page, 1);
    const outline = () =>
      toast(page, 1).evaluate((element) => {
        const style = getComputedStyle(element, '::before');
        return [style.outlineStyle, style.outlineWidth, style.outlineColor].join(' ');
      });
    const resting = await outline();
    expect(resting).toMatch(/^solid 1px/);
    // The box that holds the stack is empty and draws nothing.
    expect(await viewport(page).evaluate((element) => getComputedStyle(element).outlineStyle)).toBe(
      'none',
    );

    await button(page, 'Add').focus();
    await page.keyboard.press('F6');
    await settle(page);
    const focused = await outline();
    expect(focused).toMatch(/^solid 4px/);
    await pressTab(page);
    await settle(page);
    expect(await outline()).toBe(focused);
    await pressTab(page);
    await expectFocusVisible(x(page, 1));
    await settle(page);
    expect(await outline()).toBe(resting);
  });
});

test.describe('with an action', () => {
  test('presses it, closes the toast and leaves nothing behind', async ({ page }) => {
    await open(page, 'with-action');
    await button(page, 'Delete').click();
    await expect(toast(page, 1)).toBeVisible();
    await settle(page);
    await expectTargetSize(toast(page, 1).getByRole('button'));
    await expectNoAxeViolations(page);
    await button(page, 'Undo').click();
    await expect(page.getByText('Undone')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('shows its focus, and fades in and out when it comes and goes', async ({ page }) => {
    await open(page, 'with-action', { theme: 'dark' });
    await button(page, 'Create').click();
    await settle(page);
    const action = button(page, 'Open');
    await page.keyboard.press('F6');
    await tabTo(page, action);
    await settle(page);
    await expectFocusVisible(action);

    const recording = await recordMotion(page, {
      targets: { action: '[data-t="1"] button:not([aria-label])' },
      action: async () => {
        await button(page, 'Remove action').click();
        await expect(action).toHaveCount(0);
      },
    });
    // The toast's own height eases; the button only fades where it is.
    await expectSmooth(recording, { ignore: ['missing'] });
  });

  test.describe('320px wide', () => {
    test.use(emulate.reflow);

    test('fits beside the text', async ({ page }) => {
      await open(page, 'with-action');
      await button(page, 'Delete').click();
      await settle(page);
      await expectNoHorizontalScroll(page);
      const card = (await toast(page, 1).boundingBox())!;
      for (const control of await toast(page, 1).getByRole('button').all()) {
        const box = (await control.boundingBox())!;
        expect(box.x + box.width).toBeLessThanOrEqual(card.x + card.width);
      }
    });
  });
});
