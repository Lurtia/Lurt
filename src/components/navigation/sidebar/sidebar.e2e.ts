import type { Locator, Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectOutlineOnFocusAlone,
  expectSmooth,
  expectTargetSize,
  openStory,
  pressTab,
  recordMotion,
  settle,
  tabTo,
  test,
  type AnalyzeOptions,
  type StoryOptions,
} from '../../../test/browser';

const playground = 'navigation-sidebar--playground';
const motion = 'navigation-sidebar--motion';
const longContent = 'navigation-sidebar--long-content';
const rail = { args: { defaultCollapsed: true } } satisfies StoryOptions;

const aside = (page: Page) => page.getByRole('complementary', { name: 'Workspace' });
const trigger = (page: Page) => page.getByRole('button', { name: 'Toggle sidebar' });
const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const item = (page: Page, name: string) => nav(page).getByRole('button', { name });
const toggle = (page: Page, what: string) =>
  page.getByRole('button', { name: `Toggle ${what}`, exact: true });
const pill = (page: Page) => nav(page).locator('> .motion-indicator');

const inItem = (id: string, what: string) => `[data-testid=${id}] ${what}`;

const targets: Record<string, string> = {
  sidebar: '[data-sidebar]',
  title: '[data-sidebar] > div:first-child > span:nth-child(2)',
  search: '[data-sidebar] > button',
  searchLabel: '[data-sidebar] > button > span:last-child',
  groupLabel: '[data-sidebar] .motion-fold',
  pill: '[data-sidebar] nav > .motion-indicator',
  inbox: '[data-testid=inbox]',
  inboxLabel: inItem('inbox', '.motion-rail-label'),
  badge: inItem('inbox', '.motion-item'),
  projects: '[data-testid=projects]',
  calendar: '[data-testid=calendar]',
  settings: '[data-testid=settings]',
  library: '[data-sidebar-section]:has([data-testid=library])',
  admin: '[data-sidebar-section]:has([data-testid=admin])',
  account: '[data-sidebar] > div:last-child',
  accountAction: '[data-sidebar] > div:last-child > .motion-item',
};

// A change of mind halfway goes back the way it came, on purpose. Jumps, a
// wrong last frame and anything appearing or vanishing at once still fail.
const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward', 'flicker'] };

// While the sidebar changes size the pill is moved by a ResizeObserver, after
// the recorder has sampled the frame, so a recording sees it one frame late and
// uneven frames read as jumps. `pillOffsets` checks it there, as painted.
const resizing: Record<string, string> = { ...targets };
delete resizing.pill;

/** Records an action; targets that are not there during it are fine. */
async function expectSmoothAction(
  page: Page,
  action: () => Promise<unknown>,
  { ignore = [], ...options }: AnalyzeOptions = {},
  watched: Record<string, string> = targets,
) {
  const recording = await recordMotion(page, { targets: watched, action });
  await expectSmooth(recording, { ...options, ignore: ['missing', ...ignore] });
}

/** Lets an animation run for part of its length, to change course in the middle. */
const halfway = (page: Page, ms = 100) => page.waitForTimeout(ms);

/** The box of the pill against that of the active item, in every painted frame. */
async function pillOffsets(page: Page, action: () => Promise<unknown>) {
  const handle = await nav(page).evaluateHandle((element) => {
    const offsets: number[] = [];
    // Created after the component's observer, so it is told after it, and before
    // the frame is painted.
    const observer = new ResizeObserver(() => {
      const active = element.querySelector('li[data-active]')!.getBoundingClientRect();
      const under = element.querySelector('.motion-indicator')!.getBoundingClientRect();
      offsets.push(
        Math.max(
          Math.abs(active.x - under.x),
          Math.abs(active.y - under.y),
          Math.abs(active.width - under.width),
          Math.abs(active.height - under.height),
        ),
      );
    });
    observer.observe(element);
    return offsets;
  });
  await action();
  await settle(page);
  return handle.jsonValue();
}

const background = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).backgroundColor);

