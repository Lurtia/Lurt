// What the definition of done (docs/quality.md) asks of a tooltip in a browser.
// Not here, because a tooltip is a description and nothing else: it holds no
// controls, so there is no target size, focus placement or trap; it takes no
// focus, so the focus ring is the trigger's; it submits nothing, loads nothing
// and announces nothing by itself; and it has nothing to swipe. On touch it is
// deliberately not shown (APG; its trigger carries its own name).
import type { Page } from '@playwright/test';

import {
  type AnalyzeOptions,
  emulate,
  expect,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  openStory,
  pressTab,
  recordMotion,
  settle,
  tabTo,
  test,
} from '../../../test/browser';

const playground = 'overlays-tooltip--playground';
const motion = 'overlays-tooltip--motion';
const sides = ['top', 'bottom', 'left', 'right'] as const;
const bubble = {
  popup: '[role=tooltip]',
  arrow: '[role=tooltip] > [data-side]',
  label: '[role=tooltip] > span',
};

const copy = (page: Page) => page.getByRole('button', { name: 'Copy link' });
const copyTip = (page: Page) => page.locator('#tooltip-copy-link');

async function hoverOpen(page: Page) {
  await copy(page).hover();
  await page.getByRole('tooltip').waitFor();
  await settle(page);
}

/** The middle of the bubble and of its trigger are on one vertical line. */
async function expectCentred(page: Page) {
  const middle = async (box: ReturnType<Page['getByRole']>) => {
    const rect = (await box.boundingBox())!;
    return rect.x + rect.width / 2;
  };
  expect(Math.abs((await middle(copyTip(page))) - (await middle(copy(page))))).toBeLessThan(1);
}

test('keyboard focus shows it, describes the trigger and Escape dismisses it', async ({ page }) => {
  await openStory(page, playground);
  await tabTo(page, copy(page));
  await expectFocusVisible(copy(page));
  await expect(page.getByRole('tooltip')).toHaveText('Copy link');
  await expect(copy(page)).toHaveAccessibleDescription('Copy link');

  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).toBeHidden();
  await expect(copy(page)).toBeFocused();
});

test('the pointer can rest on the bubble', async ({ page }) => {
  await openStory(page, playground);
  await hoverOpen(page);
  const from = (await copy(page).boundingBox())!;
  const to = (await page.getByRole('tooltip').boundingBox())!;
  const x = from.x + from.width / 2;
  for (let y = from.y + 2; y > to.y + 8; y -= 4) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(500);
  await expect(page.getByRole('tooltip')).toBeVisible();

  await page.mouse.move(0, 0);
  await expect(page.getByRole('tooltip')).toBeHidden();
});

