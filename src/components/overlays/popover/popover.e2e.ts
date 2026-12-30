// Popover in real browsers. It is a non-modal dialog (APG). Not covered here,
// because a person has to: what a screen reader says as it opens (NVDA and
// VoiceOver), and a real finger on a real phone. It has no form value, no loading
// state, no swipe and no arrow keys of its own, and announces no status.
//
// The panel itself takes focus when it holds no control. It draws no ring then:
// it is not a control, and it is what just appeared.
//
// A flip to the other side while the page scrolls is one step, as for every
// anchored popup: easing it would make the panel trail behind the scroll.
import type { Locator, Page } from '@playwright/test';

import {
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
  tabTo,
  test,
} from '../../../test/browser';

const playground = 'overlays-popover--playground';
const motion = 'overlays-popover--motion';

const popup = (page: Page) => page.getByRole('dialog');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** What scrolls and eases inside the panel. */
const body = (page: Page) => popup(page).locator(':scope > div:last-child');

const targets = { popup: '[role=dialog]' };
const resizing = { popup: '[role=dialog]', body: '[role=dialog] > div:last-child' };

const boxOf = async (locator: Locator) => (await locator.boundingBox())!;

const open = async (page: Page, name = 'Open') => {
  await button(page, name).click();
  await popup(page).waitFor();
};
const escape = async (page: Page) => {
  await page.keyboard.press('Escape');
  await expect(popup(page)).toHaveCount(0);
};

for (const placement of ['top', 'bottom', 'left', 'right'] as const) {
  for (const slowDown of [1, 4]) {
    test(`opens and closes smoothly on the ${placement}, slowed ${slowDown} times`, async ({
      page,
    }) => {
      await openStory(page, playground, { args: { placement } });
      for (const action of [() => open(page), () => escape(page)]) {
        await expectSmooth(await recordMotion(page, { targets, action, slowDown }));
      }
      await open(page);
      await settle(page);
      await expect(popup(page)).toHaveAttribute('data-side', placement);
    });
  }
}

test('flips before it is seen, and slides from the side it lands on', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 300 });
  await openStory(page, playground);
  await page.locator('.p-40').evaluate((element) => (element.style.padding = '8px'));
  await expectSmooth(await recordMotion(page, { targets, action: () => open(page) }));
  await expect(popup(page)).toHaveAttribute('data-side', 'bottom');
});

test('turns around halfway, again and again, without a jump', async ({ page }) => {
  await openStory(page, playground);
  const recording = await recordMotion(page, {
    targets,
    action: async () => {
      for (const pause of [250, 150, 100, 300, 120]) {
        await button(page, 'Open').click();
        await page.waitForTimeout(pause);
      }
    },
  });
  // Turning back is meant to move against the first direction.
  await expectSmooth(recording, { ignore: ['jitter', 'backward'] });
  await expect(popup(page)).toHaveCount(1);

  // Faster than it can animate: only the outcome counts.
  for (let index = 0; index < 8; index++) await button(page, 'Open').click();
  await settle(page);
  await expect(popup(page)).toHaveCount(1);
  await expect(popup(page)).toHaveCSS('opacity', '1');
});

for (const placement of ['top', 'bottom'] as const) {
  for (const slowDown of [1, 4]) {
    test(`eases to new content on the ${placement}, slowed ${slowDown} times`, async ({ page }) => {
      await openStory(page, motion, { args: { placement } });
      await open(page);
      await settle(page);
      const short = await boxOf(popup(page));

      for (const name of ['Show more', 'Show less']) {
        const recording = await recordMotion(page, {
          targets: resizing,
          slowDown,
          action: () => button(page, name).click(),
        });
        // Upwards, the recorder reads a frame before Base UI has moved the panel,
        // so where it is is checked on painted frames, below.
        await expectSmooth(
          recording,
          placement === 'top' ? { properties: ['width', 'height', 'opacity'] } : {},
        );
        // It eased: more than a step between the two heights.
        const heights = new Set(recording.frames.map((frame) => frame.targets.popup!.height));
        expect(heights.size).toBeGreaterThan(5);
        await settle(page);
        const box = await boxOf(popup(page));
        const fixed = placement === 'top' ? box.y + box.height : box.y;
        expect(fixed).toBeCloseTo(placement === 'top' ? short.y + short.height : short.y, 0);
      }
      expect((await boxOf(popup(page))).height).toBeCloseTo(short.height, 0);
      await expect(body(page)).not.toHaveAttribute('data-clipped');
    });
  }
}