test.describe('motion', () => {
  test('turns into a rail and back smoothly', async ({ page }) => {
    await openStory(page, motion);
    await expectSmoothAction(page, () => trigger(page).click(), {}, resizing);
    await page.mouse.move(600, 600);
    // From the keyboard, as the action sits under the mark in the rail.
    await trigger(page).focus();
    await expectSmoothAction(page, () => page.keyboard.press('Enter'), {}, resizing);
  });

  test('keeps the pill on its item while the sidebar changes size', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openStory(page, playground, {
        dir,
        args: { defaultValue: 'Settings' },
      });
      for (let round = 0; round < 2; round++) {
        const offsets = await pillOffsets(page, () => trigger(page).dispatchEvent('click'));
        expect(offsets.length).toBeGreaterThan(3);
        expect(Math.max(...offsets)).toBeLessThanOrEqual(1);
      }
    }
  });

  test('takes a change of mind halfway, and rapid toggling', async ({ page }) => {
    await openStory(page, motion);
    for (const [times, pause] of [
      [2, 110],
      [7, 40],
    ] as const) {
      await expectSmoothAction(
        page,
        async () => {
          for (let index = 0; index < times; index++) {
            await trigger(page).dispatchEvent('click');
            await halfway(page, pause * 4);
          }
        },
        reversed,
        resizing,
      );
    }
  });

  test('slides the pill to the selected item, also when it changes its mind', async ({ page }) => {
    await openStory(page, motion);
    for (const name of ['Settings', 'Home', 'Team']) {
      await expectSmoothAction(page, () => item(page, name).click());
    }
    await expectSmoothAction(
      page,
      async () => {
        await item(page, 'Home').click();
        await halfway(page, 200);
        await item(page, 'Settings').click();
      },
      reversed,
    );
  });

  test('fades the pill in where there was none', async ({ page }) => {
    await openStory(page, playground, { args: { defaultValue: 'none' } });
    await expect(pill(page)).toHaveCSS('opacity', '0');
    const recording = await recordMotion(page, {
      targets: { pill: targets.pill },
      action: () => item(page, 'Settings').click(),
    });
    await expectSmooth(recording);
    const end = recording.settled.pill!;
    for (const frame of recording.frames.filter((frame) => frame.targets.pill!.opacity > 0)) {
      expect(frame.targets.pill).toMatchObject({
        x: end.x,
        y: end.y,
        height: end.height,
      });
    }
    expect(end.opacity).toBe(1);
  });

  test('grows the rail pill out of its item and takes it back', async ({ page }) => {
    await openStory(page, motion, rail);
    await expectSmoothAction(page, () => item(page, 'Inbox').hover());
    await expectSmoothAction(page, () => page.mouse.move(600, 600));
    await expectSmoothAction(
      page,
      async () => {
        await item(page, 'Inbox').hover();
        await halfway(page, 200);
        await page.mouse.move(600, 600);
      },
      reversed,
    );
  });

  test('swaps the mark for the action, and turns the chevron', async ({ page }) => {
    const header = {
      mark: '[data-sidebar] > div:first-child > span:first-child',
      action: '[data-sidebar] > div:first-child > span:last-child > span',
      chevron: '[data-sidebar] > div:first-child svg',
    };
    const mark = page.locator(header.mark);
    await openStory(page, motion, rail);
    await expectSmoothAction(page, () => mark.hover({ force: true }), {}, header);
    await expectSmoothAction(page, () => page.mouse.move(600, 600), {}, header);
    await expectSmoothAction(
      page,
      async () => {
        await mark.hover({ force: true });
        await halfway(page, 200);
        await page.mouse.move(600, 600);
      },
      reversed,
      header,
    );
    // A turning square has a box that grows and shrinks back.
    await trigger(page).focus();
    await settle(page);
    await expectSmoothAction(
      page,
      () => page.keyboard.press('Enter'),
      { allowReturn: true, properties: ['opacity'] },
      header,
    );
    await expect(trigger(page).locator('svg').locator('xpath=..')).toHaveCSS('rotate', 'none');
  });

  test('items join and leave a group smoothly', async ({ page }) => {
    await openStory(page, motion);
    for (let round = 0; round < 2; round++) {
      await expectSmoothAction(page, () => toggle(page, 'items').click());
    }
    await expectSmoothAction(
      page,
      async () => {
        await toggle(page, 'items').click();
        await halfway(page, 250);
        await toggle(page, 'items').click();
        await halfway(page, 120);
        await toggle(page, 'items').click();
      },
      reversed,
    );
  });

  test('the badge and the account action join and leave smoothly', async ({ page }) => {
    await openStory(page, motion);
    for (const what of ['badge', 'badge', 'account action', 'account action']) {
      await expectSmoothAction(page, () => toggle(page, what).click());
    }
  });

  test('groups and their labels join and leave smoothly', async ({ page }) => {
    await openStory(page, motion);
    for (const what of ['library group', 'admin group', 'group label']) {
      await expectSmoothAction(page, () => toggle(page, what).click());
      await expectSmoothAction(page, () => toggle(page, what).click());
    }
    await expectSmoothAction(
      page,
      async () => {
        await toggle(page, 'admin group').click();
        await halfway(page, 250);
        await toggle(page, 'admin group').click();
        await halfway(page, 120);
        await toggle(page, 'admin group').click();
      },
      reversed,
    );
  });

  test('cuts the pill off where its group cuts its items off', async ({ page }) => {
    await openStory(page, motion);
    await toggle(page, 'admin group').click();
    await item(page, 'People').click();
    await settle(page);
    await toggle(page, 'admin group').click();

    // Stopped halfway: the pill keeps no more than the group shows.
    const past = await nav(page).evaluate(async (element) => {
      const box = element.querySelector('[data-sidebar-section]:has([data-testid=people]) > div')!;
      const pill = element.querySelector<HTMLElement>(':scope > .motion-indicator')!;
      while (box.getAnimations().length === 0 && !box.parentElement!.getAnimations().length) {
        await new Promise(requestAnimationFrame);
      }
      for (const animation of element.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = Number(animation.effect!.getComputedTiming().duration) / 2;
      }
      // Two frames, for the ResizeObserver to run.
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const cut = Number(/inset\(0px 0px ([\d.]+)px/.exec(pill.style.clipPath)?.[1] ?? 0);
      return pill.getBoundingClientRect().bottom - cut - box.getBoundingClientRect().bottom;
    });
    expect(Math.abs(past)).toBeLessThanOrEqual(1);
  });

  test('the leaving current item takes its pill with it', async ({ page }) => {
    await openStory(page, motion);
    await toggle(page, 'items').click();
    await item(page, 'Projects').click();
    await settle(page);
    await expectSmoothAction(page, () => toggle(page, 'items').click());
    await expect(pill(page)).toHaveCSS('opacity', '0');
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);
  const still = { reducedMotion: true } satisfies AnalyzeOptions;

  test('nothing moves or resizes over several frames', async ({ page }) => {
    await openStory(page, motion);
    await expectSmoothAction(page, () => trigger(page).click(), still);
    await page.mouse.move(600, 600);
    const header = {
      mark: '[data-sidebar] > div:first-child > span:first-child',
    };
    const mark = page.locator(header.mark);
    await expectSmoothAction(page, () => mark.hover({ force: true }), still, header);
    await expectSmoothAction(page, () => page.mouse.move(600, 600), still, header);
    await expectSmoothAction(page, () => item(page, 'Settings').click(), still);
    await page.mouse.move(600, 600);
    await expectSmoothAction(page, () => item(page, 'Inbox').hover(), still);
    await expectSmoothAction(page, () => page.mouse.move(600, 600), still);
    await trigger(page).focus();
    await expectSmoothAction(page, () => page.keyboard.press('Enter'), still);
    for (const what of [
      'items',
      'items',
      'badge',
      'account action',
      'library group',
      'library group',
      'group label',
      'group label',
    ]) {
      await expectSmoothAction(page, () => toggle(page, what).click(), still);
    }
  });

  test('gives the rail label its width at once, on hover and on focus', async ({ page }) => {
    await openStory(page, motion, rail);
    const inbox = item(page, 'Inbox');
    const label = inbox.locator('.motion-rail-label');
    // Only the fade may take time.
    for (const reach of [() => inbox.hover(), () => inbox.focus()]) {
      await reach();
      await expect(label).toHaveCSS('transition-property', 'opacity, grid-template-columns');
      await expect(label).toHaveCSS('transition-duration', '0.18s, 0s');
    }
  });

  test('leaves no label behind over the page when the rail snaps', async ({ page }) => {
    await openStory(page, motion);
    await trigger(page).dispatchEvent('click');
    const inbox = item(page, 'Inbox');
    await expect(inbox).toHaveCSS('width', '44px');
    await expect(inbox).toHaveCSS('overflow', 'hidden');
  });
});

test.describe('a sidebar that is too short', () => {
  const scrolling = 'navigation-sidebar--scrolling';
  const scrolled = (page: Page) => nav(page).evaluate((element) => element.scrollTop);

  test('scrolls the items and keeps the header and account', async ({ page }) => {
    await openStory(page, scrolling);
    const box = (await aside(page).boundingBox())!;
    const account = page.getByRole('button', { name: 'Sign out' });
    const before = (await account.boundingBox())!;
    expect(before.y + before.height).toBeLessThan(box.y + box.height);

    await item(page, 'Home').hover();
    await page.mouse.wheel(0, 500);
    await expect.poll(() => scrolled(page)).toBeGreaterThan(100);
    expect(await account.boundingBox()).toEqual(before);
    await expect(trigger(page)).toBeInViewport();
  });

  test('brings a focused item into view, without a Tab stop for itself', async ({ page }) => {
    await openStory(page, scrolling);
    await tabTo(page, page.getByRole('button', { name: 'Search' }));
    for (const name of ['Home', 'Projects', 'Calendar', 'Inbox', 'Team', 'Files', 'Settings']) {
      await pressTab(page);
      await expect(item(page, name)).toBeFocused();
      await expect(item(page, name)).toBeInViewport({ ratio: 1 });
    }
    await expectFocusVisible(item(page, 'Settings'));
  });

  test('lets the rail pill reach out, and the page through beside it', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openStory(page, scrolling, { dir, ...rail });
      const projects = item(page, 'Projects');
      await projects.hover();
      await settle(page);
      const pillBox = (await projects.boundingBox())!;
      const end = dir === 'ltr' ? pillBox.x + pillBox.width - 8 : pillBox.x + 8;
      // The pointer reaches the far end of the pill and stays on it.
      await page.mouse.move(end, pillBox.y + 22);
      await settle(page);
      expect(await projects.boundingBox()).toEqual(pillBox);
      expect(pillBox.width).toBeGreaterThan(100);

      // Further out than any pill, the nav is not in the way.
      const inNav = await page.evaluate(
        ([x, y]) => Boolean(document.elementFromPoint(x!, y!)?.closest('nav')),
        [end + (dir === 'ltr' ? 40 : -40), pillBox.y + 100],
      );
      expect(inNav).toBe(false);
    }
  });

  test('keeps changing smoothly, and clips nothing when there is room', async ({ page }) => {
    await openStory(page, motion);
    await expect(nav(page)).not.toHaveAttribute('data-scrolls');
    await aside(page).evaluate((element) => (element.style.height = '440px'));
    await expect(nav(page)).toHaveAttribute('data-scrolls');
    for (const what of ['admin group', 'library group', 'items', 'admin group']) {
      await expectSmoothAction(page, () => toggle(page, what).click());
    }
    await aside(page).evaluate((element) => (element.style.height = ''));
    await expect(nav(page)).not.toHaveAttribute('data-scrolls');
  });
});