test.describe('in a dialog', () => {
  const open = async (page: Page) => {
    await openStory(page, 'overlays-tooltip--in-dialog');
    await page.getByRole('button', { name: 'Open dialog' }).click();
    await settle(page);
  };

  test('Escape closes the focused tooltip first', async ({ page }) => {
    await open(page);
    await tabTo(page, copy(page));
    await expect(page.getByRole('tooltip')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tooltip')).toBeHidden();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('Escape closes the hovered tooltip first', async ({ page }) => {
    await open(page);
    await expect(copy(page)).not.toBeFocused();
    await hoverOpen(page);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tooltip')).toBeHidden();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });
});

for (const placement of sides) {
  test(`opens and closes smoothly on the ${placement}`, async ({ page }) => {
    await openStory(page, playground, { args: { placement } });
    await expectSmooth(
      await recordMotion(page, {
        targets: bubble,
        action: async () => {
          await copy(page).hover();
          await page.getByRole('tooltip').waitFor();
        },
      }),
    );
    await expectSmooth(
      await recordMotion(page, {
        targets: bubble,
        action: async () => {
          await page.mouse.move(0, 0);
          await page.getByRole('tooltip').waitFor({ state: 'hidden' });
        },
      }),
    );
  });
}

test('opens on focus and leaves on Escape and on a press smoothly', async ({ page }) => {
  await openStory(page, playground);
  const record = async (action: () => Promise<unknown>) =>
    expectSmooth(await recordMotion(page, { targets: bubble, action }));
  const shown = () => page.getByRole('tooltip').waitFor();
  const hidden = () => page.getByRole('tooltip').waitFor({ state: 'hidden' });

  await record(async () => {
    await pressTab(page);
    await shown();
  });
  await record(async () => {
    await page.keyboard.press('Escape');
    await hidden();
  });
  await copy(page).blur();
  await hoverOpen(page);
  await record(async () => {
    await copy(page).click();
    await hidden();
  });
});

test('turns back halfway without a jump', async ({ page }) => {
  await openStory(page, playground);
  await hoverOpen(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: bubble,
      slowDown: 10,
      action: async () => {
        await page.mouse.move(0, 0);
        await page.waitForTimeout(400);
        await copy(page).hover();
      },
    }),
    { allowReturn: true },
  );
  await expect(page.getByRole('tooltip')).toHaveCount(1);
});

test('survives being toggled quickly', async ({ page }) => {
  await openStory(page, playground);
  for (let index = 0; index < 8; index++) {
    await copy(page).hover();
    await page.waitForTimeout(40);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(40);
  }
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await hoverOpen(page);
  await expect(page.getByRole('tooltip')).toHaveCount(1);
  await expect(page.getByRole('tooltip')).toHaveCSS('opacity', '1');
});

test('fades away with a trigger scrolled out of view, and back', async ({ page }) => {
  await openStory(page, 'overlays-tooltip--in-scroll-area');
  await tabTo(page, copy(page));
  await page.getByRole('tooltip').waitFor();
  await settle(page);
  // The bubble follows the scroll at once, as it should: only the fade is judged.
  const scrollTo = async (top: number, opacity: string) => {
    const recording = await recordMotion(page, {
      targets: { popup: '[role=tooltip]' },
      action: async () => {
        await page.getByTestId('area').evaluate((area, value) => (area.scrollTop = value), top);
        await expect(page.getByRole('tooltip')).toHaveCSS('opacity', opacity);
      },
    });
    await expectSmooth(recording, { properties: ['opacity'] });
  };
  await scrollTo(200, '0');
  // Nothing is left in the way of what is under it.
  const box = (await page.getByRole('tooltip').boundingBox())!;
  expect(
    await page.evaluate(
      ([x, y]) => !!document.elementFromPoint(x!, y!)?.closest('.z-modal'),
      [box.x + box.width / 2, box.y + box.height / 2],
    ),
  ).toBe(false);
  await scrollTo(0, '1');
});

test('cross-fades to another style', async ({ page }) => {
  await openStory(page, playground);
  await hoverOpen(page);
  // Every colour the bubble and its arrow take on the way.
  const watch = await page.evaluateHandle(() => {
    const state = { popup: new Set<string>(), arrow: new Set<string>(), done: false };
    const tick = () => {
      const popup = document.querySelector('[role=tooltip]')!;
      state.popup.add(getComputedStyle(popup).backgroundColor);
      state.arrow.add(getComputedStyle(popup.querySelector(':scope > [data-side]')!).color);
      if (!state.done) requestAnimationFrame(tick);
    };
    tick();
    return state;
  });
  await page.evaluate((storyId) => {
    const { __STORYBOOK_ADDONS_CHANNEL__: channel } = window as unknown as {
      __STORYBOOK_ADDONS_CHANNEL__: { emit: (event: string, data: unknown) => void };
    };
    channel.emit('updateStoryArgs', { storyId, updatedArgs: { variant: 'accent' } });
  }, playground);
  await page.waitForTimeout(600);
  const steps = await watch.evaluate((state) => {
    state.done = true;
    return [state.popup.size, state.arrow.size];
  });
  for (const size of steps) expect(size, 'colours on the way').toBeGreaterThan(3);
});

test('hands over to a neighbour of its group smoothly', async ({ page }) => {
  await openStory(page, motion);
  await hoverOpen(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: { leaving: '#tooltip-copy-link', entering: '#tooltip-delete' },
      action: async () => {
        await page.getByRole('button', { name: 'Delete' }).hover();
        await page.locator('#tooltip-delete').waitFor();
      },
    }),
  );
});

