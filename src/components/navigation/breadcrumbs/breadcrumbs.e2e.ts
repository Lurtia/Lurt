// What the definition of done (docs/quality.md) asks of breadcrumbs in a browser.
// Not here, because a trail is a row of links: there is no popup, so no focus
// trap, return or Escape; no composite widget, so each crumb is a Tab stop and
// arrows do nothing (APG); it submits nothing, loads nothing and announces
// nothing; there is nothing to swipe and no state of its own to control.
import type { Page } from '@playwright/test';

import {
  checkStoriesA11y,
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
  tabSequence,
  tabTo,
  test,
} from '../../../test/browser';

const playground = 'navigation-breadcrumbs--playground';
const changing = 'navigation-breadcrumbs--changing-path';
const long = 'navigation-breadcrumbs--long-content';
const root = '#storybook-root';

const trail = (page: Page) => page.getByRole('navigation', { name: 'Breadcrumb' });
const crumb = (page: Page, name: string) => page.locator(`[data-crumb="${name}"]`);
/** The buttons of the ChangingPath story, outside the trail. */
const go = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/**
 * Presses one without waiting for it to hold still, as `click()` would while the
 * trail above it changes size, and without moving focus, as a shortcut would.
 */
const press = (page: Page, name: string) =>
  go(page, name).evaluate((button: HTMLButtonElement) => button.click());

const names = ['Home', 'Projects', 'Lurt', 'Settings', 'Members', 'Atlas', 'Roadmap', 'Acme', 'Workspaces'];

/** The trail, what follows it, and every crumb and separator there could be. */
const targets = {
  trail: `${root} nav > div`,
  after: `${root} nav + div`,
  ...Object.fromEntries(names.map((name) => [name, `${root} [data-crumb="${name}"]`])),
  ...Object.fromEntries(
    names.map((name) => [`before ${name}`, `${root} li:has([data-crumb="${name}"]) > div > span`]),
  ),
};

/** A recording of one path change. Crumbs that take no part in it are left out. */
async function record(page: Page, action: () => Promise<unknown>, slowDown?: number) {
  const recording = await recordMotion(page, { targets, action, slowDown });
  const used = new Set(
    Object.keys(targets).filter(
      (name) => recording.settled[name] || recording.frames.some((frame) => frame.targets[name]),
    ),
  );
  const keep = <T>(all: Record<string, T>) =>
    Object.fromEntries(Object.entries(all).filter(([name]) => used.has(name)));
  return {
    ...recording,
    settled: keep(recording.settled),
    frames: recording.frames.map((frame) => ({ ...frame, targets: keep(frame.targets) })),
  };
}

/** Each of these, from the trail of the one before. */
const journey = [
  'Members',
  'Settings',
  'Another project',
  'Members',
  'Another workspace',
  'Settings',
  'Above home',
  'Shortcut',
  'Settings',
  'Home',
  'Nowhere',
  'Settings',
  // A label changing width, in the middle of the trail and at its end.
  'Rename Lurt',
  'Rename Lurt',
  'Another workspace',
  'Rename Lurt',
  'Rename Lurt',
];

/** Nothing of the change is left behind: no extra crumbs, styles or animations. */
async function expectAtRest(page: Page, path: string[]) {
  await settle(page);
  await expect(trail(page).locator('li')).toHaveCount(path.length);
  await expect(trail(page).locator('[data-crumb]')).toHaveText(path);
  await expect(trail(page).locator('li > div > span')).toHaveCount(Math.max(path.length - 1, 0));
  const left = await trail(page).evaluate((nav) => ({
    animations: nav.getAnimations({ subtree: true }).length,
    styled: nav.querySelectorAll('[style]').length,
  }));
  expect(left).toEqual({ animations: 0, styled: 0 });
}