test.describe('keyboard and focus', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`every control shows focus, expanded and as a rail (${theme})`, async ({ page }) => {
      await openStory(page, playground, { theme });
      const controls = [
        trigger(page),
        page.getByRole('button', { name: 'Search' }),
        item(page, 'Home'),
        item(page, 'Projects'),
      ];
      for (const control of controls) {
        await tabTo(page, control);
        await expectFocusVisible(control);
      }
      await openStory(page, playground, { theme, ...rail });
      for (const control of controls) {
        await tabTo(page, control);
        await settle(page);
        await expectFocusVisible(control);
      }
    });
  }

  test('tabs in reading order and shows what it reaches in the rail', async ({ page }) => {
    await openStory(page, playground, rail);
    const action = trigger(page);
    await tabTo(page, action);
    // The action comes out over the mark.
    await expect(action.locator('xpath=..')).toHaveCSS('opacity', '1');
    await pressTab(page);
    await expect(page.getByRole('button', { name: 'Search' })).toBeFocused();
    for (const name of ['Home', 'Projects', 'Calendar', 'Inbox']) {
      await pressTab(page);
      await expect(item(page, name)).toBeFocused();
      await settle(page);
      await expect(item(page, name).locator('.motion-rail-label')).toHaveCSS('opacity', '1');
    }
    // The action of the account is hidden in the rail.
    for (const name of ['Team', 'Files', 'Settings']) {
      await pressTab(page);
      await expect(item(page, name)).toBeFocused();
    }
    await pressTab(page);
    await expect(page.getByRole('button', { name: 'Sign out' })).toHaveCount(0);
  });

  test('passes focus on from what goes away', async ({ page }) => {
    await openStory(page, motion);
    await toggle(page, 'items').click();
    await item(page, 'Calendar').focus();
    await toggle(page, 'items').dispatchEvent('click');
    await expect(item(page, 'Inbox')).toBeFocused();

    await page.getByRole('button', { name: 'Sign out' }).focus();
    await trigger(page).dispatchEvent('click');
    await expect(item(page, 'Settings')).toBeFocused();
  });
});

test('the active item is filled before the pill is measured', async ({ page }) => {
  await openStory(page, playground);
  const home = item(page, 'Home');
  const accent = await background(pill(page));
  await expect.poll(() => background(home)).toBe('rgba(0, 0, 0, 0)');
  // As server-rendered: nothing has been measured yet.
  await nav(page).evaluate((element) => element.removeAttribute('data-sidebar-pill'));
  await expect.poll(() => background(home)).toBe(accent);
});

test.describe('accessibility', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`a rail item's pill and a current item with a badge (${theme})`, async ({ page }) => {
      await openStory(page, playground, {
        theme,
        reducedMotion: true,
        ...rail,
      });
      await item(page, 'Inbox').hover();
      await expectNoAxeViolations(page);
      await item(page, 'Inbox').click();
      await expectNoAxeViolations(page);
      await trigger(page).focus();
      await page.keyboard.press('Enter');
      await expectNoAxeViolations(page);
    });
  }

  test('every story, light and dark', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'axe reads the same tree in every browser');
    await checkStoriesA11y(page, 'Navigation/Sidebar');
  });

  test('targets are big enough', async ({ page }) => {
    for (const options of [{}, rail]) {
      await openStory(page, playground, options);
      // The rail's action is small until the pointer brings it out.
      await aside(page).getByText('L', { exact: true }).hover({ force: true });
      await settle(page);
      await expectTargetSize(aside(page).getByRole('button'));
    }
  });
});

test.describe('content', () => {
  test('clips long text and keeps the rail pill no wider than the sidebar', async ({ page }) => {
    await openStory(page, longContent);
    await expect(aside(page)).toHaveCSS('width', '264px');
    const inside = await aside(page).evaluate((element) => {
      const { left, right } = element.getBoundingClientRect();
      return [...element.querySelectorAll('li > button, :scope > button')].every((control) => {
        const box = control.getBoundingClientRect();
        return box.left >= left && box.right <= right;
      });
    });
    expect(inside).toBe(true);
    for (const label of await nav(page)
      .locator('.motion-rail-label > span > span:first-child')
      .all()) {
      await expect(label).toHaveCSS('text-overflow', 'clip');
    }

    await openStory(page, longContent, rail);
    const first = nav(page).locator('li > button').first();
    await first.hover();
    await settle(page);
    await expect(first).toHaveCSS('width', '240px');
  });
});

