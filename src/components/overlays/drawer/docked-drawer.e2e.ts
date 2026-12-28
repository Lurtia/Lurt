// DockedDrawer in real browsers. It is a navigation landmark, not a popup: Tab
// moves through its items and it takes no arrow keys. Its mode is a prop, so
// there is no controlled or uncontrolled state to cover, and it has no swipe.
import type { Page } from '@playwright/test';

import {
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
} from '../../../test/browser';

const item = (n: number) => `nav li:nth-child(${n}) > [data-rail-item]`;
const label = (n: number) => `${item(n)} > span:nth-child(2) > span`;

const hovered = { item: item(2), label: label(2) };
const toggled = {
  nav: 'nav',
  item: item(2),
  label: label(2),
  active: item(1),
  brand: 'nav > div:first-child > span:nth-child(2) > span',
  account: 'nav > div:last-child > span:nth-child(2) > span',
};

const nav = (page: Page) => page.getByRole('navigation');
const projects = (page: Page) => page.getByRole('button', { name: 'Projects' });
const toggle = (page: Page) => page.getByRole('button', { name: 'Toggle navigation' });
const away = (page: Page) => page.mouse.move(600, 400);
const width = async (page: Page, selector: string) =>
  (await page.locator(selector).boundingBox())!.width;

test.describe('motion', () => {
  test('turns into a rail and back', async ({ page }) => {
    await openStory(page, 'overlays-docked-drawer--toggle');
    for (const end of [68, 240]) {
      await expectSmooth(
        await recordMotion(page, { targets: toggled, action: () => toggle(page).click() }),
      );
      expect(await width(page, 'nav')).toBeCloseTo(end, 0);
    }
  });

  test('turns back halfway without a jump', async ({ page }) => {
    await openStory(page, 'overlays-docked-drawer--toggle');
    await expectSmooth(
      await recordMotion(page, {
        targets: toggled,
        action: async () => {
          await toggle(page).click();
          await page.waitForTimeout(300);
          await toggle(page).click();
        },
      }),
      { ignore: ['jitter', 'backward'] },
    );
    expect(await width(page, 'nav')).toBeCloseTo(240, 0);
  });

  test('opens and closes the label of a hovered rail item', async ({ page }) => {
    await openStory(page, 'overlays-docked-drawer--playground');
    await expectSmooth(
      await recordMotion(page, { targets: hovered, action: () => projects(page).hover() }),
    );
    expect(await width(page, item(2))).toBeGreaterThan(100);
    await expectSmooth(
      await recordMotion(page, { targets: hovered, action: () => away(page) }),
    );
    expect(await width(page, item(2))).toBeCloseTo(44, 0);
  });

  test('turns the label around when the pointer leaves halfway', async ({ page }) => {
    await openStory(page, 'overlays-docked-drawer--playground');
    await expectSmooth(
      await recordMotion(page, {
        targets: hovered,
        action: async () => {
          await projects(page).hover();
          await page.waitForTimeout(350);
          await away(page);
          await page.waitForTimeout(150);
          await projects(page).hover();
        },
      }),
      { ignore: ['jitter', 'backward'] },
    );
    expect(await width(page, item(2))).toBeGreaterThan(100);
  });

  for (const reducedMotion of [false, true]) {
    const name = reducedMotion ? ', fading only under reduced motion' : '';
    test(`folds items in and out${name}`, async ({ page }) => {
      await openStory(page, 'overlays-docked-drawer--changing-items', { reducedMotion });
      const targets = { added: 'nav li:has(+ li):nth-child(2)', account: 'nav > .motion-fade' };
      // Without motion the items below move at once; the one that joins only fades.
      const options = { reducedMotion };
      for (const name of ['Toggle team', 'Toggle team', 'Toggle account', 'Toggle account']) {
        const target = name === 'Toggle team' ? 'added' : 'account';
        await expectSmooth(
          await recordMotion(page, {
            targets: { [target]: targets[target] },
            action: () => page.getByRole('button', { name }).click(),
          }),
          options,
        );
      }
      await expect(nav(page).getByRole('listitem')).toHaveCount(2);
    });
  }

  test('keeps a closing rail label off the page', async ({ page }) => {
    await openStory(page, 'overlays-docked-drawer--playground');
    const fill = await nav(page).evaluate((node) => getComputedStyle(node).backgroundColor);
    await projects(page).hover();
    await settle(page);
    await away(page);
    // Its fill stays opaque, on top, for as long as the label takes to close.
    await expect(projects(page)).toHaveCSS('transition-duration', /^0\.24s/);
    await settle(page);
    await expect(projects(page)).toHaveCSS('background-color', fill);
    await expect(projects(page)).toHaveCSS('z-index', '0');
  });

  test('only fades under reduced motion', async ({ page }) => {
    await openStory(page, 'overlays-docked-drawer--toggle', { reducedMotion: true });
    for (let step = 0; step < 2; step++) {
      await expectSmooth(
        await recordMotion(page, { targets: toggled, action: () => toggle(page).click() }),
        { reducedMotion: true },
      );
    }
    await openStory(page, 'overlays-docked-drawer--playground', { reducedMotion: true });
    for (const action of [() => projects(page).hover(), () => away(page)]) {
      await expectSmooth(await recordMotion(page, { targets: hovered, action }), {
        reducedMotion: true,
      });
    }
  });

  test('fades a label out at its full width under reduced motion', async ({ page }) => {
    await openStory(page, 'overlays-docked-drawer--playground', { reducedMotion: true });
    await projects(page).hover();
    await settle(page);
    const full = await width(page, label(2));
    const recording = await recordMotion(page, { targets: hovered, action: () => away(page) });
    const fading = recording.frames
      .map((frame) => frame.targets.label!)
      .filter((sample) => sample.opacity > 0.05);
    expect(fading.length).toBeGreaterThan(5);
    for (const sample of fading) expect(sample.width).toBeCloseTo(full, 0);
    expect(await width(page, label(2))).toBeCloseTo(0, 0);
  });
});