const changing = {
  popup: '#tooltip-copy-link',
  arrow: '#tooltip-copy-link > [data-side]',
  label: '#tooltip-copy-link > span',
};

// The positioner follows a resizing bubble from a ResizeObserver: before the
// frame is painted, but after the recorder has sampled it. A recorded x trails
// the width by a frame, so what is painted is measured by `offCentreDuring`.
const resizing: AnalyzeOptions = { properties: ['y', 'width', 'height', 'opacity'] };

/** How far the bubble gets from the middle of its trigger in any painted frame. */
async function offCentreDuring(page: Page, action: () => Promise<unknown>) {
  const watch = await page.evaluateHandle(() => {
    const middle = (selector: string) => {
      const rect = document.querySelector(selector)!.getBoundingClientRect();
      return rect.x + rect.width / 2;
    };
    const state = { worst: 0, done: false };
    const tick = () =>
      requestAnimationFrame(() =>
        setTimeout(() => {
          const off = middle('#tooltip-copy-link') - middle('button[aria-label="Copy link"]');
          state.worst = Math.max(state.worst, Math.abs(off));
          if (!state.done) tick();
        }),
      );
    tick();
    return state;
  });
  await action();
  return watch.evaluate((state) => {
    state.done = true;
    return state.worst;
  });
}

test('eases to a longer and a shorter text', async ({ page }) => {
  await openStory(page, motion);
  await hoverOpen(page);
  for (const text of ['Link copied to the clipboard', 'Copy link']) {
    const recording = await recordMotion(page, {
      targets: changing,
      action: () => copy(page).click(),
    });
    await expectSmooth(recording, resizing);
    const widths = new Set(recording.frames.map((frame) => frame.targets.popup?.width));
    expect(widths.size, 'frames of different widths').toBeGreaterThan(5);
    await expect(copyTip(page)).toHaveText(text);
    await expectCentred(page);
  }
});

test('stays centred on its trigger while its text changes', async ({ page }) => {
  await openStory(page, motion);
  await hoverOpen(page);
  for (let press = 0; press < 2; press++) {
    const off = await offCentreDuring(page, async () => {
      await copy(page).click();
      await page.waitForTimeout(100);
      await settle(page);
    });
    expect(off).toBeLessThan(1);
  }
});

test('turns a change of text around halfway', async ({ page }) => {
  await openStory(page, motion);
  await hoverOpen(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: changing,
      slowDown: 10,
      action: async () => {
        await copy(page).click();
        await page.waitForTimeout(600);
        await copy(page).click();
      },
    }),
    { ...resizing, allowReturn: true },
  );
  await expect(copyTip(page)).toHaveText('Copy link');
});

