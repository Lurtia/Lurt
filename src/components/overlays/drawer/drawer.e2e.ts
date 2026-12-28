// Drawer in real browsers. Not covered here: what a screen reader says, which
// needs a person with NVDA and VoiceOver, and a finger on a real phone (swipes
// by touch run in Chromium only, by mouse everywhere). It has no disabled,
// loading or error state and takes no arrow keys.
//
// There is no aria-modal on purpose: Base UI hides the rest of the page from
// assistive technology instead, which also leaves portalled popups reachable.
import type { Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusReturns,
  expectFocusTrapped,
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
} from '../../../test/browser';

const targets = { popup: '[role=dialog]', backdrop: '.bg-overlay' };

const dialog = (page: Page) => page.getByRole('dialog');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Waits until the drawer has arrived. */
async function arrived(page: Page, popup = dialog(page)) {
  await expect(popup).toBeVisible();
  await expect(popup).not.toHaveAttribute('data-starting-style');
  await settle(page);
}

async function openSide(page: Page, side: string, options: Parameters<typeof openStory>[2] = {}) {
  await openStory(page, 'overlays-drawer--playground', {
    ...options,
    args: { side, ...options.args },
  });
  await button(page, side).click();
  await arrived(page);
}

const open = (page: Page, name: string) => async () => {
  await button(page, name).click();
  await dialog(page).waitFor();
};
const escape = (page: Page) => async () => {
  await page.keyboard.press('Escape');
  await dialog(page).waitFor({ state: 'hidden' });
};

/** Which way a drawer is dragged to close it. */
const away = { right: [1, 0], left: [-1, 0], bottom: [0, 1], top: [0, -1] } as const;

/** Presses on the drawer's header and drags it; the mouse stays down. */
async function drag(page: Page, side: keyof typeof away, distance: number) {
  const box = (await dialog(page).getByRole('heading').boundingBox())!;
  const x = box.x + 20;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let step = 1; step <= 10; step++) {
    await page.mouse.move(
      x + (away[side][0] * distance * step) / 10,
      y + (away[side][1] * distance * step) / 10,
    );
    await page.evaluate(() => new Promise((frame) => requestAnimationFrame(frame)));
  }
  // A pause, or the release counts as a flick.
  await page.waitForTimeout(200);
}