test.describe('keyboard and pointer', () => {
  test('shows each label as the keyboard reaches it', async ({ page }) => {
    await openStory(page, 'overlays-docked-drawer--playground');
    await tabTo(page, projects(page));
    await expectFocusVisible(projects(page));
    await expect.poll(() => width(page, label(2))).toBeGreaterThan(50);
    await expect.poll(() => width(page, label(1))).toBeCloseTo(0, 0);
    await pressTab(page);
    await expectFocusVisible(page.getByRole('button', { name: 'Team' }));
    await expect.poll(() => width(page, label(2))).toBeCloseTo(0, 0);
  });

  test('puts a label away on Escape until the pointer or focus moves', async ({ page }) => {
    await openStory(page, 'overlays-docked-drawer--playground');
    await projects(page).hover();
    await expect.poll(() => width(page, item(2))).toBeGreaterThan(100);
    await page.keyboard.press('Escape');
    await expect.poll(() => width(page, item(2))).toBeCloseTo(44, 0);
    await away(page);
    await projects(page).hover();
    await expect.poll(() => width(page, item(2))).toBeGreaterThan(100);
    await away(page);

    await tabTo(page, projects(page));
    await page.keyboard.press('Escape');
    await expect.poll(() => width(page, item(2))).toBeCloseTo(44, 0);
    await expect(projects(page)).toBeFocused();
    // The ring itself, 4px out: the screenshots alone can differ by other things.
    await expect(projects(page)).toHaveCSS('box-shadow', /0px 0px 0px 4px/);
    await expectFocusVisible(projects(page));
    // Also with the pointer on it.
    await projects(page).hover();
    await expect(projects(page)).toHaveCSS('box-shadow', /0px 0px 0px 4px/);
  });

  test('treats a link item like a button', async ({ page }) => {
    await openStory(page, 'overlays-docked-drawer--links');
    const link = page.getByRole('link', { name: /^Projects/ });
    await link.hover();
    await expect.poll(() => width(page, item(2))).toBeGreaterThan(100);
    // A label longer than the drawer is wide is clipped there.
    await settle(page);
    expect(await width(page, item(2))).toBeCloseTo(240, 0);
    await link.click();
    await expect(page).toHaveURL(/#projects$/);
  });

  test('does nothing with a disabled item, link or button', async ({ page }) => {
    await openStory(page, 'overlays-docked-drawer--links');
    const link = page.getByRole('link', { name: 'Team' });
    await expect(link).toHaveAttribute('aria-disabled', 'true');
    await link.hover({ force: true });
    await settle(page);
    expect(await width(page, item(3))).toBeCloseTo(44, 0);
    await link.click({ force: true });
    await link.press('Enter');
    await settle(page);
    expect(page.url()).not.toContain('#team');
    await expect(page.getByRole('button', { name: 'Alerts' })).toBeDisabled();
  });
});

test.describe('layout', () => {
  test.describe('200% zoom', () => {
    test.use(emulate.zoom200);

    for (const mode of ['expanded', 'rail'] as const) {
      test(`cuts no item off: ${mode}`, async ({ page }) => {
        await openStory(page, 'overlays-docked-drawer--playground', { args: { mode } });
        // Shorter than its items: it grows rather than spill them over the page.
        await nav(page).evaluate((element) => {
          element.parentElement!.style.height = '200px';
        });
        await settle(page);
        const box = (await nav(page).boundingBox())!;
        const settings = (await page.getByRole('button', { name: 'Settings' }).boundingBox())!;
        const account = (await nav(page).locator('> div:last-child').boundingBox())!;
        expect(account.y).toBeGreaterThanOrEqual(settings.y + settings.height);
        expect(box.y + box.height).toBeGreaterThanOrEqual(account.y + account.height);
        await expectNoHorizontalScroll(page);
      });
    }
  });

  test.describe('320px', () => {
    test.use(emulate.reflow);

    test('fits, a long label included', async ({ page }) => {
      await openStory(page, 'overlays-docked-drawer--links', { args: { mode: 'expanded' } });
      await expectNoHorizontalScroll(page);
      await openStory(page, 'overlays-docked-drawer--links');
      await page.getByRole('link', { name: /^Projects/ }).hover();
      await settle(page);
      await expectNoHorizontalScroll(page);
    });
  });

  test('mirrors in RTL, where a rail label opens towards the page', async ({ page }) => {
    await openStory(page, 'overlays-docked-drawer--playground', { dir: 'rtl' });
    const box = (await nav(page).boundingBox())!;
    await projects(page).hover();
    await settle(page);
    const open = (await projects(page).boundingBox())!;
    expect(open.x).toBeLessThan(box.x);
    expect(open.x + open.width).toBeCloseTo(box.x + box.width - 12, 0);
    const icon = (await projects(page).locator('svg').boundingBox())!;
    const text = (await page.locator(label(2)).boundingBox())!;
    expect(text.x).toBeLessThan(icon.x);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('visual', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`is accessible with a label open, ${theme}`, async ({ page }) => {
      await openStory(page, 'overlays-docked-drawer--playground', { theme });
      await projects(page).hover();
      await expectNoAxeViolations(page);
    });
  }

  test.describe('forced colours', () => {
    test.use(emulate.forcedColors);
    test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

    test('keeps its edge and marks the current page', async ({ page }) => {
      await openStory(page, 'overlays-docked-drawer--playground');
      await expect(nav(page)).toHaveCSS('outline-style', 'solid');
      const fill = (name: string) =>
        page
          .getByRole('button', { name })
          .evaluate((element) => getComputedStyle(element).backgroundColor);
      expect(await fill('Home')).not.toBe(await fill('Projects'));
      const home = page.getByRole('button', { name: 'Home' });
      await expectOutlineOnFocusAlone(home, () => tabTo(page, home));
      await expectFocusVisible(home);
    });
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('works with taps', async ({ page }) => {
    await openStory(page, 'overlays-docked-drawer--playground');
    await expectTargetSize(nav(page).getByRole('button'));
    await projects(page).tap();
    await expect(projects(page)).toHaveAttribute('aria-current', 'page');
  });
});
