// HoverCard in real browsers. APG has no pattern for it: it is a preview for the
// eyes, and what it holds is reachable through its link. So it has no role, a
// finger follows the link, and Tab goes on past the link rather than into the
// card. Not covered here, because a person has to: what a screen reader makes of
// it, and a real finger on a real phone. It holds no form value, has no disabled
// state, no swipe and no arrow keys.
//
// A flip to the other side while the page scrolls is one step, as for every
// anchored popup: easing it would make the card trail behind the scroll.
import type { Locator, Page } from '@playwright/test';

import {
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
  type Recording,
} from '../../../test/browser';

const playground = 'overlays-hovercard--playground';
const motion = 'overlays-hovercard--motion';

/** The card: it has no role. */
const card = (page: Page) => page.locator('.z-modal > .motion-pop');
/** What scrolls and eases inside it. */
const body = (page: Page) => card(page).locator(':scope > div:last-child');
const link = (page: Page, name = 'Anna Kowalska') =>
  page.getByRole('link', { name, exact: true });

const targets = { card: '.z-modal > .motion-pop' };
const resizing = { ...targets, body: '.z-modal > .motion-pop > div:last-child' };
const fading = {
  ...targets,
  entering: '.z-modal > .motion-pop > div:last-child > :first-child',
  leaving: '[data-leaving]',
};

const boxOf = async (locator: Locator) => (await locator.boundingBox())!;

const open = async (page: Page, name?: string) => {
  await link(page, name).hover();
  await card(page).waitFor();
};
/** The pointer goes to a corner, and the card after it. */
const leave = async (page: Page) => {
  await page.mouse.move(2, 2);
  await expect(card(page)).toHaveCount(0);
};

/** Presses a button of the story without moving the pointer off the link. */
const toggle = (page: Page, name: string) =>
  page
    .getByRole('button', { name: `Toggle ${name}`, exact: true })
    .evaluate((button: HTMLElement) => button.click());

/**
 * The card alone. What it holds starts from nothing under a copy that covers it
 * whole, so one by one each would look abrupt: their sum is what counts.
 */
const cardOnly = (recording: Recording) => ({
  ...recording,
  frames: recording.frames.map((frame) => ({
    ...frame,
    targets: { card: frame.targets.card! },
  })),
});

/** The two layers of a cross-fade always add up to one opaque card. */
const expectCrossFade = (recording: Recording) => {
  const both = recording.frames.flatMap(({ targets }) =>
    targets.leaving ? [[targets.entering!.opacity, targets.leaving.opacity] as const] : [],
  );
  expect(new Set(both.map(([entering]) => entering)).size).toBeGreaterThan(5);
  for (const [entering, leaving] of both) expect(entering + leaving).toBeCloseTo(1, 1);
};

for (const placement of ['top', 'bottom'] as const) {
  for (const slowDown of [1, 4]) {
    test(`opens and closes smoothly on the ${placement}, slowed ${slowDown} times`, async ({
      page,
    }) => {
      await openStory(page, playground, { args: { placement } });
      for (const action of [() => open(page), () => leave(page)]) {
        await expectSmooth(await recordMotion(page, { targets, action, slowDown }));
      }
      await open(page);
      await settle(page);
      await expect(card(page)).toHaveAttribute('data-side', placement);
      // The design's 8px between the link and the tip of the arrow.
      const [panel, anchor] = [await boxOf(card(page)), await boxOf(link(page))];
      const gap =
        placement === 'top'
          ? anchor.y - (panel.y + panel.height)
          : panel.y - (anchor.y + anchor.height);
      expect(gap).toBeCloseTo(15, 0);
      expect(panel.width).toBeCloseTo(300, 0);
    });
  }
}

test('flips before it is seen', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 500 });
  await openStory(page, playground);
  await page.locator('.py-80').evaluate((element) => (element.style.paddingBlock = '40px'));
  await expectSmooth(await recordMotion(page, { targets, action: () => open(page) }));
  await expect(card(page)).toHaveAttribute('data-side', 'bottom');
});

test('waits for the pointer to rest, and lets it cross to the card', async ({ page }) => {
  await openStory(page, playground);
  await link(page).hover();
  await page.waitForTimeout(200);
  await expect(card(page)).toHaveCount(0);
  await card(page).waitFor();
  await settle(page);
  // Over the gap and onto the button, longer than the delay of closing.
  await page.getByRole('button', { name: 'Follow' }).hover();
  await page.waitForTimeout(600);
  await expect(card(page)).toBeVisible();
  await leave(page);
});