test('holds its lower edge on every painted frame as it grows upwards', async ({ page }) => {
  await openStory(page, motion, { args: { placement: 'top' } });
  await open(page);
  await settle(page);
  // Read after each paint, at full speed: the recorder reads a frame before Base
  // UI has moved the panel.
  const edges = await popup(page).evaluate(async (panel) => {
    const lower = () => panel.getBoundingClientRect().bottom;
    const seen = [lower()];
    Array.from(panel.querySelectorAll('button'))
      .find((element) => element.textContent === 'Show more')!
      .click();
    for (let frame = 0; frame < 30; frame++) {
      await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
      seen.push(lower());
    }
    return seen;
  });
  expect(Math.max(...edges) - Math.min(...edges)).toBeLessThan(1.5);
});

test('turns around halfway through a change of content', async ({ page }) => {
  await openStory(page, motion, { args: { placement: 'bottom' } });
  await open(page);
  await settle(page);
  const short = await boxOf(popup(page));
  const recording = await recordMotion(page, {
    targets: resizing,
    action: async () => {
      await button(page, 'Show more').click();
      await page.waitForTimeout(300);
      await button(page, 'Show less').click();
    },
  });
  await expectSmooth(recording, { ignore: ['jitter', 'backward'] });
  expect((await boxOf(popup(page))).height).toBeCloseTo(short.height, 0);
});

for (const slowDown of [1, 4]) {
  test(`slides to its other trigger and back, slowed ${slowDown} times`, async ({ page }) => {
    await openStory(page, motion);
    await open(page);
    await settle(page);
    for (const name of ['Open here', 'Open']) {
      const recording = await recordMotion(page, {
        targets,
        slowDown,
        action: () => button(page, name).click(),
      });
      await expectSmooth(recording);
      expect(new Set(recording.frames.map((frame) => frame.targets.popup!.x)).size).toBeGreaterThan(
        5,
      );
      await expect(button(page, name)).toHaveAttribute('aria-expanded', 'true');
    }
  });
}

test('turns back halfway to its other trigger', async ({ page }) => {
  await openStory(page, motion);
  await open(page);
  await settle(page);
  const start = await boxOf(popup(page));
  const recording = await recordMotion(page, {
    targets,
    action: async () => {
      await button(page, 'Open here').click();
      await page.waitForTimeout(300);
      await button(page, 'Open').click();
    },
  });
  await expectSmooth(recording, { ignore: ['jitter', 'backward'] });
  await settle(page);
  expect((await boxOf(popup(page))).x).toBeCloseTo(start.x, 0);
});

test('slides to its other trigger first, then eases to what changed with it', async ({ page }) => {
  await openStory(page, motion, { args: { placement: 'top' } });
  await open(page);
  await settle(page);
  const recording = await recordMotion(page, {
    targets,
    action: () =>
      // Both in one commit, as with a payload for each trigger.
      page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        for (const name of ['Open here', 'Show more']) {
          buttons.find((element) => element.textContent === name)!.click();
        }
      }),
  });
  // Upwards, the recorder reads `y` a frame before Base UI has moved the panel.
  await expectSmooth(recording, { properties: ['x', 'width', 'height', 'opacity'] });
  const frames = recording.frames.map((frame) => frame.targets.popup!);
  const [first, last] = [frames[0]!, frames.at(-1)!];
  const sliding = frames.filter((frame) => Math.abs(frame.x - last.x) > 1);
  expect(sliding.length).toBeGreaterThan(5);
  for (const frame of sliding) expect(frame.height).toBeCloseTo(first.height, 0);
  expect(last.height).toBeGreaterThan(first.height + 50);
  await expect(body(page)).not.toHaveAttribute('data-clipped');
});