test('Tab reaches each link in order and Enter follows it', async ({ page }) => {
  await openStory(page, changing);
  await tabTo(page, crumb(page, 'Home'));
  await expectFocusVisible(crumb(page, 'Home'));
  // The current page is not a link, so the next stop is outside the trail.
  expect(await tabSequence(page, 2)).toEqual(['a "Projects"', 'button "Rename Lurt"']);
  await pressTab(page, { shift: true });
  await expect(crumb(page, 'Projects')).toBeFocused();

  await page.keyboard.press('Enter');
  await expectAtRest(page, ['Home', 'Projects']);
  // The crumb that became the current page keeps the focus.
  await expect(crumb(page, 'Projects')).toBeFocused();
  await expect(crumb(page, 'Projects')).toHaveAttribute('aria-current', 'page');
  await pressTab(page, { shift: true });
  await expect(crumb(page, 'Home')).toBeFocused();
});

test('a focused crumb that goes away leaves focus on the current one', async ({ page }) => {
  await openStory(page, changing);
  await go(page, 'Members').click();
  await settle(page);
  await crumb(page, 'Settings').focus();
  await press(page, 'Settings');
  await settle(page);
  await expect(crumb(page, 'Settings')).toBeFocused();
  await crumb(page, 'Lurt').focus();
  await press(page, 'Home');
  await expectAtRest(page, ['Home']);
  await expect(crumb(page, 'Home')).toBeFocused();
});

test('the colours of a crumb that becomes current ease over', async ({ page }) => {
  await openStory(page, changing);
  // Long enough to still be running however late it is looked at.
  await page.evaluate(() =>
    document.documentElement.style.setProperty('--lurt-duration-quick', '5s'),
  );
  await crumb(page, 'Projects').click();
  const properties = await crumb(page, 'Projects').evaluate((element) =>
    element.getAnimations().map((animation) => (animation as CSSTransition).transitionProperty),
  );
  expect(properties).toContain('background-color');
});

test('nothing animates on arrival', async ({ page }) => {
  await openStory(page, playground);
  const moving = await trail(page).evaluate((nav) =>
    nav
      .getAnimations({ subtree: true })
      .map((animation) => (animation as CSSTransition).transitionProperty ?? 'script')
      .filter((property) => ['opacity', 'translate', 'script'].includes(property)),
  );
  expect(moving).toEqual([]);
});

for (const [name, viewport] of [
  ['wide', { width: 1000, height: 600 }],
  ['320px wide', emulate.reflow.viewport],
] as const) {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`every change of path is smooth, ${name}, ${dir}`, async ({ page }) => {
      test.setTimeout(240_000);
      await page.setViewportSize(viewport);
      await openStory(page, changing, { dir });
      for (const next of journey) {
        await test.step(next, async () => {
          await expectSmooth(await record(page, () => go(page, next).click()));
        });
      }
      await expectNoHorizontalScroll(page);
    });
  }
}

test('turns back halfway without a jump', async ({ page }) => {
  await openStory(page, changing);
  await go(page, 'Settings').click();
  // A crumb that was arriving leaves again, and leaving ones come back.
  for (const [there, back, viewport] of [
    ['Members', 'Settings', { width: 1000, height: 600 }],
    ['Home', 'Settings', { width: 1000, height: 600 }],
    ['Members', 'Settings', emulate.reflow.viewport],
    ['Home', 'Settings', emulate.reflow.viewport],
  ] as const) {
    await test.step(`${there} and back at ${viewport.width}px`, async () => {
      await page.setViewportSize(viewport);
      await settle(page);
      const recording = await record(
        page,
        async () => {
          await press(page, there);
          await page.waitForTimeout(500);
          await press(page, back);
        },
        10,
      );
      await expectSmooth(recording, { allowReturn: true });
    });
  }
  await expectAtRest(page, ['Home', 'Projects', 'Lurt', 'Settings']);
});

test('survives being changed quickly', async ({ page }) => {
  await openStory(page, changing);
  const path = ['Home', 'Projects', 'Lurt', 'Settings', 'Members'];
  for (let index = 0; index < 6; index++) {
    for (const next of ['Members', 'Home', 'Another workspace', 'Nowhere', 'Above home']) {
      await press(page, next);
      await page.waitForTimeout(30);
    }
  }
  await press(page, 'Members');
  await expectAtRest(page, path);
});

/** The layers of a crumb's label: the one shown, and one still fading out. */
const label = (page: Page, name: string) => crumb(page, name).locator('[data-crumb-label] > span > span');

