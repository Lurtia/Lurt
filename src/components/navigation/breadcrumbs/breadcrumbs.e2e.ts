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

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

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
});
