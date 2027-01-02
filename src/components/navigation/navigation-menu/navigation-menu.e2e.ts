// NavigationMenu in real browsers. It is a set of disclosures with links (APG
// "Disclosure navigation menu"), not a `menu`: Tab reaches every part, and the
// arrows are a shortcut on top. Not covered here, because a person has to: what a
// screen reader says as a panel opens (NVDA and VoiceOver), and a real finger on
// a real phone. It has no form value, no loading state and no swipe.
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

const playground = 'navigation-navigationmenu--playground';
const motion = 'navigation-navigationmenu--motion';

const trigger = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const popup = (page: Page) => page.locator('.motion-navigation-popup');
const panel = (page: Page, type: string) => page.locator(`[data-variant=${type}]`);

const targets = { popup: '.motion-navigation-popup' };

const open = async (page: Page, name = 'Products') => {
  await trigger(page, name).click();
  await popup(page).waitFor();
};
const boxOf = async (locator: Locator) => (await locator.boundingBox())!;

/** Moves the pointer the way a hand does: through what lies between. */
const moveTo = async (page: Page, locator: Locator) => {
  const box = await boxOf(locator);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 });
};

/** Moves to a trigger and clicks it, to switch from another panel. */
const choose = async (page: Page, name: string) => {
  await moveTo(page, trigger(page, name));
  await trigger(page, name).click();
};

const close = async (page: Page) => {
  await page.keyboard.press('Escape');
  await expect(popup(page)).toHaveCount(0);
};

for (const slowDown of [1, 4]) {
  test(`opens and closes smoothly, slowed ${slowDown} times`, async ({ page }) => {
    await openStory(page, playground);
    for (const action of [() => open(page), () => close(page)]) {
      await expectSmooth(await recordMotion(page, { targets, action, slowDown }));
    }
  });

  test(`glides and resizes to another panel and back, slowed ${slowDown} times`, async ({
    page,
  }) => {
    await openStory(page, playground);
    await open(page);
    await settle(page);
    for (const [name, type] of [
      ['Resources', 'featured'],
      ['Products', 'grid'],
      ['Solutions', 'list'],
    ] as const) {
      const recording = await recordMotion(page, {
        targets: { ...targets, content: `[data-variant=${type}]` },
        slowDown,
        action: async () => {
          await choose(page, name);
          await panel(page, type).waitFor();
        },
      });
      await expectSmooth(recording);
      // It moved and resized over several frames, not in one.
      const places = new Set(recording.frames.map((frame) => frame.targets.popup!.x));
      expect(places.size).toBeGreaterThan(5);
    }
  });
}

test('lays the panel out as designed, under its trigger', async ({ page }) => {
  await openStory(page, playground);
  for (const [name, type, width] of [
    ['Products', 'grid', 548],
    ['Resources', 'featured', 504],
    ['Solutions', 'list', 280],
  ] as const) {
    await choose(page, name);
    await panel(page, type).waitFor();
    await settle(page);
    const at = await boxOf(trigger(page, name));
    const box = await boxOf(popup(page));
    expect(box.width).toBe(width);
    expect(box.height).toBe(192);
    expect(box.x).toBeCloseTo(at.x - 36, 0);
    expect(box.y).toBeCloseTo(at.y + at.height + 18, 0);
    const link = await boxOf(panel(page, type).getByRole('link', { name: /^Components/ }));
    expect([link.width, link.height]).toEqual([264, 56]);
  }
});

test('turns around halfway, again and again, without a jump', async ({ page }) => {
  await openStory(page, playground);
  await open(page);
  await settle(page);
  const recording = await recordMotion(page, {
    targets,
    action: async () => {
      for (const [name, pause] of [
        ['Resources', 150],
        ['Products', 100],
        ['Solutions', 250],
        ['Resources', 90],
        ['Products', 300],
      ] as const) {
        await moveTo(page, trigger(page, name));
        await page.waitForTimeout(pause);
      }
    },
  });
  // Turning back is meant to move against the first direction.
  await expectSmooth(recording, { ignore: ['jitter', 'backward', 'overshoot'] });
  await settle(page);
  await expect(panel(page, 'grid')).toHaveCSS('opacity', '1');
  await expect(page.locator('[data-variant]')).toHaveCount(1);
  expect((await boxOf(popup(page))).width).toBe(548);
});