test('turns around halfway, again and again, without a jump', async ({ page }) => {
  await openStory(page, motion);
  await open(page, 'Anna');
  await settle(page);
  const recording = await recordMotion(page, {
    targets,
    action: async () => {
      for (const pause of [150, 100, 60, 200, 80, 300]) {
        await toggle(page, 'card');
        await page.waitForTimeout(pause);
      }
    },
  });
  // Turning back is meant to move against the first direction.
  await expectSmooth(recording, { ignore: ['jitter', 'backward'] });
  await settle(page);
  await expect(card(page)).toHaveCSS('opacity', '1');

  // Faster than it can animate: only the outcome counts.
  for (let index = 0; index < 9; index++) await toggle(page, 'card');
  await expect(card(page)).toHaveCount(0);
});

for (const placement of ['top', 'bottom'] as const) {
  for (const slowDown of [1, 4]) {
    test(`cross-fades to what has loaded on the ${placement}, slowed ${slowDown} times`, async ({
      page,
    }) => {
      await openStory(page, motion, { args: { placement } });
      // Room above for the card.
      if (placement === 'top') {
        await page.locator('.pt-10').evaluate((element) => (element.style.paddingTop = '300px'));
      }
      await open(page, 'Anna');
      await settle(page);
      // To the skeletons and back.
      for (let time = 0; time < 2; time++) {
        const recording = await recordMotion(page, {
          targets: fading,
          slowDown,
          action: () => toggle(page, 'loading'),
        });
        expectCrossFade(recording);
        // Upwards, the recorder reads `y` before Base UI has moved the card.
        await expectSmooth(cardOnly(recording), { properties: ['width', 'height', 'opacity'] });
        await settle(page);
        await expect(page.locator('[data-leaving]')).toHaveCount(0);
        await expect(body(page)).not.toHaveAttribute('data-clipped');
      }
    });
  }
}

test('eases all the way to a taller content, and back', async ({ page }) => {
  await openStory(page, motion);
  await open(page, 'Anna');
  await settle(page);
  const short = await boxOf(card(page));
  for (const add of [true, false]) {
    const recording = await recordMotion(page, {
      targets: resizing,
      action: () => toggle(page, 'details'),
    });
    await expectSmooth(recording);
    const heights = new Set(recording.frames.map((frame) => frame.targets.card!.height));
    expect(heights.size).toBeGreaterThan(5);
    await settle(page);
    const box = await boxOf(card(page));
    expect(box.y).toBeCloseTo(short.y, 0);
    expect(box.height > short.height + 30).toBe(add);
  }
});

test('turns back halfway through a change of content', async ({ page }) => {
  await openStory(page, motion);
  await open(page, 'Anna');
  await settle(page);
  const short = await boxOf(card(page));
  const recording = await recordMotion(page, {
    targets: fading,
    action: async () => {
      await toggle(page, 'loading');
      await page.waitForTimeout(200);
      await toggle(page, 'loading');
    },
  });
  await expectSmooth(cardOnly(recording), { ignore: ['jitter', 'backward'] });
  await settle(page);
  await expect(page.locator('[data-leaving]')).toHaveCount(0);
  await expect(body(page).locator(':scope > :first-child')).toHaveCSS('opacity', '1');
  expect((await boxOf(card(page))).height).toBeCloseTo(short.height, 0);
});

test('keeps the pulse of a skeleton where it was as it leaves', async ({ page }) => {
  await openStory(page, motion);
  await open(page, 'Anna');
  await settle(page);
  await toggle(page, 'loading');
  await settle(page);
  // Half faded, a quarter into the loop.
  await page.waitForTimeout(700);
  const [before, after] = await page.evaluate(async () => {
    const opacity = (selector: string) =>
      Number(getComputedStyle(document.querySelector(selector)!).opacity);
    const was = opacity('.motion-pop [data-shape]');
    Array.from(document.querySelectorAll('button'))
      .find((button) => button.textContent === 'Toggle loading')!
      .click();
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
    return [was, opacity('[data-leaving] [data-shape]')] as const;
  });
  expect(before).toBeLessThan(0.95);
  expect(Math.abs(after - before)).toBeLessThan(0.1);
});