test('a label that changes cross-fades, and its pill follows', async ({ page }) => {
  await openStory(page, changing);
  const layer = `${root} [data-crumb="Lurt"] [data-crumb-label] > span > span`;
  for (const [width, slowDown] of [
    [1000, 4],
    // Narrow enough for the long name to take two lines.
    [190, 4],
  ] as const) {
    await page.setViewportSize({ width, height: 600 });
    // The long name arrives, then goes again.
    for (let index = 0; index < 2; index++) {
      await settle(page);
      const recording = await recordMotion(page, {
        slowDown,
        targets: {
          old: `${layer}[inert]`,
          pill: `${root} [data-crumb="Lurt"]`,
          trail: `${root} nav > div`,
          after: `${root} nav + div`,
        },
        action: () => press(page, 'Rename Lurt'),
      });
      const faded = recording.frames
        .map((frame) => frame.targets.old?.opacity)
        .filter((opacity) => opacity !== undefined);
      expect(faded.filter((opacity) => opacity > 0.1 && opacity < 0.9).length).toBeGreaterThan(2);
      // The old label comes and goes inside the pill, which is what must hold still.
      const smooth = recording.frames.map(({ targets: { old: _, ...rest }, ...frame }) => ({
        ...frame,
        targets: rest,
      }));
      const { old: _, ...settled } = recording.settled;
      await expectSmooth({ ...recording, frames: smooth, settled });
      await expect(label(page, 'Lurt')).toHaveCount(1);
    }
  }
});

test('a title and icon that arrive open up their room', async ({ page }) => {
  await openStory(page, 'navigation-breadcrumbs--late-content');
  // Empty at first, it takes no room beyond the pill's padding.
  const width = async () => (await crumb(page, 'project').boundingBox())!.width;
  expect(await width()).toBeCloseTo(24, 0);
  for (let index = 0; index < 2; index++) {
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: {
          pill: `${root} [data-crumb="project"]`,
          trail: `${root} nav > div`,
          next: `${root} li:last-child > div > :last-child`,
        },
        action: () => press(page, 'Load'),
      }),
    );
  }
  await settle(page);
  expect(await width()).toBeCloseTo(24, 0);
});

test('buttons ease their colours when one becomes the current page', async ({ page }) => {
  await openStory(page, 'navigation-breadcrumbs--buttons');
  await page.evaluate(() =>
    document.documentElement.style.setProperty('--lurt-duration-quick', '5s'),
  );
  const easing = () =>
    crumb(page, 'Projects').evaluate((element) =>
      element.getAnimations().map((animation) => (animation as CSSTransition).transitionProperty),
    );
  // A button, then text: another element.
  await crumb(page, 'Projects').click();
  await expect(crumb(page, 'Projects')).toHaveJSProperty('tagName', 'A');
  expect(await easing()).toContain('background-color');
  // And back to a button.
  await press(page, 'Deeper');
  await expect(crumb(page, 'Projects')).toHaveJSProperty('tagName', 'BUTTON');
  expect(await easing()).toContain('background-color');
});

test('a trail inside something scaled keeps its crumbs where they are', async ({ page }) => {
  await openStory(page, changing);
  // As a dialog that is still growing in, or a scaled preview.
  await page.locator(root).evaluate((element) => {
    element.style.transform = 'scale(0.8)';
    element.style.transformOrigin = '0 0';
  });
  await press(page, 'Settings');
  await settle(page);
  await expectSmooth(await record(page, () => press(page, 'Home')));
});

test('a trail shown together with another path does not move', async ({ page }) => {
  await openStory(page, changing);
  // Not by role: a hidden landmark has none.
  const nav = page.locator(`${root} nav`);
  await nav.evaluate((element) => (element.style.display = 'none'));
  // Long enough for the trail to have seen that it is not there.
  await page.waitForTimeout(100);
  await nav.evaluate((element) => {
    element.style.display = '';
    const buttons = Array.from(document.querySelectorAll('button'));
    buttons.find((button) => button.textContent === 'Settings')!.click();
  });
  const moving = await nav.evaluate((element) =>
    element
      .getAnimations({ subtree: true })
      .filter((animation) => !('transitionProperty' in animation)),
  );
  expect(moving).toHaveLength(0);
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('an emptied trail holds its size while it fades', async ({ page }) => {
    await openStory(page, changing);
    await page.evaluate(() =>
      document.documentElement.style.setProperty('--lurt-duration-quick', '5s'),
    );
    const box = trail(page).locator('> div');
    const size = await box.boundingBox();
    await press(page, 'Nowhere');
    const now = (await box.boundingBox())!;
    expect(now.width).toBeCloseTo(size!.width, 0);
    expect(now.height).toBeCloseTo(size!.height, 0);
  });

  test('only fades', async ({ page }) => {
    test.setTimeout(240_000);
    await openStory(page, changing);
    for (const next of journey) {
      await test.step(next, async () => {
        await expectSmooth(await record(page, () => go(page, next).click()), {
          reducedMotion: true,
        });
      });
    }
  });
});