test('eases all the way as content outgrows the screen, and back', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await openStory(page, motion, { args: { placement: 'bottom' } });
  await page.locator('.py-70').evaluate((element) => (element.style.paddingBlock = '40px'));
  await open(page);
  await settle(page);
  const short = await boxOf(popup(page));
  // A long list that arrives late, and goes again.
  for (const add of [true, false]) {
    const recording = await recordMotion(page, {
      targets: resizing,
      action: () =>
        body(page).evaluate((element, add) => {
          if (!add) return element.querySelector('[data-long]')!.remove();
          const long = document.createElement('div');
          long.dataset.long = '';
          long.style.height = '4000px';
          element.firstElementChild!.append(long);
        }, add),
    });
    await expectSmooth(recording);
    // It scrolls where it is, on the side it was.
    await expect(popup(page)).toHaveAttribute('data-side', 'bottom');
    // Much of the easing is seen, not its first or last instant.
    const heights = new Set(recording.frames.map((frame) => frame.targets.popup!.height));
    expect(heights.size).toBeGreaterThan(20);
    await settle(page);
    if (add) await expect(body(page)).toHaveAttribute('data-scrollable');
  }
  expect((await boxOf(popup(page))).height).toBeCloseTo(short.height, 0);
  await expect(body(page)).not.toHaveAttribute('data-scrollable');
});

test('stays on its side as the content that sent it there shrinks', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await openStory(page, 'overlays-popover--long-content');
  // Too long for below the trigger, so it opens beside it.
  await button(page, 'Long list').click();
  await popup(page).waitFor();
  await settle(page);
  const side = await popup(page).getAttribute('data-side');
  expect(side).not.toBe('bottom');
  await expectSmooth(
    await recordMotion(page, {
      targets: resizing,
      action: () =>
        popup(page).evaluate((panel) => {
          const items = panel.querySelectorAll('li');
          items.forEach((item, index) => index > 2 && ((item as HTMLElement).style.display = 'none'));
        }),
    }),
  );
  await expect(popup(page)).toHaveAttribute('data-side', side!);

  // The next time, it picks again.
  await escape(page);
  await page.setViewportSize({ width: 800, height: 6000 });
  await button(page, 'Long list').click();
  await popup(page).waitFor();
  await expect(popup(page)).toHaveAttribute('data-side', 'bottom');
});

test('keeps its content as wide as the panel, however that aligns it', async ({ page }) => {
  await openStory(page, playground);
  await open(page);
  await settle(page);
  const content = () => body(page).evaluate((element) => element.firstElementChild!.clientWidth);
  const stretched = await content();
  for (const name of ['items-center', 'items-end']) {
    await popup(page).evaluate((panel, name) => panel.classList.add(name), name);
    expect(await content()).toBe(stretched);
  }
});

const fading = {
  popup: '[role=dialog]',
  entering: '[role=dialog] > div:last-child > :first-child',
  leaving: '[data-leaving]',
};

/**
 * The panel alone. What it holds starts from nothing under a copy that covers it
 * whole, so one by one each would look abrupt: their sum is what counts.
 */
const panelOnly = (recording: Awaited<ReturnType<typeof recordMotion>>) => ({
  ...recording,
  frames: recording.frames.map((frame) => ({
    ...frame,
    targets: { popup: frame.targets.popup! },
  })),
});

