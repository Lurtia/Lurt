import type { Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusReturns,
  expectOneEdge,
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

const pill = (page: Page, emoji: string) =>
  page.locator('[data-slot=reaction]', { hasText: emoji });
const add = (page: Page) => page.getByRole('button', { name: 'Add reaction' });
const emoji = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

// The reactions by their place in the row. The button that adds one is named by
// itself: a new reaction takes its place.
const item = (index: number) => `[role=group] > [data-tag-item]:nth-of-type(${index})`;
const targets = {
  first: item(1),
  second: item(2),
  third: item(3),
  add: '[data-slot=reaction-add]',
  below: '[data-testid=below]',
};

async function smooth(page: Page, action: () => Promise<unknown>, options?: AnalyzeOptions) {
  await expectSmooth(await recordMotion(page, { targets, action }), options);
}

test.beforeEach(async ({ page }) => {
  await openStory(page, 'data-reactions--playground');
  await settle(page);
});

test('a press changes the colour and the count smoothly', async ({ page }) => {
  await smooth(page, () => pill(page, '🎉').click());
  await expect(pill(page, '🎉')).toHaveAccessibleName('🎉 2: Alan and You');
  await settle(page);
  await smooth(page, () => pill(page, '🎉').click());
  await expect(pill(page, '🎉')).toHaveAttribute('aria-pressed', 'false');
});

test('a wider count pushes the row along rather than jumping it', async ({ page }) => {
  const width = async () => (await pill(page, '👀').boundingBox())!.width;
  const before = await width();
  await smooth(page, () => pill(page, '👀').click());
  await settle(page);
  expect(await width()).toBeGreaterThan(before + 4);
});

test('a new reaction fades in and the button moves along', async ({ page }) => {
  await add(page).click();
  await settle(page);
  await smooth(page, () => emoji(page, 'rocket').click());
  await expect(pill(page, '🚀')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a reaction nobody is left on fades out and the rest close up', async ({ page }) => {
  await add(page).click();
  await emoji(page, 'rocket').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await settle(page);
  await smooth(page, () => pill(page, '🚀').click());
  await expect(pill(page, '🚀')).toHaveCount(0);
});

test('a row that wraps glides', async ({ page }) => {
  await openStory(page, 'data-reactions--narrow');
  await settle(page);
  const below = async () => (await page.getByTestId('below').boundingBox())!.y;
  const before = await below();
  await add(page).click();
  await settle(page);
  await emoji(page, 'rocket').click();
  // Sampled after the row's own frame callback, which `recordMotion` runs ahead of.
  const points = await page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const seen: number[] = [];
        const tick = () => {
          seen.push(document.querySelector('[data-testid=below]')!.getBoundingClientRect().y);
          if (seen.length < 40) requestAnimationFrame(tick);
          else resolve(seen);
        };
        setTimeout(() => requestAnimationFrame(tick));
      }),
  );
  await settle(page);
  const moved = (await below()) - before;
  expect(moved).toBeGreaterThan(20);
  points.reduce((last, y) => {
    expect(Math.abs(y - last)).toBeLessThan(moved / 2);
    return y;
  });
});

test('names who reacted in a tooltip', async ({ page }) => {
  await pill(page, '👍').hover();
  await expect(page.getByText('Ada, Grace, and You')).toBeVisible();
});