test.describe('motion', () => {
  for (const variant of ['edge', 'floating']) {
    for (const side of ['right', 'left', 'bottom', 'top']) {
      test(`slides in and out: ${variant} ${side}`, async ({ page }) => {
        await openStory(page, 'overlays-drawer--playground', { args: { side, variant } });
        await expectSmooth(await recordMotion(page, { targets, action: open(page, side) }));
        await expectSmooth(await recordMotion(page, { targets, action: escape(page) }));
      });
    }
  }

  test('turns around halfway without a jump', async ({ page }) => {
    await openStory(page, 'overlays-drawer--playground');
    // As a parent would open it: the closing backdrop still covers the trigger.
    const reopen = () =>
      page.locator('#storybook-root button').evaluate((node: HTMLElement) => node.click());
    const turn = async () => {
      await button(page, 'right').click();
      await page.waitForTimeout(600);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      await reopen();
    };
    // Turning back is meant to move against the first direction.
    await expectSmooth(await recordMotion(page, { targets, action: turn }), {
      ignore: ['jitter', 'backward'],
    });
    await expect(dialog(page)).toHaveCount(1);
  });

  test('survives being toggled over and over', async ({ page }) => {
    await openStory(page, 'overlays-drawer--playground');
    await button(page, 'right').focus();
    // Faster than it can arrive. The curve starts fast, so a step cut short by
    // the next press reads as a jump: only the outcome is checked.
    for (let index = 0; index < 6; index++) {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(120);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(120);
    }
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.locator('.bg-overlay')).toHaveCount(0);
    await expect(button(page, 'right')).toBeFocused();
    await page.keyboard.press('Enter');
    await arrived(page);
  });

  for (const side of ['right', 'bottom'] as const) {
    test(`goes on from the finger when swiped away: ${side}`, async ({ page }) => {
      await openSide(page, side);
      const box = (await dialog(page).boundingBox())!;
      // Past half its size, without leaving the window.
      await drag(page, side, side === 'right' ? box.width * 0.8 : box.height * 0.7);
      await expectSmooth(
        await recordMotion(page, {
          targets,
          action: async () => {
            await page.mouse.up();
            await dialog(page).waitFor({ state: 'hidden' });
          },
        }),
      );
    });

    test(`settles back after a short swipe: ${side}`, async ({ page }) => {
      await openSide(page, side);
      const before = (await dialog(page).boundingBox())!;
      await drag(page, side, 40);
      await expectSmooth(
        await recordMotion(page, { targets, action: () => page.mouse.up() }),
      );
      await expect(dialog(page)).toBeVisible();
      expect((await dialog(page).boundingBox())!.x).toBeCloseTo(before.x, 0);
      expect((await dialog(page).boundingBox())!.y).toBeCloseTo(before.y, 0);
    });
  }

  test('animates a drawer that is open from its first render', async ({ page }) => {
    await page.addInitScript(() => {
      new MutationObserver((_, observer) => {
        const popup = document.querySelector('[role=dialog]');
        if (!popup) return;
        observer.disconnect();
        // Read as it is inserted, before any of its transition has run.
        document.body.dataset.firstOpacity = getComputedStyle(popup).opacity;
      }).observe(document, { childList: true, subtree: true });
    });
    await openStory(page, 'overlays-drawer--all-states');
    await expect(page.locator('body')).toHaveAttribute('data-first-opacity', '0');
  });

  test('eases a sheet to the height of its new content', async ({ page }) => {
    await openStory(page, 'overlays-drawer--changing-content');
    await button(page, 'Open').click();
    await arrived(page);
    const popup = { popup: targets.popup };
    const height = async () => (await dialog(page).boundingBox())!.height;
    const short = await height();

    for (const name of ['Add files', 'Add files', 'Remove files']) {
      await expectSmooth(
        await recordMotion(page, { targets: popup, action: () => button(page, name).click() }),
      );
    }
    expect(await height()).toBeGreaterThan(short);

    // A second change before the first has arrived carries on from there.
    await expectSmooth(
      await recordMotion(page, {
        targets: popup,
        action: async () => {
          await button(page, 'Add files').click();
          await page.waitForTimeout(250);
          await button(page, 'Remove files').click();
        },
      }),
      { ignore: ['jitter', 'backward'] },
    );
  });

  for (const side of ['right', 'bottom'] as const) {
    test(`eases the parts that come and go: ${side}`, async ({ page }) => {
      await openStory(page, 'overlays-drawer--changing-parts', { args: { side } });
      await button(page, 'Open').click();
      await arrived(page);
      const parts = {
        popup: targets.popup,
        footer: '[role=dialog] > .-mt-3 .motion-fade',
      };
      // The title and the description cross-fade, the footer fades in and out.
      for (const name of ['Edit', 'Discard', 'Edit', 'Save']) {
        await expectSmooth(
          await recordMotion(page, { targets: parts, action: () => button(page, name).click() }),
        );
      }
      await expect(dialog(page).getByRole('button', { name: 'Save' })).toHaveCount(0);
    });
  }

  test('eases a sheet to content shown by an attribute, and to an image', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await openStory(page, 'overlays-drawer--changing-parts');
    await button(page, 'Open').click();
    await arrived(page);
    for (const name of ['Toggle note', 'Toggle note', 'Toggle receipt', 'Toggle receipt']) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { popup: targets.popup },
          action: () => button(page, name).click(),
        }),
      );
    }
  });

  test('flashes no scrollbar on content that is growing to fit', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await openStory(page, 'overlays-drawer--changing-parts');
    await button(page, 'Open').click();
    await arrived(page);
    const content = dialog(page).locator('[data-drawer-body]');
    await button(page, 'Toggle note').click();
    // Mid-way the box is still too short for what is in it.
    await expect(content).toHaveCSS('overflow-y', 'hidden');
    await settle(page);
    await expect(content).toHaveCSS('overflow-y', 'auto');
    await expect(content).not.toHaveAttribute('tabindex');
  });

  test('only fades under reduced motion', async ({ page }) => {
    for (const side of ['right', 'bottom']) {
      await openStory(page, 'overlays-drawer--playground', { args: { side }, reducedMotion: true });
      for (const action of [open(page, side), escape(page)]) {
        await expectSmooth(await recordMotion(page, { targets, action }), { reducedMotion: true });
      }
    }
  });

  test('does not slide back under reduced motion when swiped away', async ({ page }) => {
    await openSide(page, 'right', { reducedMotion: true });
    await drag(page, 'right', 240);
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: async () => {
          await page.mouse.up();
          await dialog(page).waitFor({ state: 'hidden' });
        },
      }),
      { reducedMotion: true },
    );
  });

  test('changes a sheet height at once under reduced motion', async ({ page }) => {
    await openStory(page, 'overlays-drawer--changing-content', { reducedMotion: true });
    await button(page, 'Open').click();
    await arrived(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { popup: targets.popup },
        action: () => button(page, 'Add files').click(),
      }),
      { reducedMotion: true },
    );
  });
});