for (const reducedMotion of [false, true]) {
  const how = reducedMotion ? ', under reduced motion too' : '';
  for (const [change, name, title] of [
    ['a new title', 'Follow', 'Following Anna Nowak'],
    ['another trigger', 'Jan', 'Jan Lis'],
  ] as const) {
    test(`cross-fades ${change}${how}`, async ({ page }) => {
      await openStory(page, 'overlays-popover--changing', { reducedMotion });
      await open(page, 'Anna');
      await settle(page);
      const recording = await recordMotion(page, {
        targets: fading,
        action: () => button(page, name).click(),
      });
      // The two always add up to one opaque panel: nothing goes or comes at once.
      const both = recording.frames.flatMap(({ targets }) =>
        targets.leaving ? [[targets.entering!.opacity, targets.leaving.opacity] as const] : [],
      );
      expect(new Set(both.map(([entering]) => entering)).size).toBeGreaterThan(5);
      for (const [entering, leaving] of both) expect(entering + leaving).toBeCloseTo(1, 1);
      await expectSmooth(panelOnly(recording), reducedMotion ? { reducedMotion } : {});
      await expect(popup(page)).toHaveAccessibleName(title);
      await settle(page);
      await expect(page.locator('[data-leaving]')).toHaveCount(0);
      await expect(body(page)).not.toHaveAttribute('data-clipped');
    });
  }
}

test('cross-fades again from where it is when it changes again halfway', async ({ page }) => {
  await openStory(page, 'overlays-popover--changing');
  await open(page, 'Anna');
  await settle(page);
  const recording = await recordMotion(page, {
    targets: fading,
    action: async () => {
      await button(page, 'Follow').click();
      await page.waitForTimeout(200);
      await button(page, 'Follow').click();
    },
  });
  // Turning back is meant to move against the first direction.
  await expectSmooth(panelOnly(recording), { ignore: ['jitter', 'backward'] });
  await settle(page);
  await expect(page.locator('[data-leaving]')).toHaveCount(0);
  await expect(popup(page)).toHaveAccessibleName('Anna Nowak');
  await expect(body(page).locator(':scope > :first-child')).toHaveCSS('opacity', '1');
});

test('follows a scrolling page without trailing behind', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 400 });
  await openStory(page, motion, { args: { placement: 'bottom' } });
  await open(page);
  await settle(page);
  // After a move from trigger to trigger too.
  await button(page, 'Open here').click();
  await settle(page);
  const gap = async () =>
    (await boxOf(popup(page))).y - (await boxOf(button(page, 'Open here'))).y;
  const before = await gap();
  await page.mouse.wheel(0, 60);
  await page.waitForFunction(() => window.scrollY > 0);
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  expect(await gap()).toBeCloseTo(before, 0);
});

test('fades away with a trigger scrolled out of view, and back', async ({ page }) => {
  await openStory(page, 'overlays-popover--in-scroll-area');
  await open(page);
  await settle(page);
  const height = (await boxOf(popup(page))).height;
  // The panel follows the scroll at once, as it should: only the fade is judged.
  const scrollTo = async (top: number, opacity: string) => {
    const recording = await recordMotion(page, {
      targets,
      action: async () => {
        await page.getByTestId('area').evaluate((area, value) => (area.scrollTop = value), top);
        await expect(popup(page)).toHaveCSS('opacity', opacity);
      },
    });
    await expectSmooth(recording, { properties: ['opacity'] });
  };
  await scrollTo(200, '0');
  // Nothing is left in the way of what is under it.
  const box = await boxOf(popup(page));
  expect(
    await page.evaluate(
      ([x, y]) => !!document.elementFromPoint(x!, y!)?.closest('.z-modal'),
      [box.x + box.width / 2, box.y + box.height / 2],
    ),
  ).toBe(false);
  await scrollTo(0, '1');
  expect((await boxOf(popup(page))).height).toBeCloseTo(height, 0);
});

test('only fades under reduced motion', async ({ page }) => {
  await openStory(page, playground, { reducedMotion: true });
  for (const action of [() => open(page), () => escape(page)]) {
    await expectSmooth(await recordMotion(page, { targets, action }), { reducedMotion: true });
  }

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openStory(page, motion, { reducedMotion: true });
  await page.evaluate(() =>
    window.addEventListener('error', (event) => {
      (window as unknown as { failed: string }).failed = event.message;
    }),
  );
  await open(page);
  await settle(page);
  for (const name of ['Show more', 'Show less', 'Open here', 'Open']) {
    await expectSmooth(
      await recordMotion(page, { targets: resizing, action: () => button(page, name).click() }),
      { reducedMotion: true },
    );
  }
  // No "ResizeObserver loop" from setting the height.
  expect(await page.evaluate(() => (window as unknown as { failed?: string }).failed)).toBe(
    undefined,
  );
  expect(errors).toEqual([]);
});