test('opens again while it is still closing', async ({ page }) => {
  await openStory(page, playground);
  await open(page);
  await settle(page);
  const recording = await recordMotion(page, {
    targets,
    action: async () => {
      for (const pause of [60, 200, 40, 200]) {
        await trigger(page, 'Products').press('Enter');
        await page.waitForTimeout(pause);
      }
    },
  });
  await expectSmooth(recording, { ignore: ['jitter', 'backward'] });
  await settle(page);
  await expect(popup(page)).toHaveCSS('opacity', '1');
  expect((await boxOf(popup(page))).height).toBe(192);
});

for (const slowDown of [1, 4]) {
  test(`eases to links that join and leave, slowed ${slowDown} times`, async ({ page }) => {
    await openStory(page, motion);
    await open(page);
    await settle(page);
    for (const name of ['Show more', 'Show less']) {
      const recording = await recordMotion(page, {
        targets,
        slowDown,
        action: () => page.getByRole('button', { name }).click(),
      });
      await expectSmooth(recording);
      const heights = new Set(recording.frames.map((frame) => frame.targets.popup!.height));
      expect(heights.size).toBeGreaterThan(5);
    }
  });
}

test('folds a link away, and no link vanishes at once', async ({ page }) => {
  await openStory(page, motion);
  await open(page);
  await page.getByRole('button', { name: 'Show more' }).click();
  await settle(page);
  // The last of the five, which "Show less" takes away.
  const recording = await recordMotion(page, {
    targets: { ...targets, row: '[data-variant=list] li:nth-child(5)' },
    action: () => page.getByRole('button', { name: 'Show less' }).click(),
  });
  await expectSmooth(recording, { ignore: ['abrupt-exit', 'missing', 'jump'] });
  const heights = recording.frames.map((frame) => frame.targets.popup!.height);
  expect(new Set(heights).size).toBeGreaterThan(5);
  await expect(popup(page).getByRole('link')).toHaveCount(2);
});

test('follows the pointer, and a click keeps what the pointer just brought up', async ({
  page,
}) => {
  await openStory(page, playground);
  await moveTo(page, trigger(page, 'Products'));
  await expect(trigger(page, 'Products')).toHaveAttribute('aria-expanded', 'true');
  await moveTo(page, trigger(page, 'Resources'));
  await expect(trigger(page, 'Resources')).toHaveAttribute('aria-expanded', 'true');
  await page.mouse.down();
  await page.mouse.up();
  await settle(page);
  await expect(trigger(page, 'Resources')).toHaveAttribute('aria-expanded', 'true');
  // Down into the panel, across the gap, and it stays.
  await moveTo(page, panel(page, 'featured').getByRole('link', { name: 'Templates' }));
  await page.waitForTimeout(300);
  await expect(popup(page)).toHaveCount(1);
  // Away, and it goes.
  await page.mouse.move(900, 500, { steps: 12 });
  await expect(popup(page)).toHaveCount(0);
});

test('a click on the open trigger, or outside, closes it', async ({ page }) => {
  await openStory(page, playground);
  await open(page);
  await page.waitForTimeout(600);
  await trigger(page, 'Products').click();
  await expect(popup(page)).toHaveCount(0);
  await open(page);
  await page.mouse.click(900, 500);
  await expect(popup(page)).toHaveCount(0);
});

test('following a link closes the panel', async ({ page }) => {
  await openStory(page, playground);
  await open(page);
  await popup(page).getByRole('link', { name: 'Icons' }).click();
  await expect(popup(page)).toHaveCount(0);
});