for (const slowDown of [1, 4]) {
  test(`moves to its other link and back, slowed ${slowDown} times`, async ({ page }) => {
    await openStory(page, motion);
    await open(page, 'Anna');
    await settle(page);
    for (const name of ['Jan', 'Anna']) {
      const recording = await recordMotion(page, {
        targets: fading,
        slowDown,
        action: async () => {
          await link(page, name).hover();
          await expect(card(page)).toContainText(`@${name.toLowerCase()}`);
        },
      });
      expectCrossFade(recording);
      await expectSmooth(cardOnly(recording));
      expect(new Set(recording.frames.map((frame) => frame.targets.card!.x)).size).toBeGreaterThan(
        5,
      );
      await expect(link(page, name)).toHaveAttribute('data-popup-open', '');
      await settle(page);
    }
  });
}

test('turns back halfway to its other link', async ({ page }) => {
  await openStory(page, motion);
  await open(page, 'Anna');
  await settle(page);
  const start = await boxOf(card(page));
  const recording = await recordMotion(page, {
    targets: fading,
    action: async () => {
      await link(page, 'Jan').hover();
      await page.waitForTimeout(350);
      await link(page, 'Anna').hover();
      await expect(card(page)).toContainText('@anna');
    },
  });
  await expectSmooth(cardOnly(recording), { ignore: ['jitter', 'backward'] });
  await settle(page);
  expect((await boxOf(card(page))).x).toBeCloseTo(start.x, 0);
});

test('follows a scrolling page without trailing behind', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 400 });
  await openStory(page, motion);
  await link(page, 'Anna').focus();
  await card(page).waitFor();
  await link(page, 'Jan').focus();
  await expect(card(page)).toContainText('@jan');
  await settle(page);
  const gap = async () => (await boxOf(card(page))).y - (await boxOf(link(page, 'Jan'))).y;
  const before = await gap();
  await page.mouse.wheel(0, 60);
  await page.waitForFunction(() => window.scrollY > 0);
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  expect(await gap()).toBeCloseTo(before, 0);
});

test('fades away with a link scrolled out of view, and back', async ({ page }) => {
  await openStory(page, 'overlays-hovercard--in-scroll-area');
  await tabTo(page, link(page));
  await card(page).waitFor();
  await settle(page);
  // The card follows the scroll at once, as it should: only the fade is judged.
  const scrollTo = async (top: number, opacity: string) => {
    const recording = await recordMotion(page, {
      targets,
      action: async () => {
        await page.getByTestId('area').evaluate((area, value) => (area.scrollTop = value), top);
        await expect(card(page)).toHaveCSS('opacity', opacity);
      },
    });
    await expectSmooth(recording, { properties: ['opacity'] });
  };
  await scrollTo(250, '0');
  await expect(page.locator('.z-modal')).toHaveCSS('pointer-events', 'none');
  await scrollTo(0, '1');
});

test('only fades under reduced motion', async ({ page }) => {
  await openStory(page, playground, { reducedMotion: true });
  for (const action of [() => open(page), () => leave(page)]) {
    await expectSmooth(await recordMotion(page, { targets, action }), { reducedMotion: true });
  }

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openStory(page, motion, { reducedMotion: true });
  await open(page, 'Anna');
  await settle(page);
  for (const name of ['loading', 'loading', 'details', 'details']) {
    await expectSmooth(
      cardOnly(
        await recordMotion(page, { targets: fading, action: () => toggle(page, name) }),
      ),
      { reducedMotion: true },
    );
    await settle(page);
  }
  await expectSmooth(
    cardOnly(
      await recordMotion(page, {
        targets: fading,
        action: async () => {
          await link(page, 'Jan').hover();
          await expect(card(page)).toContainText('@jan');
        },
      }),
    ),
    { reducedMotion: true },
  );
  expect(errors).toEqual([]);
});

for (const theme of ['light', 'dark'] as const) {
  test(`opens for the keyboard, shows focus and is accessible, ${theme}`, async ({ page }) => {
    await openStory(page, playground, { theme });
    await tabTo(page, link(page));
    await expectFocusVisible(link(page));
    await card(page).waitFor();
    await settle(page);
    await expectNoAxeViolations(page);
    await page.keyboard.press('Escape');
    await expect(card(page)).toHaveCount(0);
    await expect(link(page)).toBeFocused();
    // It does not come back by itself.
    await page.waitForTimeout(900);
    await expect(card(page)).toHaveCount(0);
  });

  test(`has accessible cards of every type, ${theme}`, async ({ page }) => {
    await openStory(page, 'overlays-hovercard--all-states', { theme });
    await expect(card(page)).toHaveCount(8);
    await settle(page);
    await expectNoAxeViolations(page);
  });
}