for (const theme of ['light', 'dark'] as const) {
  test(`moves focus in, shows it, and hands it back, ${theme}`, async ({ page }) => {
    await openStory(page, 'overlays-popover--examples', { theme });
    const filter = button(page, 'Filter');
    await tabTo(page, filter);
    await expectFocusVisible(filter);
    await page.keyboard.press('Enter');
    await expect(popup(page)).toHaveAccessibleName('Filter');
    const first = page.getByRole('switch', { name: 'Show completed' });
    await expectFocusVisible(first);
    await settle(page);
    await expectNoAxeViolations(page);

    await page.keyboard.press('Escape');
    await expect(popup(page)).toHaveCount(0);
    await expectFocusVisible(filter);
    await expectFocusReturns(filter, popup(page), { open: 'Space' });
  });
}

test('keeps the Tab order: in, through, and on past the trigger', async ({ page }) => {
  await openStory(page, 'overlays-popover--examples');
  const filter = button(page, 'Filter');
  await filter.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('switch', { name: 'Show completed' })).toBeFocused();

  // Back to the trigger, which leaves the panel open, and in again.
  await pressTab(page, { shift: true });
  await expect(filter).toBeFocused();
  await expect(popup(page)).toHaveCount(1);
  await pressTab(page);
  await expect(page.getByRole('switch', { name: 'Show completed' })).toBeFocused();

  // Past the last control it goes on to what follows the trigger, and closes.
  await button(page, 'Apply').focus();
  await pressTab(page);
  await expect(button(page, 'Marek Kowal, MK')).toBeFocused();
  await expect(popup(page)).toHaveCount(0);
});

test('hands focus back from its own close button, and closes on a press outside', async ({
  page,
}) => {
  await openStory(page, 'overlays-popover--examples');
  await button(page, 'Filter').click();
  await button(page, 'Apply').click();
  await expect(popup(page)).toHaveCount(0);
  await expect(button(page, 'Filter')).toBeFocused();

  await button(page, 'Filter').click();
  await popup(page).waitFor();
  await page.mouse.click(600, 500);
  await expect(popup(page)).toHaveCount(0);
  await expect(button(page, 'Filter')).toBeFocused();
});

test('takes focus itself when it holds no control', async ({ page }) => {
  await openStory(page, playground);
  await button(page, 'Open').focus();
  await page.keyboard.press('Enter');
  await expect(popup(page)).toBeFocused();
  await escape(page);
  await expect(button(page, 'Open')).toBeFocused();
});

test('keeps focus in the panel as its controls go, and eases shut', async ({ page }) => {
  await openStory(page, 'overlays-popover--removing');
  await button(page, 'Invited').focus();
  await page.keyboard.press('Enter');
  await expect(button(page, 'Remove Anna Nowak')).toBeFocused();
  for (const name of ['Anna Nowak', 'Jan Lis', 'Marek Kowal']) {
    await button(page, `Remove ${name}`).focus();
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: resizing,
        action: () => page.keyboard.press('Enter'),
      }),
    );
    await expect(popup(page)).toBeFocused();
  }
  await expect(popup(page)).toContainText('Nobody is invited yet.');
  await escape(page);
  await expect(button(page, 'Invited')).toBeFocused();
});