test.describe('right to left', () => {
  test('mirrors the sidebar, the pill and the chevron', async ({ page }) => {
    await openStory(page, playground, { dir: 'rtl' });
    const sidebar = (await aside(page).boundingBox())!;
    const home = (await item(page, 'Home').boundingBox())!;
    const icon = (await item(page, 'Home').locator('svg').boundingBox())!;
    expect(icon.x + icon.width).toBeCloseTo(home.x + home.width - 16, 0);
    expect((await trigger(page).boundingBox())!.x).toBeCloseTo(sidebar.x + 8, 0);
    await expect(pill(page)).toHaveCSS('opacity', '1');
    expect(await pill(page).boundingBox()).toEqual(home);
    await expect(trigger(page).locator('svg')).toHaveCSS('scale', '-1 1');
  });

  test('reaches to the left from the rail, smoothly', async ({ page }) => {
    await openStory(page, motion, { dir: 'rtl', ...rail });
    const inbox = item(page, 'Inbox');
    const before = (await inbox.boundingBox())!;
    await expectSmoothAction(page, () => inbox.hover());
    const after = (await inbox.boundingBox())!;
    expect(after.x).toBeLessThan(before.x);
    expect(after.x + after.width).toBeCloseTo(before.x + before.width, 0);
  });

  test('turns into a rail and back smoothly', async ({ page }) => {
    await openStory(page, motion, { dir: 'rtl' });
    await expectSmoothAction(page, () => trigger(page).click(), {}, resizing);
    await page.mouse.move(0, 700);
    await trigger(page).focus();
    await expectSmoothAction(page, () => page.keyboard.press('Enter'), {}, resizing);
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('keeps the edge, the current item and the rail pill visible', async ({ page }) => {
    await openStory(page, playground);
    await expect(aside(page)).toHaveCSS('outline-style', 'solid');
    const home = item(page, 'Home');
    const label = home.locator('.motion-rail-label');
    const [fill, ink, page_] = await Promise.all([
      background(pill(page)),
      label.evaluate((element) => getComputedStyle(element).color),
      background(page.locator('body')),
    ]);
    expect(fill).not.toBe(page_);
    expect(ink).not.toBe(fill);

    await openStory(page, playground, rail);
    const team = item(page, 'Team');
    await team.hover();
    await settle(page);
    const edge = await team.evaluate((element) => getComputedStyle(element, '::after').borderStyle);
    expect(edge).toBe('solid');
  });

  test('draws an outline on a row or the search pill on focus alone', async ({ page }) => {
    await openStory(page, playground);
    await expect(item(page, 'Home')).toHaveCSS('outline-style', 'none');
    for (const control of [page.getByRole('button', { name: 'Search' }), item(page, 'Settings')]) {
      await expectOutlineOnFocusAlone(control, () => tabTo(page, control));
      await expectFocusVisible(control);
    }
  });
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('does not scroll sideways', async ({ page }) => {
    for (const id of [playground, longContent]) {
      await openStory(page, id);
      await expectNoHorizontalScroll(page);
    }
  });
});

test.describe('320px', () => {
  test.use(emulate.reflow);

  test('fits, also with the rail pill out', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openStory(page, longContent, { dir });
      await expectNoHorizontalScroll(page);
      await openStory(page, longContent, { dir, ...rail });
      await nav(page).locator('li > button').first().hover();
      await settle(page);
      await expectNoHorizontalScroll(page);
    }
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('shows in the rail the button that expands it, in place of the mark', async ({ page }) => {
    await openStory(page, playground);
    const mark = aside(page).getByText('L', { exact: true });
    await expectSmoothAction(page, () => trigger(page).tap(), {}, resizing);
    await expect(mark).toHaveCSS('opacity', '0');
    await expect(trigger(page).locator('..')).toHaveCSS('opacity', '1');
    await expectSmoothAction(page, () => trigger(page).tap(), {}, resizing);
    await expect(mark).toHaveCSS('opacity', '1');
  });

  test('taps select, and collapse and expand', async ({ page }) => {
    await openStory(page, playground);
    await item(page, 'Team').tap();
    await expect(item(page, 'Team')).toHaveAttribute('aria-current', 'page');
    await trigger(page).tap();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    await settle(page);

    await item(page, 'Files').tap();
    await expect(item(page, 'Files')).toHaveAttribute('aria-current', 'page');
    // A tap is not a hover: no label stays out over the page.
    await settle(page);
    await expect(item(page, 'Files').locator('.motion-rail-label')).toHaveCSS('opacity', '0');

    // The mark is where the hidden action is, at its full size.
    await expectTargetSize(trigger(page), 32);
    await aside(page).getByText('L', { exact: true }).tap({ force: true });
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
  });
});

test.describe('nested items', () => {
  const tree = 'navigation-sidebar--tree';
  // A badge is part of the name of its item, after the label.
  const link = (page: Page, name: string) =>
    nav(page).getByRole('link', { name: new RegExp(`^${name}( \\d+)?$`) });
  const branchToggle = (page: Page, name: string) =>
    nav(page).getByRole('button', { name: `Toggle ${name}`, exact: true });
  const design = (page: Page) => item(page, 'Design');
  const cycles = (page: Page) => item(page, 'Cycles');

  const nested: Record<string, string> = {
    sidebar: '[data-sidebar]',
    pill: '[data-sidebar] nav > .motion-indicator',
    web: '[data-testid=web]',
    webChevron: 'span:has(> [aria-label="Toggle Web"])',
    webPanel: '[data-sidebar-branch]:has([data-testid=web]) [data-slot=collapsible-panel]',
    sync: '[data-testid=sync]',
    api: 'li:has(> [data-testid=api])',
    cycles: '[data-testid=cycles]',
    current: '[data-testid=current]',
    design: '[data-testid=design]',
    brand: '[data-testid=brand]',
    marketing: '[data-sidebar-branch]:has([data-testid=marketing])',
    settings: '[data-testid=settings]',
  };
  // The pill is checked against its row by `rowOffset`, as painted.
  const following = { ...nested };
  delete following.pill;

  /** How far the pill is from the row it marks. */
  const rowOffset = (page: Page) =>
    nav(page).evaluate((element) => {
      const row = Array.from(element.querySelectorAll('[data-sidebar-row][data-active]')).find(
        (found) => !found.closest('[data-slot=collapsible-panel][data-closed]'),
      )!;
      const under = element.querySelector(':scope > .motion-indicator')!.getBoundingClientRect();
      const box = row.getBoundingClientRect();
      return Math.max(
        Math.abs(box.x - under.x),
        Math.abs(box.y - under.y),
        Math.abs(box.width - under.width),
        Math.abs(box.height - under.height),
      );
    });

  test('opens and closes a branch, and the pill moves between it and the page', async ({
    page,
  }) => {
    await openStory(page, tree);
    await expect.poll(() => rowOffset(page)).toBeLessThanOrEqual(1);
    // Closing around the current page: the pill goes up to the branch.
    await expectSmoothAction(page, () => branchToggle(page, 'Web').click(), {}, nested);
    await expect(link(page, 'Web')).toHaveAttribute('aria-current', 'true');
    await expect.poll(() => rowOffset(page)).toBeLessThanOrEqual(1);
    await expectSmoothAction(page, () => branchToggle(page, 'Web').click(), {}, nested);
    await expect.poll(() => rowOffset(page)).toBeLessThanOrEqual(1);
    for (let round = 0; round < 2; round++) {
      await expectSmoothAction(page, () => design(page).click(), {}, nested);
    }
    await expectSmoothAction(page, () => cycles(page).click(), {}, nested);
    await expectSmoothAction(page, () => cycles(page).click(), {}, nested);
  });

  test('takes a change of mind halfway', async ({ page }) => {
    await openStory(page, tree);
    await expectSmoothAction(
      page,
      async () => {
        await branchToggle(page, 'Web').click();
        await halfway(page, 250);
        await branchToggle(page, 'Web').click();
        await halfway(page, 120);
        await branchToggle(page, 'Web').click();
      },
      reversed,
      following,
    );
    await settle(page);
    await expect.poll(() => rowOffset(page)).toBeLessThanOrEqual(1);
  });

  test('keeps the pill on the page while a branch above it changes size', async ({ page }) => {
    await openStory(page, tree);
    await item(page, 'Settings').click();
    await settle(page);
    for (const what of ['Web', 'Web']) {
      await expectSmoothAction(page, () => branchToggle(page, what).click(), {}, following);
      await expect.poll(() => rowOffset(page)).toBeLessThanOrEqual(1);
    }
  });

  test('turns into a rail and back with branches open', async ({ page }) => {
    await openStory(page, tree);
    await expectSmoothAction(page, () => trigger(page).click(), {}, following);
    await settle(page);
    await expect(link(page, 'Sync engine')).toBeHidden();
    await expect(link(page, 'Web')).toHaveAttribute('aria-current', 'true');
    await expect.poll(() => rowOffset(page)).toBeLessThanOrEqual(1);
    await expectSmoothAction(page, () => trigger(page).click(), {}, following);
    await expect.poll(() => rowOffset(page)).toBeLessThanOrEqual(1);
    await expect(link(page, 'Sync engine')).toBeVisible();
  });

  test('nested items and teams join and leave smoothly', async ({ page }) => {
    await openStory(page, tree);
    for (const what of ['nested item', 'nested item', 'nested team', 'nested team']) {
      await expectSmoothAction(page, () => toggle(page, what).click(), {}, following);
      await expect.poll(() => rowOffset(page)).toBeLessThanOrEqual(1);
    }
  });

  test('draws guides, indents each level and turns the chevron', async ({ page }) => {
    await openStory(page, tree);
    await cycles(page).click();
    await settle(page);
    const left = async (locator: Locator) =>
      (await locator.locator('.motion-rail-label').boundingBox())!.x;
    const sync = await left(link(page, 'Sync engine'));
    expect((await left(link(page, 'Current cycle'))) - sync).toBeCloseTo(20, 0);
    await expect(link(page, 'Current cycle').locator('[data-sidebar-guide]')).toHaveCount(2);
    // Under the middle of the parent's icon.
    const icon = (await link(page, 'Web').locator('span[aria-hidden] > svg').boundingBox())!;
    const guide = (await link(page, 'Mobile app').locator('[data-sidebar-guide]').boundingBox())!;
    expect(guide.x + guide.width / 2).toBeCloseTo(icon.x + icon.width / 2, 0);
    // The current row's guide is out of the way of the pill.
    await expect(link(page, 'Sync engine').locator('[data-sidebar-guide]')).toHaveCSS(
      'opacity',
      '0',
    );
    await expect(branchToggle(page, 'Web').locator('svg').locator('xpath=..')).toHaveCSS(
      'rotate',
      'none',
    );
    await expect(design(page).locator('svg').last().locator('xpath=..')).toHaveCSS(
      'rotate',
      '-90deg',
    );
    await expectTargetSize(branchToggle(page, 'Web'));
  });

  test('shows focus on nested rows and on the button beside a link', async ({ page }) => {
    for (const theme of ['light', 'dark'] as const) {
      await openStory(page, tree, { theme });
      for (const control of [
        link(page, 'Web'),
        branchToggle(page, 'Web'),
        link(page, 'Sync engine'),
        link(page, 'Mobile app'),
        cycles(page),
      ]) {
        await tabTo(page, control);
        await expectFocusVisible(control);
      }
    }
  });

  test('leaves the rows to the pill alone while a branch closes and opens', async ({ page }) => {
    await openStory(page, tree);
    for (let round = 0; round < 2; round++) {
      await branchToggle(page, 'Web').click();
      // Halfway there is still only the pill: no row has a fill of its own.
      await halfway(page, 60);
      for (const row of [link(page, 'Web'), link(page, 'Sync engine')]) {
        if (await row.isVisible()) {
          expect(await background(row)).toBe('rgba(0, 0, 0, 0)');
        }
      }
      await settle(page);
    }
  });

  test('mirrors right to left', async ({ page }) => {
    await openStory(page, tree, { dir: 'rtl' });
    await expect(design(page).locator('svg').last().locator('xpath=..')).toHaveCSS(
      'rotate',
      '90deg',
    );
    const row = (await link(page, 'Sync engine').boundingBox())!;
    const guide = (await link(page, 'Sync engine').locator('[data-sidebar-guide]').boundingBox())!;
    expect(row.x + row.width - (guide.x + guide.width)).toBeCloseTo(25, 0);
    await tabTo(page, design(page));
    await page.keyboard.press('ArrowLeft');
    await expect(design(page)).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(design(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('opens and closes without moving', async ({ page }) => {
      await openStory(page, tree);
      for (const action of [
        () => branchToggle(page, 'Web').click(),
        () => branchToggle(page, 'Web').click(),
        () => design(page).click(),
        () => design(page).click(),
        () => toggle(page, 'nested team').click(),
        () => toggle(page, 'nested team').click(),
      ]) {
        await expectSmoothAction(page, action, { reducedMotion: true }, following);
        await expect.poll(() => rowOffset(page)).toBeLessThanOrEqual(1);
      }
    });
  });

  test.describe('forced colours', () => {
    test.use(emulate.forcedColors);

    test('keeps the chevron and the focus ring', async ({ page, browserName }) => {
      test.skip(browserName === 'webkit', 'WebKit has no forced colours');
      await openStory(page, tree);
      for (const control of [branchToggle(page, 'Web'), link(page, 'Mobile app'), design(page)]) {
        await tabTo(page, control);
        await expectFocusVisible(control);
      }
    });
  });

  test('has no axe violations open, closed and in the dark', async ({ page }) => {
    for (const theme of ['light', 'dark'] as const) {
      await openStory(page, tree, { theme, reducedMotion: true });
      await cycles(page).click();
      await design(page).click();
      await expectNoAxeViolations(page);
      await branchToggle(page, 'Web').click();
      await expectNoAxeViolations(page);
    }
  });
});

test.describe('density and actions', () => {
  const dense = 'navigation-sidebar--compact-with-actions';
  const link = (page: Page, name: string) =>
    nav(page).getByRole('link', { name: new RegExp(`^${name}( \\d+)?$`) });
  const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
  /** The box that hides an action until its row is pointed at. */
  const reveal = (action: Locator) => action.locator('xpath=ancestor::span[@data-sidebar-actions]');

  const watched: Record<string, string> = {
    sidebar: '[data-sidebar]',
    header: '[data-testid=teams] .motion-fold',
    web: '[data-testid=web]',
    webAdd: '[aria-label="Create project in Web"]',
    webOptions: '[aria-label="Options of Web"]',
    sync: '[data-testid=sync]',
    syncIcon: '[data-testid=web] > span:first-child',
    mobile: '[data-testid=mobile]',
    design: '[data-testid=design]',
    files: '[data-testid=files]',
    filesAdd: '[aria-label="Add a file"]',
    teamAdd: '[aria-label="Create team"]',
  };

  test('has rows of 30px, and 44px by default', async ({ page }) => {
    await openStory(page, dense);
    for (const [name, height] of [
      ['compact', 30],
      ['default', 44],
    ] as const) {
      await expect(aside(page)).toHaveAttribute('data-density', name);
      const design = nav(page).getByRole('button', { name: 'Design', exact: true });
      for (const row of [link(page, 'Web'), link(page, 'Sync engine'), design]) {
        await expect.poll(async () => (await row.boundingBox())!.height).toBeCloseTo(height, 0);
      }
      await toggle(page, 'density').click();
      await settle(page);
    }
    await openStory(page, playground, { args: { density: 'compact' } });
    await expect.poll(async () => (await item(page, 'Home').boundingBox())!.height).toBe(30);
    await expect.poll(async () => (await pill(page).boundingBox())!.height).toBeCloseTo(30, 0);
  });

  test('keeps the icons of a compact rail in its middle', async ({ page }) => {
    await openStory(page, playground, { args: { density: 'compact', defaultCollapsed: true } });
    const box = (await item(page, 'Home').boundingBox())!;
    const icon = (await item(page, 'Home').locator('svg').boundingBox())!;
    expect(box.width).toBe(44);
    expect(icon.x + icon.width / 2).toBeCloseTo(box.x + box.width / 2, 0);
  });

  test('keeps actions inside their row, at its end', async ({ page }) => {
    await openStory(page, dense);
    for (const [row, action] of [
      [link(page, 'Web'), button(page, 'Options of Web')],
      [link(page, 'Sync engine'), button(page, 'Options of Sync engine')],
    ]) {
      const outer = (await row!.boundingBox())!;
      const inner = (await action!.boundingBox())!;
      expect(inner.y).toBeGreaterThanOrEqual(outer.y);
      expect(inner.y + inner.height).toBeLessThanOrEqual(outer.y + outer.height);
      expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width);
      await expectTargetSize(action!);
    }
    // The label keeps clear of them.
    const files = link(page, 'Files');
    const label = (await item(page, 'Files with a name that is much too long')
      .locator('.motion-rail-label')
      .boundingBox())!;
    const action = (await button(page, 'Add a file').boundingBox())!;
    expect(label.x + label.width).toBeLessThanOrEqual(action.x);
    await expect(files).toHaveCount(0);
  });

  test('brings an action out under the pointer, on focus and while its menu is open', async ({
    page,
  }) => {
    await openStory(page, dense);
    const action = button(page, 'Options of Mobile app');
    await expect(reveal(action)).toHaveCSS('opacity', '0');
    await link(page, 'Mobile app').hover();
    await expect(reveal(action)).toHaveCSS('opacity', '1');
    // The row stays pointed at while the pointer is on the action.
    await action.hover();
    await settle(page);
    await expect.poll(() => background(link(page, 'Mobile app'))).not.toBe('rgba(0, 0, 0, 0)');
    await action.click();
    await expect(page.getByRole('menu')).toBeVisible();
    await page.mouse.move(600, 400);
    await settle(page);
    await expect(reveal(action)).toHaveCSS('opacity', '1');
    await page.keyboard.press('Escape');
    await expect(action).toBeFocused();
  });

  test('shows focus on the actions, those out of sight too', async ({ page }) => {
    for (const theme of ['light', 'dark'] as const) {
      await openStory(page, dense, { theme });
      for (const name of [
        'Create team',
        'Create project in Web',
        'Options of Web',
        'Options of Sync engine',
        'Options of Mobile app',
      ]) {
        await tabTo(page, button(page, name));
        await settle(page);
        await expectFocusVisible(button(page, name));
      }
      await expect(reveal(button(page, 'Options of Mobile app'))).toHaveCSS('opacity', '1');
    }
  });

  test('actions join and leave smoothly', async ({ page }) => {
    await openStory(page, dense);
    await expectSmoothAction(page, () => toggle(page, 'create actions').click(), {}, watched);
    await expectSmoothAction(page, () => toggle(page, 'create actions').click(), {}, watched);
  });

  test('changes density smoothly', async ({ page }) => {
    await openStory(page, dense);
    await expectSmoothAction(page, () => toggle(page, 'density').click(), {}, watched);
    await expectSmoothAction(page, () => toggle(page, 'density').click(), {}, watched);
  });

  test('turns into a rail and back with actions', async ({ page }) => {
    await openStory(page, dense);
    // A label too long for its row is as wide as its limit, which goes from the
    // shrinking row to the 240px of the rail pill, and that is not one way.
    const { files: _, ...rest } = watched;
    // The actions fold at the pace of an exit from the end of a row that is
    // narrowing at its own, so their place may turn back by a pixel as they fade.
    await expectSmoothAction(page, () => trigger(page).click(), { ignore: ['backward'] }, rest);
    await expect(button(page, 'Options of Web')).toHaveCount(0);
    await expect(button(page, 'Create team')).toHaveCount(0);
    await expectSmoothAction(page, () => trigger(page).click(), {}, rest);
    await expect(button(page, 'Options of Web')).toBeVisible();
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('changes density and actions without moving', async ({ page }) => {
      await openStory(page, dense);
      for (const what of ['create actions', 'create actions', 'density', 'density']) {
        await expectSmoothAction(
          page,
          () => toggle(page, what).click(),
          { reducedMotion: true },
          watched,
        );
      }
    });
  });

  test.describe('touch', () => {
    test.use(emulate.touch);

    test('shows every action without a pointer to hover with', async ({ page }) => {
      await openStory(page, dense);
      await expect(reveal(button(page, 'Options of Mobile app'))).toHaveCSS('opacity', '1');
      await button(page, 'Options of Mobile app').tap();
      await expect(page.getByRole('menu')).toBeVisible();
    });
  });

  test('has no axe violations in both themes, at rest and with a menu', async ({ page }) => {
    for (const theme of ['light', 'dark'] as const) {
      await openStory(page, dense, { theme, reducedMotion: true });
      await expectNoAxeViolations(page);
      await button(page, 'Options of Web').click();
      await expect(page.getByRole('menu')).toBeVisible();
      await expectNoAxeViolations(page);
    }
  });

  test('mirrors right to left', async ({ page }) => {
    await openStory(page, dense, { dir: 'rtl' });
    const row = (await link(page, 'Sync engine').boundingBox())!;
    const action = (await button(page, 'Options of Sync engine').boundingBox())!;
    expect(action.x - row.x).toBeCloseTo(3, 0);
  });
});

test.describe('docked', () => {
  const docked = 'navigation-sidebar--docked';
  const card = (page: Page) => page.getByRole('main');
  const modes = { expanded: 'Always shown', rail: 'Icons only', hidden: 'Hidden' } as const;
  type Mode = keyof typeof modes;
  const choose = (page: Page, mode: Mode) => page.getByRole('radio', { name: modes[mode] }).click();
  const link = (page: Page, name: string) => nav(page).getByRole('link', { name });
  const sidebar = (page: Page) => page.locator('[data-sidebar]');

  const watched: Record<string, string> = {
    sidebar: '[data-sidebar]',
    card: '[data-sidebar-content]',
    brand: '[data-sidebar] > div:first-child > span:first-child',
    inbox: '[data-testid=inbox]',
    inboxIcon: '[data-testid=inbox] > span:first-child',
    groupLabel: '[data-testid=mobile] .motion-fold',
    android: '[data-testid=android]',
    web: '[data-testid=web]',
    app: '[data-testid=app]',
    appMark: inItem('app', '.motion-item'),
    sync: '[data-testid=sync]',
    account: '[data-sidebar] > div:last-child',
  };

  /** Left edge and width of the sidebar, and left edge of the card, in the layout. */
  const places = (page: Page) =>
    page.locator('[data-sidebar-layout]').evaluate((layout) => {
      const left = layout.getBoundingClientRect().left;
      const box = (selector: string) => layout.querySelector(selector)!.getBoundingClientRect();
      const nav = box('[data-sidebar]');
      return [nav.left - left, nav.width, box('[data-sidebar-content]').left - left];
    });

  test('lies on the page beside the card, as the design places them', async ({ page }) => {
    await openStory(page, docked);
    await expect(sidebar(page)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(sidebar(page)).toHaveCSS('box-shadow', 'none');
    await expect.poll(() => places(page)).toEqual([0, 240, 248]);
    await choose(page, 'rail');
    await expect.poll(() => places(page)).toEqual([4, 68, 80]);
    await choose(page, 'hidden');
    // Under the card, which takes its room.
    await expect.poll(async () => (await places(page))[2]).toBe(16);
    await expect(sidebar(page)).toBeHidden();
  });

  for (const from of ['expanded', 'rail'] as const) {
    test(`changes mode smoothly, from ${modes[from]}`, async ({ page }) => {
      await openStory(page, docked);
      const other = from === 'rail' ? 'expanded' : 'rail';
      if (from === 'rail') {
        await choose(page, 'rail');
        await settle(page);
      }
      for (const mode of [other, 'hidden', other, from, 'hidden', from] as const) {
        // As for the floating rail, rows narrowing while their parts leave may
        // turn back by a pixel.
        await expectSmoothAction(page, () => choose(page, mode), { ignore: ['backward'] }, watched);
      }
    });
  }

  test('comes out of hiding in the other layout smoothly', async ({ page }) => {
    await openStory(page, docked);
    await expectSmoothAction(page, () => choose(page, 'hidden'), {}, watched);
    await expectSmoothAction(page, () => choose(page, 'rail'), { ignore: ['backward'] }, watched);
  });

  test('slides under the card, which stays on top of it', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium can be slowed down to look halfway.');
    await openStory(page, docked);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Animation.enable');
    await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.02 });
    await choose(page, 'hidden');
    await halfway(page, 3000);
    const covered = await sidebar(page).evaluate((element) => {
      const content = document.querySelector('[data-sidebar-content]')!.getBoundingClientRect();
      const own = element.getBoundingClientRect();
      // Where the two overlap, the card is what there is.
      const x = content.left + 4;
      const y = content.top + content.height / 2;
      return own.right > x && Boolean(document.elementFromPoint(x, y)?.closest('main'));
    });
    expect(covered).toBe(true);
    await expect(sidebar(page)).toHaveCSS('visibility', 'visible');
  });

  test('never changes under the pointer', async ({ page }) => {
    await openStory(page, docked);
    for (const mode of ['expanded', 'rail'] as const) {
      await choose(page, mode);
      await settle(page);
      const before = await places(page);
      await link(page, 'App shell').hover();
      await settle(page);
      expect(await places(page)).toEqual(before);
      await card(page).hover();
      await settle(page);
      expect(await places(page)).toEqual(before);
      await expect(sidebar(page)).toHaveAttribute('data-mode', mode);
    }
  });

  test('marks every item and group of its rail', async ({ page }) => {
    await openStory(page, docked);
    await choose(page, 'rail');
    await settle(page);
    const marks = await nav(page).evaluate((element) =>
      [...element.querySelectorAll('[data-sidebar-row] > :is(a, button) > span[aria-hidden]')]
        .filter((mark) => mark.getBoundingClientRect().width > 0)
        .filter((mark) => getComputedStyle(mark).opacity === '1')
        .map((mark) => {
          const icon = mark.querySelector('svg');
          if (icon) return icon.getAttribute('class')!;
          const text = mark.querySelector('[data-sidebar-initials]');
          return text?.getAttribute('data-sidebar-initials') ?? mark.textContent!;
        }),
    );
    expect(marks).toHaveLength(8);
    expect(new Set(marks).size).toBe(8);
    for (const id of ['mobile', 'platform']) {
      const mark = page.locator(`[data-testid=${id}] [data-sidebar-group-mark]`);
      await expect(mark).toHaveCSS('opacity', '1');
      const box = (await mark.boundingBox())!;
      const row = (await link(page, 'App shell').boundingBox())!;
      expect(box.x + box.width / 2).toBeCloseTo(row.x + row.width / 2, 0);
    }
  });

  test('raises the labelled pill of its rail above the card', async ({ page }) => {
    await openStory(page, docked);
    await choose(page, 'rail');
    await settle(page);
    await link(page, 'App shell').hover();
    await settle(page);
    const onTop = await link(page, 'App shell').evaluate((element) => {
      const box = element.getBoundingClientRect();
      const hit = document.elementFromPoint(box.right - 8, box.top + box.height / 2);
      return box.right > 96 && element.contains(hit);
    });
    expect(onTop).toBe(true);
  });

  test('takes no focus while hidden', async ({ page }) => {
    await openStory(page, docked);
    await link(page, 'App shell').focus();
    // Chosen by script, so that focus stays where it is until the sidebar goes.
    await page
      .getByRole('radio', { name: modes.hidden })
      .evaluate((radio: HTMLElement) => radio.click());
    await expect(card(page)).toBeFocused();
    await settle(page);
    for (let step = 0; step < 6; step++) {
      await pressTab(page);
      const inside = await page.evaluate(() =>
        Boolean(document.activeElement?.closest('[data-sidebar]')),
      );
      expect(inside).toBe(false);
    }
  });

  test('has no axe violations in any mode and both themes', async ({ page }) => {
    for (const theme of ['light', 'dark'] as const) {
      await openStory(page, docked, { theme, reducedMotion: true });
      for (const mode of ['expanded', 'rail', 'hidden'] as const) {
        await choose(page, mode);
        await settle(page);
        await expectNoAxeViolations(page);
      }
    }
  });

  test('mirrors right to left', async ({ page }) => {
    await openStory(page, docked, { dir: 'rtl' });
    const overlap = async () => {
      const own = (await sidebar(page).boundingBox())!;
      const content = (await card(page).boundingBox())!;
      return own.x - (content.x + content.width);
    };
    await expect.poll(overlap).toBe(8);
    await choose(page, 'hidden');
    await expect
      .poll(async () => {
        const layout = (await page.locator('[data-sidebar-layout]').boundingBox())!;
        const content = (await card(page).boundingBox())!;
        return layout.x + layout.width - (content.x + content.width);
      })
      .toBe(16);
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('changes mode without moving', async ({ page }) => {
      await openStory(page, docked);
      for (const mode of ['rail', 'hidden', 'expanded', 'hidden', 'rail', 'expanded'] as const) {
        await expectSmoothAction(page, () => choose(page, mode), { reducedMotion: true }, watched);
      }
    });
  });
});

test.describe('unavailable items', () => {
  const unavailable = 'navigation-sidebar--unavailable';
  const link = (page: Page, name: string) => nav(page).getByRole('link', { name });
  const hint = (page: Page) => page.locator('[data-unavailable-hint]');

  /** The bubble stands beside the item: after it, clear of it, level with it. */
  async function expectBeside(page: Page, control: Locator, side: 'right' | 'left') {
    await expect(hint(page)).toHaveText('Needs a connection');
    await expect(async () => {
      const at = (await control.boundingBox())!;
      const bubble = (await hint(page).boundingBox())!;
      if (side === 'right') expect(bubble.x - at.x - at.width).toBeCloseTo(12, 0);
      else expect(at.x - bubble.x - bubble.width).toBeCloseTo(12, 0);
      expect(bubble.y + bubble.height / 2).toBeCloseTo(at.y + at.height / 2, 0);
    }).toPass();
  }

  test('are walked with Tab, say why beside them and lead nowhere', async ({ page }) => {
    await openStory(page, unavailable);
    const inbox = link(page, 'Inbox');
    await tabTo(page, inbox);
    await expectFocusVisible(inbox);
    await expect(inbox).toHaveAttribute('aria-disabled', 'true');
    await expect(inbox).toHaveAccessibleDescription('Needs a connection');
    await expectBeside(page, inbox, 'right');
    const url = page.url();
    await page.keyboard.press('Enter');
    // Playwright holds `aria-disabled` to be not clickable.
    await inbox.click({ force: true });
    await inbox.click({ button: 'middle', force: true });
    expect(page.url()).toBe(url);
    expect(page.context().pages()).toHaveLength(1);
    await page.keyboard.press('Escape');
    await expect(hint(page)).toHaveCount(0);
    await pressTab(page);
    await expect(item(page, 'Projects')).toBeFocused();
    await expect(hint(page)).toBeVisible();
  });

  test('keep focus when the connection drops or returns', async ({ page }) => {
    await openStory(page, unavailable);
    const inbox = link(page, 'Inbox');
    await inbox.focus();
    // Without taking the focus, as a lost connection does not.
    await page.getByRole('button', { name: 'Go online' }).dispatchEvent('click');
    await expect(inbox).toBeFocused();
    await expect(inbox).toHaveAttribute('href', '#inbox');
    await expect(hint(page)).toHaveCount(0);
  });

  test('bring the reason in and out smoothly, past the pill of a rail', async ({ page }) => {
    await openStory(page, unavailable, rail);
    const inbox = link(page, 'Inbox');
    const bubble = { bubble: '[data-unavailable-hint]' };
    await inbox.hover();
    await expect(hint(page)).toBeVisible();
    await settle(page);
    await expectBeside(page, inbox, 'right');
    await expectSmooth(
      await recordMotion(page, {
        targets: bubble,
        action: async () => {
          await page.mouse.move(600, 400);
          await hint(page).waitFor({ state: 'detached' });
        },
      }),
    );
  });

  test('open the reason on the other side right to left', async ({ page }) => {
    await openStory(page, unavailable, { dir: 'rtl' });
    await tabTo(page, link(page, 'Inbox'));
    await settle(page);
    await expectBeside(page, link(page, 'Inbox'), 'left');
  });

  test.describe('forced colours', () => {
    test.use(emulate.forcedColors);
    test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

    test('are greyed like disabled ones', async ({ page }) => {
      await openStory(page, unavailable);
      const colour = (control: Locator) =>
        control.evaluate((element) => getComputedStyle(element).color);
      expect(await colour(link(page, 'Inbox'))).toBe(await colour(item(page, 'Projects')));
      expect(await colour(link(page, 'Inbox'))).not.toBe(await colour(link(page, 'Issues')));
    });
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`are accessible with a reason shown (${theme})`, async ({ page }) => {
      await openStory(page, unavailable, { theme });
      await tabTo(page, link(page, 'Inbox'));
      await expect(hint(page)).toBeVisible();
      await settle(page);
      await expectNoAxeViolations(page);
    });
  }
});

test.describe('groups, headings and dividers', () => {
  const sections = 'navigation-sidebar--sections';
  const section = (id: string) => `[data-sidebar-section]:has([data-testid=${id}])`;
  const parts: Record<string, string> = {
    pinned: section('pinned'),
    workspace: section('workspace'),
    manage: section('manage'),
    drafts: '[data-testid=drafts]',
    draftsLabel: inItem('drafts', '.motion-rail-label'),
    standIn: inItem('drafts', '[data-sidebar-stand-in]'),
    home: '[data-testid=home]',
  };
  const pinned = (page: Page) => page.getByRole('button', { name: 'Toggle pinned group' });
  const dividers = (page: Page) => page.getByRole('button', { name: 'Toggle dividers' });
  const left = async (locator: Locator) => (await locator.boundingBox())!.x;
  const line = (page: Page, id: string) =>
    page.locator(section(id)).evaluate((element) => {
      const style = getComputedStyle(element, '::before');
      const box = element.getBoundingClientRect();
      const previous = element.previousElementSibling!.getBoundingClientRect();
      return {
        opacity: Number(style.opacity),
        // From the middle of the space above the group.
        off: box.top + parseFloat(style.top) + 0.5 - (previous.bottom + box.top) / 2,
      };
    });

  test('start the label of an item with no icon where the icons are', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openStory(page, sections, { dir });
      const start = async (locator: Locator) => {
        const box = (await locator.boundingBox())!;
        return dir === 'ltr' ? box.x : box.x + box.width;
      };
      const icon = await start(page.getByTestId('home').locator('svg'));
      const label = await start(page.getByTestId('drafts').getByText('Drafts'));
      // The label box of a clipped span is as wide as its text.
      expect(Math.abs(label - icon)).toBeLessThanOrEqual(1);
    }
  });

  test('show its initials in the rail, and give them up smoothly', async ({ page }) => {
    await openStory(page, sections);
    await expectSmoothAction(page, () => trigger(page).click(), {}, parts);
    const initials = page.getByTestId('drafts').locator('[data-sidebar-initials]');
    await expect(initials).toBeVisible();
    await settle(page);
    const mark = (await initials.boundingBox())!;
    const row = (await page.getByTestId('drafts').boundingBox())!;
    expect(mark.x + mark.width / 2).toBeCloseTo(row.x + row.width / 2, 0);
    await trigger(page).focus();
    await expectSmoothAction(page, () => page.keyboard.press('Enter'), {}, parts);
  });

  test('draw a line in the middle of the space between groups', async ({ page }) => {
    await openStory(page, sections);
    for (const id of ['workspace', 'manage']) {
      const drawn = await line(page, id);
      expect(drawn.opacity).toBe(1);
      expect(Math.abs(drawn.off)).toBeLessThanOrEqual(1);
    }
    // None over the first group: nothing but the pill lies before it.
    await expect
      .poll(() =>
        page
          .locator(section('pinned'))
          .evaluate((element) => getComputedStyle(element, '::before').opacity),
      )
      .toBe('0');
  });

  test('fade the line of the group that becomes the first one', async ({ page }) => {
    await openStory(page, sections);
    const workspace = page.locator(section('workspace'));
    await expectSmoothAction(page, () => pinned(page).click(), {}, parts);
    await settle(page);
    await expect.poll(() => line(page, 'manage').then((drawn) => drawn.opacity)).toBe(1);
    await expect(workspace).toHaveCount(1);
    expect(
      await workspace.evaluate((element) => getComputedStyle(element, '::before').opacity),
    ).toBe('0');
    // It comes back by a transition, not at once.
    await pinned(page).click();
    const fading = await workspace.evaluate((element) =>
      element
        .getAnimations({ subtree: true })
        .some(
          (animation) =>
            'transitionProperty' in animation &&
            animation.transitionProperty === 'opacity' &&
            (animation.effect as KeyframeEffect).pseudoElement === '::before',
        ),
    );
    expect(fading).toBe(true);
    await settle(page);
    expect((await line(page, 'workspace')).opacity).toBe(1);
  });

  test('take the lines away and bring them back without moving anything', async ({ page }) => {
    await openStory(page, sections);
    const before = await left(page.getByTestId('home'));
    const top = (await page.getByTestId('home').boundingBox())!.y;
    await dividers(page).click();
    await expect.poll(() => line(page, 'manage').then((drawn) => drawn.opacity)).toBe(0);
    expect(await left(page.getByTestId('home'))).toBe(before);
    expect((await page.getByTestId('home').boundingBox())!.y).toBe(top);
    await dividers(page).click();
    await expect.poll(() => line(page, 'manage').then((drawn) => drawn.opacity)).toBe(1);
  });

  test('give a restyled heading the room it needs', async ({ page }) => {
    await openStory(page, sections);
    const heading = page.getByText('Workspace', { exact: true });
    await expect(heading).toHaveCSS('text-transform', 'none');
    await expect(heading).toHaveCSS('font-size', '13px');
    await expect(page.getByText('Pinned', { exact: true })).toHaveCSS('font-size', '11px');
    const clipped = await heading.evaluate(
      (element) => element.scrollHeight > element.clientHeight,
    );
    expect(clipped).toBe(false);
  });

  test.describe('forced colours', () => {
    test.use(emulate.forcedColors);
    test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

    test('keep the lines', async ({ page }) => {
      await openStory(page, sections);
      const style = await page.locator(section('manage')).evaluate((element) => {
        const { borderTopStyle, borderTopColor, opacity } = getComputedStyle(element, '::before');
        return { borderTopStyle, borderTopColor, opacity };
      });
      expect(style).toMatchObject({ borderTopStyle: 'solid', opacity: '1' });
      expect(style.borderTopColor).not.toBe('rgba(0, 0, 0, 0)');
    });
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('moves nothing as groups and the rail change', async ({ page }) => {
      await openStory(page, sections);
      await expectSmoothAction(page, () => pinned(page).click(), { reducedMotion: true }, parts);
      await settle(page);
      await expectSmoothAction(page, () => trigger(page).click(), { reducedMotion: true }, parts);
    });
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`are accessible (${theme})`, async ({ page }) => {
      await openStory(page, sections, { theme });
      await expectNoAxeViolations(page);
    });
  }
});