test('closes as the keyboard leaves the link for the next one', async ({ page }) => {
  await openStory(page, motion);
  await link(page, 'Anna').focus();
  await card(page).waitFor();
  await pressTab(page);
  await expect(link(page, 'Jan')).toBeFocused();
  await expect(card(page)).toContainText('@jan');
  await pressTab(page, { shift: true });
  await expect(link(page, 'Anna')).toBeFocused();
});

for (const how of ['Escape', 'leaving'] as const) {
  test(`gives focus back to the link when it closes around it, by ${how}`, async ({ page }) => {
    await openStory(page, playground);
    await open(page);
    await settle(page);
    const follow = page.getByRole('button', { name: 'Follow' });
    await follow.click();
    await follow.focus();
    if (how === 'Escape') await page.keyboard.press('Escape');
    else await page.mouse.move(2, 2);
    await expect(card(page)).toHaveCount(0);
    await expect(link(page)).toBeFocused();
    await page.waitForTimeout(900);
    await expect(card(page)).toHaveCount(0);
  });
}

test('follows the link on a press, the card gone', async ({ page }) => {
  await openStory(page, playground);
  await open(page);
  await settle(page);
  await link(page).click();
  await expect(page).toHaveURL(/#profile$/);
});

test('closes before the dialog around it, on a layer above it', async ({ page }) => {
  await openStory(page, 'overlays-hovercard--in-modal');
  await page.getByRole('button', { name: 'Open dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Project settings' });
  await dialog.waitFor();
  await settle(page);
  await open(page);
  await settle(page);
  // Nothing of the dialog is painted over it.
  await page.getByRole('button', { name: 'Follow' }).click({ trial: true });
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
  await expect(dialog).toBeVisible();

  // With focus in the card, a press in which closes neither.
  await page.mouse.move(2, 2);
  await open(page);
  await settle(page);
  const follow = page.getByRole('button', { name: 'Follow' });
  await follow.click();
  await follow.focus();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
  await expect(link(page)).toBeFocused();
  await expect(dialog).toBeVisible();

  // And with focus on the link.
  await pressTab(page);
  await pressTab(page, { shift: true });
  await card(page).waitFor();
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

/** The card is inside the window, and no text of it sticks out sideways. */
const expectFits = async (page: Page) => {
  const panel = await boxOf(card(page));
  const { width, height } = page.viewportSize()!;
  expect(panel.x).toBeGreaterThanOrEqual(0);
  expect(panel.y).toBeGreaterThanOrEqual(0);
  expect(panel.x + panel.width).toBeLessThanOrEqual(width);
  expect(panel.y + panel.height).toBeLessThanOrEqual(height);
  expect(await body(page).evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  await expectNoHorizontalScroll(page);
};

for (const [name, settings] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`fits long content, ${dir}`, async ({ page }) => {
        await openStory(page, 'overlays-hovercard--long-content', { dir });
        await link(page, 'Long text').focus();
        await card(page).waitFor();
        await settle(page);
        await expectFits(page);
        await expect(body(page)).toHaveAttribute('data-scrollable');
      });
    }
  });
}

test('mirrors in right-to-left', async ({ page }) => {
  await openStory(page, playground, { dir: 'rtl', args: { align: 'start' } });
  await expectSmooth(await recordMotion(page, { targets, action: () => open(page) }));
  await settle(page);
  // `start` is the right edge here.
  const [panel, anchor] = [await boxOf(card(page)), await boxOf(link(page))];
  expect(panel.x + panel.width).toBeCloseTo(anchor.x + anchor.width, 0);
  const avatar = await boxOf(card(page).getByText('AK'));
  const follow = await boxOf(card(page).getByRole('button', { name: 'Follow' }));
  expect(avatar.x).toBeGreaterThan(follow.x);
  await expectNoAxeViolations(page);
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('follows the link with a tap, and opens nothing', async ({ page }) => {
    await openStory(page, playground);
    await link(page).tap();
    await expect(page).toHaveURL(/#profile$/);
    await page.waitForTimeout(900);
    await expect(card(page)).toHaveCount(0);
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('keeps the edge of the card, its arrow, its bar and focus', async ({ page }) => {
    await openStory(page, playground);
    await tabTo(page, link(page));
    await expectFocusVisible(link(page));
    await card(page).waitFor();
    await settle(page);
    await expect(card(page)).toHaveCSS('outline-style', 'solid');
    await expect(card(page)).not.toHaveCSS('outline-width', '0px');
    const [arrow, background] = await page.evaluate(() => [
      getComputedStyle(document.querySelector('.motion-pop svg')!).color,
      getComputedStyle(document.body).backgroundColor,
    ]);
    expect(arrow).not.toBe(background);
  });
});