test('closes before the dialog around it, on a layer above it', async ({ page }) => {
  await openStory(page, 'overlays-popover--in-modal');
  await button(page, 'Open dialog').click();
  const modal = page.getByRole('dialog', { name: 'Project settings' });
  await modal.waitFor();
  await button(page, 'Open').click();
  const inner = page.getByRole('dialog', { name: 'Popover title' });
  await inner.waitFor();
  await settle(page);
  // Nothing of the dialog is painted over it.
  await button(page, 'Apply').click({ trial: true });
  await expectNoAxeViolations(page);

  await page.keyboard.press('Escape');
  await expect(inner).toHaveCount(0);
  await expect(modal).toBeVisible();
  await expect(button(page, 'Open')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
});

// A popup portalled into a positioned element was first placed far from its
// trigger, and focusing something in it scrolled the page there.
for (const [how, opens] of [
  ['a press', (target: Locator) => target.click()],
  ['a key', (target: Locator) => target.press('Enter')],
] as const) {
  for (const [name, path, focused] of [
    ['a popover, and one inside it', ['Open', 'More'], 'Done'],
    ['a menu', ['Actions'], null],
    ['a picker', ['Assign'], null],
  ] as const) {
    test(`leaves the page where it is as ${how} opens ${name} in a container`, async ({ page }) => {
      await openStory(page, 'overlays-popover--in-container');
      await button(page, path[0]).evaluate((element) =>
        element.scrollIntoView({ block: 'center' }),
      );
      const scrolled = () => page.evaluate(() => window.scrollY);
      const before = await scrolled();
      expect(before).toBeGreaterThan(0);

      for (const label of path) {
        await opens(button(page, label));
        // Focus has moved in: what would scroll has happened.
        await expect
          .poll(() => page.evaluate(() => !!document.activeElement?.closest('.z-modal')))
          .toBe(true);
        await settle(page);
        expect(await scrolled()).toBe(before);
      }
      if (focused) await expect(button(page, focused)).toBeFocused();
    });
  }
}

for (const [name, named] of [
  ['Title only', 'Saved'],
  ['Text only', 'Text only'],
  ['Controls only', 'Controls only'],
  ['Nothing', 'Nothing'],
] as const) {
  test(`is named with ${name.toLowerCase()}`, async ({ page }) => {
    await openStory(page, 'overlays-popover--empty');
    await button(page, name).click();
    await expect(popup(page)).toHaveAccessibleName(named);
    await settle(page);
    await expectNoAxeViolations(page);
  });
}

test('keeps the arrow on the side of a panel one line high', async ({ page }) => {
  await openStory(page, 'overlays-popover--empty');
  await button(page, 'Title only').click();
  await settle(page);
  const panel = await boxOf(popup(page));
  const arrow = await boxOf(popup(page).locator(':scope > [data-side]'));
  expect(arrow.y + arrow.height / 2).toBeCloseTo(panel.y + panel.height / 2, 0);
  expect(arrow.x).toBeCloseTo(panel.x + panel.width - 1, 0);
});

/** The panel is inside the window, and no text of it sticks out sideways. */
const expectFits = async (page: Page) => {
  const panel = await boxOf(popup(page));
  const { width, height } = page.viewportSize()!;
  expect(panel.x).toBeGreaterThanOrEqual(0);
  expect(panel.y).toBeGreaterThanOrEqual(0);
  expect(panel.x + panel.width).toBeLessThanOrEqual(width);
  expect(panel.y + panel.height).toBeLessThanOrEqual(height);
  expect(await body(page).evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  await expectNoHorizontalScroll(page);
};

test('scrolls a long list inside the panel, with the keyboard too', async ({ page }) => {
  await openStory(page, 'overlays-popover--long-content');
  await button(page, 'Long list').focus();
  await page.keyboard.press('Enter');
  await popup(page).waitFor();
  await settle(page);
  await expectFits(page);
  await expect(body(page)).toBeFocused();
  await expectFocusVisible(body(page));
  await page.keyboard.press('PageDown');
  await expect.poll(() => body(page).evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expectNoAxeViolations(page);
  await escape(page);
  await expect(button(page, 'Long list')).toBeFocused();
});

test('opens at the top of long content that ends in a button', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 300 });
  await openStory(page, 'overlays-popover--long-content');
  await button(page, 'Long text').click();
  await popup(page).waitFor();
  await settle(page);
  await expectFits(page);
  expect(await body(page).evaluate((element) => element.scrollTop)).toBe(0);
  await expect(body(page)).toBeFocused();
  await pressTab(page);
  await expect(button(page, 'Done')).toBeFocused();
  await expect(button(page, 'Done')).toBeInViewport({ ratio: 1 });
});