test('turns the cross-fade of the texts around without a flash', async ({ page }) => {
  await openStory(page, motion);
  await hoverOpen(page);
  // Slow enough that no frame, however late, moves a fade far on its own.
  await page.evaluate(() =>
    document.documentElement.style.setProperty('--lurt-duration-quick', '3s'),
  );
  // The opacity of every text in the bubble, painted frame by painted frame.
  const watch = await page.evaluateHandle(() => {
    const state = { worst: 0, frames: 0, done: false };
    let before = new Map<string, number>();
    const tick = () =>
      requestAnimationFrame(() =>
        setTimeout(() => {
          const texts = [...document.querySelectorAll('#tooltip-copy-link > span > span')];
          const now = new Map(
            texts.map((text) => [text.textContent!, Number(getComputedStyle(text).opacity)]),
          );
          for (const [text, opacity] of now) {
            // A text that was not there was not visible.
            state.worst = Math.max(state.worst, Math.abs(opacity - (before.get(text) ?? 0)));
          }
          before = now;
          state.frames++;
          if (!state.done) tick();
        }),
      );
    // The text the bubble starts with is fully there.
    before = new Map([['Copy link', 1]]);
    tick();
    return state;
  });
  await copy(page).click();
  await page.waitForTimeout(1000);
  await copy(page).click();
  await page.waitForTimeout(1000);
  const { worst, frames } = await watch.evaluate((state) => {
    state.done = true;
    return state;
  });
  expect(frames).toBeGreaterThan(20);
  expect(worst).toBeLessThan(0.15);
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  for (const placement of sides) {
    test(`only fades on the ${placement}`, async ({ page }) => {
      await openStory(page, playground, { args: { placement } });
      for (const action of [
        async () => {
          await copy(page).hover();
          await page.getByRole('tooltip').waitFor();
        },
        async () => {
          await page.mouse.move(0, 0);
          await page.getByRole('tooltip').waitFor({ state: 'hidden' });
        },
      ]) {
        await expectSmooth(await recordMotion(page, { targets: bubble, action }), {
          reducedMotion: true,
        });
      }
    });
  }

  test('takes the size of a new text at once', async ({ page }) => {
    await openStory(page, motion);
    await hoverOpen(page);
    await expectSmooth(
      await recordMotion(page, { targets: changing, action: () => copy(page).click() }),
      { reducedMotion: true },
    );
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('the bubble has a boundary', async ({ page }) => {
    await openStory(page, playground);
    await hoverOpen(page);
    await expect(page.getByRole('tooltip')).toHaveCSS('border-top-style', 'solid');
    await expect(page.getByRole('tooltip')).toHaveCSS('border-top-width', '1px');
  });
});

for (const theme of ['light', 'dark'] as const) {
  for (const variant of ['inverse', 'accent']) {
    test(`an open ${variant} tooltip passes axe in the ${theme} theme`, async ({ page }) => {
      await openStory(page, playground, { theme, args: { variant } });
      await hoverOpen(page);
      await expectNoAxeViolations(page);
    });
  }
}

test('right to left keeps the physical side and the centre', async ({ page }) => {
  await openStory(page, motion, { dir: 'rtl' });
  await hoverOpen(page);
  await expect(copyTip(page)).toHaveAttribute('data-side', 'top');
  await expect(copyTip(page)).toHaveCSS('direction', 'rtl');
  await expectCentred(page);
  await copy(page).click();
  await settle(page);
  await expectCentred(page);
});

async function expectBubblesInView(page: Page, dir: 'ltr' | 'rtl') {
  await openStory(page, 'overlays-tooltip--long-content', { dir });
  const viewport = page.viewportSize()!;
  for (const name of ['Sentence', 'Word', 'Markup']) {
    await page.getByRole('button', { name }).focus();
    await page.getByRole('button', { name }).hover();
    const tip = page.getByRole('tooltip');
    await tip.waitFor();
    await settle(page);
    const rect = (await tip.boundingBox())!;
    expect(rect.x, name).toBeGreaterThanOrEqual(0);
    expect(rect.x + rect.width, name).toBeLessThanOrEqual(viewport.width);
    expect(rect.y, name).toBeGreaterThanOrEqual(0);
    // Nothing spills out of the bubble, not even a word with no break in it.
    expect(
      await tip.locator('> span').evaluate((box) => box.scrollWidth - box.clientWidth),
      name,
    ).toBeLessThanOrEqual(0);
    await expectNoHorizontalScroll(page);
    await page.mouse.move(0, 0);
    await page.getByRole('button', { name }).blur();
    await expect(tip).toBeHidden();
  }
}

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('long content stays in view', async ({ page }) => {
    await expectBubblesInView(page, 'ltr');
  });
});

test.describe('320px wide', () => {
  test.use(emulate.reflow);

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`long content stays in view, ${dir}`, async ({ page }) => {
      await expectBubblesInView(page, dir);
    });
  }
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap presses the trigger and leaves no bubble behind', async ({ page }) => {
    await openStory(page, motion);
    await page.getByRole('button', { name: 'Delete' }).tap();
    await page.waitForTimeout(900);
    await expect(page.getByRole('tooltip')).toHaveCount(0);
  });
});