test('works by keyboard, and focus moves on from a removed reaction', async ({ page }) => {
  await add(page).focus();
  await expectFocusReturns(add(page), page.getByRole('dialog'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await page.keyboard.type('rocket');
  await page.keyboard.press('Enter');
  await expect(add(page)).toBeFocused();
  await settle(page);
  await pressTab(page, { shift: true });
  await expect(pill(page, '🚀')).toBeFocused();
  await expectFocusVisible(pill(page, '🚀'));
  await page.keyboard.press('Space');
  await expect(pill(page, '🚀')).toHaveCount(0);
  await expect(add(page)).toBeFocused();
});

test('is accessible, at rest, hovered and with the picker open', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await openStory(page, 'data-reactions--states', { theme });
    await expectNoAxeViolations(page);
    await openStory(page, 'data-reactions--playground', { theme });
    for (const each of ['👍', '🎉']) {
      await pill(page, each).hover();
      await settle(page);
      await expectNoAxeViolations(page);
    }
    await add(page).click();
    await settle(page);
    await expectNoAxeViolations(page);
  }
  await openStory(page, 'data-reactions--playground');
  await expectTargetSize(page.getByRole('button'));
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('nothing moves or grows', async ({ page }) => {
    await smooth(page, () => pill(page, '👀').click(), { reducedMotion: true });
    await add(page).click();
    await settle(page);
    await smooth(page, () => emoji(page, 'rocket').click(), { reducedMotion: true });
  });
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('fits, also right to left', async ({ page }) => {
    await openStory(page, 'data-reactions--playground', { dir: 'rtl' });
    await expectNoHorizontalScroll(page);
  });
});

test.describe('a narrow screen', () => {
  test.use(emulate.reflow);

  test('fits, with its picker', async ({ page }) => {
    await add(page).click();
    await settle(page);
    await expectNoHorizontalScroll(page);
    await expect(emoji(page, 'rocket')).toBeInViewport({ ratio: 1 });
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('works with taps', async ({ page }) => {
    await pill(page, '🎉').tap();
    await expect(pill(page, '🎉')).toHaveAttribute('aria-pressed', 'true');
    await add(page).tap();
    await emoji(page, 'rocket').tap();
    await expect(pill(page, '🚀')).toBeVisible();
  });

  test('a long press names who reacted, without reacting', async ({ page, browserName }) => {
    const reaction = pill(page, '👍');
    const pressed = (await reaction.getAttribute('aria-pressed'))!;
    const names = page.getByRole('tooltip');
    const box = (await reaction.boundingBox())!;
    const finger = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    // A real finger in Chromium, with what the browser makes of one that rests;
    // elsewhere the events it sends.
    const session = browserName === 'chromium' ? await page.context().newCDPSession(page) : null;
    const down = () =>
      session
        ? session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] })
        : reaction.dispatchEvent('pointerdown', { pointerType: 'touch', isPrimary: true });
    const up = async () => {
      if (session) {
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        return;
      }
      await reaction.dispatchEvent('pointerup', { pointerType: 'touch', isPrimary: true });
      await reaction.dispatchEvent('click', { detail: 1 });
    };

    await expectSmooth(
      await recordMotion(page, {
        targets: { names: '[role=tooltip]' },
        action: async () => {
          await down();
          await names.waitFor();
        },
      }),
    );
    await up();
    await settle(page);
    await expect(names).toHaveText('Ada, Grace, and You');
    await expect(reaction).toHaveAttribute('aria-pressed', pressed);

    // The next press anywhere puts the names away.
    await expectSmooth(
      await recordMotion(page, {
        targets: { names: '[role=tooltip]' },
        action: async () => {
          await page.getByTestId('below').tap();
          await names.waitFor({ state: 'detached' });
        },
      }),
    );
    // A tap still reacts.
    await reaction.tap();
    await expect(reaction).not.toHaveAttribute('aria-pressed', pressed);
    await expect(names).toHaveCount(0);
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);

  test('marks the own reaction and the focus', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours');
    await openStory(page, 'data-reactions--playground', { forcedColors: true });
    const background = (name: string) =>
      pill(page, name).evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(await background('👍')).not.toBe(await background('🎉'));
    await tabTo(page, pill(page, '👍'));
    await expectFocusVisible(pill(page, '👍'));
  });

  test('a pill shows one edge at rest, not a ring', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colours');
    await openStory(page, 'data-reactions--playground', { forcedColors: true });
    for (const control of [pill(page, '🎉'), page.locator('[data-slot=reaction-add]')]) {
      await expectOneEdge(control, () => tabTo(page, control));
    }
  });
});