test('every story passes axe in both themes', async ({ page }) => {
  await checkStoriesA11y(page, 'Navigation/Breadcrumbs');
});

for (const theme of ['light', 'dark'] as const) {
  test(`hovered and focused crumbs keep their contrast in the ${theme} theme`, async ({ page }) => {
    await openStory(page, 'navigation-breadcrumbs--examples', { theme });
    await page.getByRole('link', { name: 'Projects' }).hover();
    await expectNoAxeViolations(page);
    const link = page.getByRole('link', { name: 'Team' });
    await tabTo(page, link);
    await expectFocusVisible(link);
  });
}

test('crumbs are big enough to hit', async ({ page }) => {
  await openStory(page, 'navigation-breadcrumbs--few-crumbs');
  await expectTargetSize(page.getByRole('link'));
  await openStory(page, long);
  await expectTargetSize(page.getByRole('link'));
});

test('right to left runs the trail and its arrows the other way', async ({ page }) => {
  await openStory(page, playground, { dir: 'rtl' });
  const x = async (name: string) => (await page.getByText(name).boundingBox())!.x;
  expect(await x('Home')).toBeGreaterThan(await x('Team'));
  expect(await x('Team')).toBeGreaterThan(await x('Members'));
  await expect(trail(page).locator('svg.lucide-chevron-right').first()).toHaveCSS('scale', '-1 1');
});

/** Every crumb is inside the window, and nothing spills out of a pill. */
async function expectWrapped(page: Page, dir: 'ltr' | 'rtl') {
  await openStory(page, long, { dir });
  await expectNoHorizontalScroll(page);
  const width = page.viewportSize()!.width;
  for (const pill of await trail(page).locator('li > div > :last-child').all()) {
    const box = (await pill.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(
      await pill.evaluate((element) => element.scrollWidth - element.clientWidth),
    ).toBeLessThanOrEqual(0);
  }
  expect((await trail(page).boundingBox())!.height).toBeGreaterThan(40);
}

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('wraps long content', async ({ page }) => {
    await expectWrapped(page, 'ltr');
  });
});

test.describe('320px wide', () => {
  test.use(emulate.reflow);

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`wraps long content, ${dir}`, async ({ page }) => {
      await expectWrapped(page, dir);
    });
  }
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap follows a crumb', async ({ page }) => {
    await openStory(page, changing);
    await crumb(page, 'Home').tap();
    await expectAtRest(page, ['Home']);
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('the current page and the trail stay marked', async ({ page }) => {
    await openStory(page, playground);
    const background = (name: string) =>
      trail(page)
        .locator('li > div > :last-child', { hasText: name })
        .evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(await background('Members')).not.toBe(await background('Team'));
    await expect(trail(page).locator('> div')).toHaveCSS('outline-style', 'solid');
    await expect(trail(page).locator('> div')).toHaveCSS('outline-width', '1px');
  });

  test('focus on the current page stands off its fill', async ({ page }) => {
    await openStory(page, changing);
    await tabTo(page, crumb(page, 'Projects'));
    await page.keyboard.press('Enter');
    await expect(crumb(page, 'Projects')).toBeFocused();
    await expect(crumb(page, 'Projects')).toHaveCSS('outline-style', 'solid');
    await expect(crumb(page, 'Projects')).toHaveCSS('outline-width', '2px');
    await expect(crumb(page, 'Projects')).toHaveCSS('outline-offset', '2px');
  });
});
