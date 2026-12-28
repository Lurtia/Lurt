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
    expect((await trigger(page).boundingBox())!.x).toBeCloseTo(sidebar.x + 12, 0);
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