test.describe('focus and keyboard', () => {
  test('keeps focus inside, rings every stop and gives focus back', async ({ page }) => {
    await openStory(page, 'overlays-drawer--playground');
    const trigger = button(page, 'right');
    await tabTo(page, trigger);
    await expectFocusVisible(trigger);
    await page.keyboard.press('Enter');
    await arrived(page);
    await expect(dialog(page)).toBeFocused();
    for (const name of ['Close', 'Cancel', 'Save']) {
      await pressTab(page);
      await expectFocusVisible(button(page, name));
    }
    await expectFocusTrapped(page, dialog(page), 6);
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expectFocusReturns(trigger, dialog(page), { open: 'Space' });
  });

  test('keeps focus in the drawer when what had it is removed', async ({ page }) => {
    await openSide(page, 'right');
    await button(page, 'Cancel').focus();
    // Firefox and WebKit report nothing when a focused element goes.
    await button(page, 'Cancel').evaluate((node) => node.remove());
    await expect(dialog(page)).toBeFocused();
  });

  test('returns focus after its own buttons and a press outside', async ({ page }) => {
    await openStory(page, 'overlays-drawer--playground');
    const trigger = button(page, 'right');
    for (const close of [
      () => button(page, 'Close').click(),
      () => button(page, 'Cancel').click(),
      () => page.mouse.click(10, 300),
    ]) {
      await trigger.focus();
      await page.keyboard.press('Enter');
      await arrived(page);
      await close();
      await expect(dialog(page)).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }
  });

  test('hides the page behind it from assistive technology', async ({ page }) => {
    await openSide(page, 'right');
    await expect(page.locator('#storybook-root')).toHaveAttribute('aria-hidden', 'true');
  });

  test('stays open after a double click on the trigger', async ({ page }) => {
    await openStory(page, 'overlays-drawer--playground');
    await button(page, 'right').dblclick();
    await arrived(page);
    await expect(dialog(page)).toBeVisible();
  });

  test('closes the topmost drawer only', async ({ page }) => {
    await openStory(page, 'overlays-drawer--nested');
    await button(page, 'Open').click();
    const settings = page.getByRole('dialog', { name: 'Settings' });
    await arrived(page, settings);
    const advanced = page.getByRole('dialog', { name: 'Advanced' });
    for (const action of [
      async () => {
        await button(page, 'Advanced').click();
        await advanced.waitFor();
      },
      async () => {
        await page.keyboard.press('Escape');
        await advanced.waitFor({ state: 'hidden' });
      },
    ]) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { top: '[data-swipe-direction=down]', under: '[data-swipe-direction=right]' },
          action,
        }),
      );
    }
    await expect(settings).toBeVisible();
    await expect(button(page, 'Advanced')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(settings).toHaveCount(0);
    await expect(button(page, 'Open')).toBeFocused();
  });

  test('stays when a controlling parent refuses to close it', async ({ page }) => {
    await openStory(page, 'overlays-drawer--controlled');
    await button(page, 'Edit').click();
    await arrived(page);
    const before = (await dialog(page).boundingBox())!;

    await page.keyboard.press('Escape');
    await page.mouse.click(10, 300);
    await drag(page, 'right', before.width * 0.8);
    await page.mouse.up();
    await page.waitForTimeout(100);
    await settle(page);

    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page)).not.toHaveAttribute('data-ending-style');
    await expect.poll(async () => (await dialog(page).boundingBox())!.x).toBeCloseTo(before.x, 0);
  });

  test('submits a form with a button that also closes it', async ({ page }) => {
    await openStory(page, 'overlays-drawer--submit-and-close');
    const field = page.getByRole('textbox', { name: 'Name' });
    for (const [name, submit] of [
      ['Atlas', () => button(page, 'Save').click()],
      ['Borealis', () => field.press('Enter')],
    ] as const) {
      await button(page, 'Edit').click();
      await field.fill(name);
      await submit();
      await expect(page.locator('output')).toHaveText(name);
      await expect(dialog(page)).toHaveCount(0);
    }
  });

  test('runs an action once while it closes', async ({ page }) => {
    await openStory(page, 'overlays-drawer--controlled');
    await button(page, 'Edit').click();
    await arrived(page);
    await button(page, 'Save').focus();
    await page.keyboard.press('Enter');
    // Still there, on its way out, and still focused.
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.locator('output')).toHaveText('Saved 1 times');
  });
});