// A part with no colour of its own must not ease it: the value it inherits
// changes on every frame of the parent's transition, which would start its own
// over each time and leave it behind.
test.describe('parts that inherit their colour', () => {
  /** Slows the transitions, so that there are frames to look at. */
  const slow = (page: Page) =>
    page.evaluate(() => {
      for (const name of ['quick', 'base']) {
        document.documentElement.style.setProperty(`--lurt-duration-${name}`, '600ms');
      }
    });

  /**
   * The colour of a control and of what `parts` finds in it, on every frame of
   * the change `action` makes.
   */
  async function colours(control: Locator, parts: string, action: () => Promise<unknown>) {
    const frames = control.evaluate(
      (element, selector) =>
        new Promise<{ control: string; parts: string[] }[]>((resolve) => {
          const found = [...element.querySelectorAll(selector)];
          const seen: { control: string; parts: string[] }[] = [];
          const start = performance.now();
          const tick = () => {
            seen.push({
              control: getComputedStyle(element).color,
              parts: found.map((part) => getComputedStyle(part).color),
            });
            if (performance.now() - start < 1500) requestAnimationFrame(tick);
            else resolve(seen);
          };
          requestAnimationFrame(tick);
        }),
      parts,
    );
    await action();
    return frames;
  }

  async function expectToFollow(
    control: Locator,
    parts: string,
    action: () => Promise<unknown> = () => control.hover(),
  ) {
    await settle(control.page());
    const frames = await colours(control, parts, action);
    // The control did ease, and every part was found.
    expect(new Set(frames.map((frame) => frame.control)).size).toBeGreaterThan(5);
    expect(frames[0]!.parts.length).toBeGreaterThan(0);
    const behind = frames.filter((frame) => frame.parts.some((colour) => colour !== frame.control));
    expect(behind.slice(0, 3), `${behind.length} of ${frames.length} frames differ`).toEqual([]);
  }

  // The icon box, its svg and the label of an item.
  const inside = ':scope > span, :scope > span svg, .motion-sidebar-text > span';

  test('the icon and label of an item follow it, pointed at and chosen', async ({ page }) => {
    await openStory(page, playground);
    await slow(page);
    await expectToFollow(item(page, 'Projects'), inside);
    await expectToFollow(item(page, 'Calendar'), inside, () => item(page, 'Calendar').click());
  });

  test('the label of the search pill follows it', async ({ page }) => {
    await openStory(page, playground);
    await slow(page);
    await expectToFollow(aside(page).getByRole('button', { name: 'Search' }), 'span, svg');
  });

  test('the chevron of the trigger follows it', async ({ page }) => {
    // Its trigger has the colours of the library.
    await openStory(page, motion);
    await slow(page);
    await expectToFollow(trigger(page), 'span, svg');
  });

  test('the chevron of the button beside a link follows it', async ({ page }) => {
    await openStory(page, 'navigation-sidebar--tree');
    await slow(page);
    await expectToFollow(toggle(page, 'Web'), 'span, svg');
  });

  test('the chevron of a row that opens and closes follows it', async ({ page }) => {
    await openStory(page, 'navigation-sidebar--tree');
    await slow(page);
    await expectToFollow(item(page, 'Design'), inside);
  });
});