test('works with the keyboard', async ({ page, browserName }) => {
  await openStory(page, playground);
  const products = trigger(page, 'Products');
  await tabTo(page, products);
  await expectFocusVisible(products);
  await page.keyboard.press('ArrowRight');
  await expect(trigger(page, 'Resources')).toBeFocused();
  await page.keyboard.press('ArrowLeft');

  await page.keyboard.press('Enter');
  await expect(popup(page)).toHaveCount(1);
  // Tab goes into the panel, link by link.
  await pressTab(page);
  const first = popup(page).getByRole('link', { name: /^Components/ });
  await expect(first).toBeFocused();
  await expectFocusVisible(first);
  await pressTab(page);
  await expect(popup(page).getByRole('link', { name: 'Templates' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(popup(page).getByRole('link', { name: 'Icons' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(popup(page)).toHaveCount(0);
  await expect(products).toBeFocused();

  // And past the last link, on to the next trigger.
  await page.keyboard.press('Enter');
  await expect(popup(page)).toHaveCount(1);
  for (let index = 0; index < 7; index++) await pressTab(page);
  await expect(trigger(page, 'Resources')).toBeFocused();
  // Back into the panel: it follows its trigger in the reading order.
  await pressTab(page, { shift: true });
  await expect(popup(page).getByRole('link', { name: 'Changelog' })).toBeFocused();

  if (browserName === 'chromium') await expectFocusReturns(products, popup(page));
});

test('the down arrow opens a panel', async ({ page }) => {
  await openStory(page, playground);
  await tabTo(page, trigger(page, 'Products'));
  await page.keyboard.press('ArrowDown');
  await expect(popup(page)).toHaveCount(1);
});

test('shows focus on the card and on a link in the bar', async ({ page }) => {
  await openStory(page, playground);
  const pricing = page.getByRole('link', { name: 'Pricing' });
  await tabTo(page, pricing);
  await expectFocusVisible(pricing);
  await tabTo(page, trigger(page, 'Resources'));
  await page.keyboard.press('Enter');
  await popup(page).waitFor();
  await pressTab(page);
  const card = popup(page).getByRole('link', { name: 'What is new' });
  await expect(card).toBeFocused();
  await expectFocusVisible(card);
});

for (const theme of ['light', 'dark'] as const) {
  test(`has no accessibility violations when open, ${theme}`, async ({ page }) => {
    await openStory(page, playground, { theme });
    for (const [name, type] of [
      ['Products', 'grid'],
      ['Resources', 'featured'],
    ] as const) {
      await choose(page, name);
      await panel(page, type).waitFor();
      await settle(page);
      await expectNoAxeViolations(page);
    }
    await openStory(page, 'navigation-navigationmenu--current-page', { theme });
    await popup(page).waitFor();
    await settle(page);
    await expectNoAxeViolations(page);
  });
}

test('has targets that are large enough', async ({ page }) => {
  await openStory(page, playground);
  await expectTargetSize(page.locator('nav button, nav li > a'));
  await open(page);
  await settle(page);
  await expectTargetSize(popup(page).getByRole('link'));
});

test('mirrors in right-to-left', async ({ page }) => {
  await openStory(page, playground, { dir: 'rtl' });
  await open(page);
  await settle(page);
  const at = await boxOf(trigger(page, 'Products'));
  const box = await boxOf(popup(page));
  expect(box.x + box.width).toBeCloseTo(at.x + at.width + 36, 0);
  const first = await boxOf(popup(page).getByRole('link', { name: /^Components/ }));
  const second = await boxOf(popup(page).getByRole('link', { name: 'Themes' }));
  expect(first.x).toBeGreaterThan(second.x);

  for (const [name, type] of [
    ['Resources', 'featured'],
    ['Products', 'grid'],
  ] as const) {
    await expectSmooth(
      await recordMotion(page, {
        targets: { ...targets, content: `[data-variant=${type}]` },
        action: async () => {
          await choose(page, name);
          await panel(page, type).waitFor();
        },
      }),
    );
  }
});

test('fades away with a trigger scrolled out of view, and back', async ({ page }) => {
  await openStory(page, 'navigation-navigationmenu--in-scroll-area');
  await open(page);
  await settle(page);
  const area = page.getByTestId('area');
  // The panel follows the scroll at once, as it should: only the fade is judged.
  const scrollTo = async (top: number, opacity: string) => {
    const recording = await recordMotion(page, {
      targets,
      action: async () => {
        await area.evaluate((element, value) => (element.scrollTop = value), top);
        await expect(popup(page)).toHaveCSS('opacity', opacity);
      },
    });
    await expectSmooth(recording, { properties: ['opacity'] });
  };
  await scrollTo(200, '0');
  await expect(popup(page).locator('..')).toHaveCSS('pointer-events', 'none');
  await scrollTo(0, '1');
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);
  test('only fades', async ({ page }) => {
    await openStory(page, playground, { reducedMotion: true });
    await expectSmooth(await recordMotion(page, { targets, action: () => open(page) }), {
      reducedMotion: true,
    });
    for (const [name, type] of [
      ['Resources', 'featured'],
      ['Products', 'grid'],
    ] as const) {
      const recording = await recordMotion(page, {
        targets: { content: `[data-variant=${type}]` },
        action: async () => {
          await choose(page, name);
          await panel(page, type).waitFor();
        },
      });
      // The panel is at its new trigger at once, and only what is in it fades.
      await expectSmooth(recording, { properties: ['opacity'] });
    }
    await settle(page);
    expect((await boxOf(popup(page))).width).toBe(548);
    await expectSmooth(await recordMotion(page, { targets, action: () => close(page) }), {
      reducedMotion: true,
    });
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test('keeps focus, the current page and the panel visible', async ({ page }) => {
    await openStory(page, 'navigation-navigationmenu--current-page', { forcedColors: true });
    await popup(page).waitFor();
    await trigger(page, 'Products').click();
    await panel(page, 'list').waitFor();
    await settle(page);
    await expect(popup(page)).toHaveCSS('outline-style', 'solid');
    const background = (locator: Locator) =>
      locator.evaluate((element) => getComputedStyle(element).backgroundColor);
    // The current page is told apart by its fill, on the link and in the bar.
    const current = popup(page).getByRole('link', { name: /^Components/ });
    const other = popup(page).getByRole('link', { name: 'Templates' });
    expect(await background(current)).not.toBe(await background(other));
    expect(await background(page.getByRole('link', { name: 'Pricing' }))).not.toBe(
      await background(page.getByRole('button', { name: 'Resources' })),
    );
    await openStory(page, playground, { forcedColors: true });
    await tabTo(page, trigger(page, 'Products'));
    await expectFocusVisible(trigger(page, 'Products'));
    await page.keyboard.press('Enter');
    await popup(page).waitFor();
    await pressTab(page);
    await expectFocusVisible(popup(page).getByRole('link', { name: /^Components/ }));
  });
});

for (const [name, setting] of [
  ['200% zoom', emulate.zoom200],
  ['320px wide', emulate.reflow],
] as const) {
  test.describe(name, () => {
    test.use(setting);
    test('fits, and everything can be reached', async ({ page }) => {
      await openStory(page, playground);
      await expectNoHorizontalScroll(page);
      const view = page.viewportSize()!;
      for (const [item, type] of [
        ['Products', 'grid'],
        ['Resources', 'featured'],
      ] as const) {
        await trigger(page, item).click();
        await panel(page, type).waitFor();
        await settle(page);
        const box = await boxOf(popup(page));
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(view.width);
        expect(box.y + box.height).toBeLessThanOrEqual(view.height);
        const content = panel(page, type);
        const overflow = await content.evaluate((e) => e.scrollWidth - e.clientWidth);
        expect(overflow).toBe(0);
        const last = content.getByRole('link').last();
        await last.focus();
        await expect(last).toBeInViewport({ ratio: 0.9 });
        await page.keyboard.press('Escape');
        await expect(popup(page)).toHaveCount(0);
      }
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);
  test('opens with a tap, switches with another and closes outside', async ({ page }) => {
    await openStory(page, playground);
    await trigger(page, 'Products').tap();
    await expect(panel(page, 'grid')).toBeVisible();
    await trigger(page, 'Resources').tap();
    await expect(panel(page, 'featured')).toBeVisible();
    await expect(popup(page)).toHaveCount(1);
    await trigger(page, 'Resources').tap();
    await expect(popup(page)).toHaveCount(0);
  });
});

for (const [name, size] of [
  ['shifted off the edge of a narrow window', { width: 700, height: 600 }],
  ['on a 320px screen', { width: 320, height: 640 }],
  ['above its trigger at the bottom of the window', { width: 1280, height: 420 }],
] as const) {
  test.describe(name, () => {
    test.use({ viewport: size });
    test('opens, switches and closes smoothly', async ({ page }) => {
      await openStory(page, playground);
      if (name.startsWith('above')) {
        await page.locator('.min-h-90').evaluate((element) => (element.style.paddingTop = '300px'));
      }
      await expectSmooth(await recordMotion(page, { targets, action: () => open(page) }));
      await settle(page);
      for (const [item, type] of [
        ['Resources', 'featured'],
        ['Products', 'grid'],
      ] as const) {
        const recording = await recordMotion(page, {
          targets: { ...targets, content: `[data-variant=${type}]` },
          action: async () => {
            await choose(page, item);
            await panel(page, type).waitFor();
          },
        });
        // The panel above grows from its bottom edge; the recorder can read it
        // a frame before Base UI has moved it.
        await expectSmooth(recording, {
          properties: name.startsWith('above') ? ['width', 'height', 'opacity'] : undefined,
        });
      }
      await expectSmooth(await recordMotion(page, { targets, action: () => close(page) }));
    });
  });
}