test.describe('content', () => {
  for (const [name, use] of [
    ['200% zoom', emulate.zoom200],
    ['320px', emulate.reflow],
  ] as const) {
    test.describe(name, () => {
      test.use(use);

      for (const side of ['right', 'bottom']) {
        test(`fits long content and scrolls it: ${side}`, async ({ page }) => {
          await openStory(page, 'overlays-drawer--long-content', { args: { side } });
          await button(page, 'Open').click();
          await arrived(page);
          await expectNoHorizontalScroll(page);
          await expectTargetSize(dialog(page).getByRole('button'));

          // Nothing is wider than its box, the content included.
          const overflowing = await dialog(page).evaluate((popup) =>
            [popup, ...popup.querySelectorAll('*')]
              .filter((node) => node.scrollWidth > node.clientWidth && node.clientWidth > 0)
              .map((node) => node.outerHTML.slice(0, 80)),
          );
          expect(overflowing).toEqual([]);

          // Every button can be brought on screen, by scrolling if need be.
          for (const label of ['Keep the current settings', 'Save and notify everyone']) {
            await button(page, label).scrollIntoViewIfNeeded();
            await expect(button(page, label)).toBeInViewport({ ratio: 1 });
          }
        });
      }
    });
  }

  test('lets the keyboard scroll what does not fit', async ({ page }) => {
    await openStory(page, 'overlays-drawer--long-content');
    await button(page, 'Open').click();
    await arrived(page);
    const content = dialog(page).locator('[tabindex="0"]').filter({ hasText: '30.' });
    await pressTab(page);
    await pressTab(page);
    await expect(content).toBeFocused();
    await expectFocusVisible(content);
    await page.keyboard.press('End');
    await expect.poll(() => content.evaluate((box) => box.scrollTop)).toBeGreaterThan(100);
  });

  test('adds the Tab stop when content shown later does not fit', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 400 });
    await openStory(page, 'overlays-drawer--changing-parts', { args: { side: 'right' } });
    await button(page, 'Open').click();
    await arrived(page);
    const content = dialog(page).locator('[data-drawer-body]');
    await expect(content).not.toHaveAttribute('tabindex');
    await button(page, 'Toggle note').click();
    await expect(content).toHaveAttribute('tabindex', '0');

    // Ceasing to scroll must not drop the focus it holds.
    await content.focus();
    await page.setViewportSize({ width: 800, height: 1000 });
    await page.waitForTimeout(200);
    await expect(content).toBeFocused();
    await pressTab(page);
    await expect(content).not.toHaveAttribute('tabindex');
  });

  test('adds no Tab stop to content that fits', async ({ page }) => {
    await openSide(page, 'right');
    await expect(dialog(page).locator('[tabindex="0"]:not(button)')).toHaveCount(0);
  });

  test('is just a title and a close button when given no more', async ({ page }) => {
    await openStory(page, 'overlays-drawer--title-only');
    await button(page, 'Open').click();
    await arrived(page);
    await expect(dialog(page).getByRole('button')).toHaveCount(1);
    await expectNoAxeViolations(page);
  });
});