test('fits again as the window changes', async ({ page }) => {
  await openStory(page, 'overlays-popover--long-content');
  await button(page, 'Long list').click();
  await popup(page).waitFor();
  await settle(page);
  for (const height of [400, 900]) {
    await page.setViewportSize({ width: 800, height });
    await expect.poll(async () => (await boxOf(popup(page))).height).toBeLessThan(height);
    await settle(page);
    await expectFits(page);
    await expect(body(page)).toHaveAttribute('data-scrollable');
  }
  // Room for all of it: the body is no longer a stop, and keeps no focus.
  await body(page).focus();
  await page.setViewportSize({ width: 800, height: 6000 });
  await expect(body(page)).not.toHaveAttribute('data-scrollable');
  await expect(popup(page)).toBeFocused();
});

test('mirrors in right-to-left', async ({ page }) => {
  await openStory(page, 'overlays-popover--examples', { dir: 'rtl' });
  const filter = button(page, 'Filter');
  await filter.click();
  await popup(page).waitFor();
  await settle(page);
  // `align="start"` is the right edge here.
  const panel = await boxOf(popup(page));
  const anchor = await boxOf(filter);
  expect(panel.x + panel.width).toBeCloseTo(anchor.x + anchor.width, 0);
  await expectNoAxeViolations(page);
  await expectNoHorizontalScroll(page);
  await escape(page);
  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: async () => {
        await filter.click();
        await popup(page).waitFor();
      },
    }),
  );
});

for (const [name, settings] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`fits and wraps long content, ${dir}`, async ({ page }) => {
        await openStory(page, 'overlays-popover--long-content', { dir });
        for (const trigger of ['Long text', 'Long list']) {
          await button(page, trigger).click();
          await popup(page).waitFor();
          await settle(page);
          await expectFits(page);
          await escape(page);
        }
      });
    }

    test('fits the examples', async ({ page }) => {
      await openStory(page, 'overlays-popover--examples');
      for (const trigger of ['Filter', 'Marek Kowal, MK', 'Share']) {
        await button(page, trigger).scrollIntoViewIfNeeded();
        await button(page, trigger).click();
        await popup(page).waitFor();
        await settle(page);
        const panel = await boxOf(popup(page));
        const { width } = page.viewportSize()!;
        expect(panel.x).toBeGreaterThanOrEqual(0);
        expect(panel.x + panel.width).toBeLessThanOrEqual(width);
        await expectTargetSize(popup(page).getByRole('button'));
        await page.keyboard.press('Escape');
        await expect(popup(page)).toHaveCount(0);
      }
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('opens and closes with taps, and raises no keyboard of its own', async ({ page }) => {
    await openStory(page, 'overlays-popover--examples');
    await button(page, 'Share').tap();
    await expect(popup(page)).toBeVisible();
    // The panel, not the field in it.
    await expect(popup(page)).toBeFocused();
    await expectTargetSize(popup(page).getByRole('button'));
    await settle(page);
    await button(page, 'Share').tap();
    await expect(popup(page)).toHaveCount(0);

    await button(page, 'Share').tap();
    await popup(page).waitFor();
    await settle(page);
    await page.touchscreen.tap(380, 700);
    await expect(popup(page)).toHaveCount(0);
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('keeps the edge of the panel and its arrow', async ({ page }) => {
    await openStory(page, playground);
    await open(page);
    await settle(page);
    await expect(popup(page)).toHaveCSS('outline-style', 'solid');
    await expect(popup(page)).not.toHaveCSS('outline-width', '0px');
    // Forced to a system colour, so it stands out from the page behind it.
    const [arrow, page_] = await page.evaluate(() => [
      getComputedStyle(document.querySelector('[role=dialog] svg')!).color,
      getComputedStyle(document.body).backgroundColor,
    ]);
    expect(arrow).not.toBe(page_);
  });

  test('shows focus on a panel that scrolls', async ({ page }) => {
    await openStory(page, 'overlays-popover--long-content');
    await button(page, 'Long list').focus();
    await page.keyboard.press('Enter');
    await popup(page).waitFor();
    await settle(page);
    await expectFocusVisible(body(page));
  });
});