test.describe('visual', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`is accessible when open, ${theme}`, async ({ page }) => {
      for (const story of ['long-content', 'controlled', 'nested']) {
        await openStory(page, `overlays-drawer--${story}`, { theme });
        await button(page, story === 'controlled' ? 'Edit' : 'Open').click();
        await arrived(page);
        await expectNoAxeViolations(page);
      }
    });
  }

  test.describe('forced colours', () => {
    test.use(emulate.forcedColors);
    test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

    test('keeps the edge of the drawer and the handle', async ({ page }) => {
      await openSide(page, 'bottom');
      await expect(dialog(page)).not.toHaveCSS('outline-style', 'none');
      const handle = dialog(page).locator('[aria-hidden] > span').first();
      const background = await dialog(page).evaluate(
        (popup) => getComputedStyle(popup).backgroundColor,
      );
      await expect(handle).not.toHaveCSS('background-color', background);
    });
  });

  test('mirrors inside in RTL', async ({ page }) => {
    await openSide(page, 'right', { dir: 'rtl' });
    await expect(dialog(page)).toHaveCSS('direction', 'rtl');
    const title = (await dialog(page).getByRole('heading').boundingBox())!;
    const close = (await button(page, 'Close').boundingBox())!;
    expect(close.x).toBeLessThan(title.x);
    const save = (await button(page, 'Save').boundingBox())!;
    const cancel = (await button(page, 'Cancel').boundingBox())!;
    expect(save.x).toBeLessThan(cancel.x);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('opens and closes with taps', async ({ page, browserName }) => {
    await openStory(page, 'overlays-drawer--playground');
    await button(page, 'right').tap();
    await arrived(page);
    await expectTargetSize(dialog(page).getByRole('button'));
    await button(page, 'Close').tap();
    await expect(dialog(page)).toHaveCount(0);
    await button(page, 'right').tap();
    await arrived(page);
    // In Playwright's Firefox the first emulated tap outside any Base UI dialog
    // is ignored (Modal's too), so a press outside is not checked there.
    if (browserName !== 'firefox') {
      await page.touchscreen.tap(20, 400);
      await expect(dialog(page)).toHaveCount(0);
    }
  });

  for (const side of ['right', 'left', 'bottom', 'top'] as const) {
    test(`is swiped back to its edge: ${side}`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'Playwright drags a finger in Chromium only');
      await openStory(page, 'overlays-drawer--playground', { args: { side } });
      await button(page, side).tap();
      await arrived(page);
      const box = (await dialog(page).boundingBox())!;
      const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      // Most of its size, short of leaving the screen.
      const distance = Math.min((away[side][0] ? box.width : box.height) * 0.8, 180);
      await swipe(page, from, {
        x: from.x + away[side][0] * distance,
        y: from.y + away[side][1] * distance,
      });
      await expect(dialog(page)).toHaveCount(0);
    });
  }

  test('scrolls its content without closing the sheet', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Playwright drags a finger in Chromium only');
    await openStory(page, 'overlays-drawer--long-content', { args: { side: 'bottom' } });
    await button(page, 'Open').tap();
    await arrived(page);
    const content = dialog(page).locator('[tabindex="0"]').filter({ hasText: '30.' });
    const box = (await content.boundingBox())!;
    const x = box.x + box.width / 2;
    await swipe(page, { x, y: box.y + box.height - 10 }, { x, y: box.y + 10 });
    await expect.poll(() => content.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
    await expect(dialog(page)).toBeVisible();
  });
});
