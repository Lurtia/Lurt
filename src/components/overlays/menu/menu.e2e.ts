import type { Locator, Page } from '@playwright/test';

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
  recordMotion,
  settle,
  tabTo,
  test,
  type AnalyzeOptions,
} from '../../../test/browser';

const targets = {
  menu: '[role=menu].w-62',
  submenu: '[role=menu].w-58',
  checkbox: '[role=menu] [role=menuitemcheckbox]:nth-of-type(1) svg',
  checkbox2: '[role=menu] [role=menuitemcheckbox]:nth-of-type(2) svg',
  radio: '[role=menu] [role=menuitemradio]:nth-of-type(1) svg',
  radio2: '[role=menu] [role=menuitemradio]:nth-of-type(2) svg',
};

// A change of mind halfway goes back the way it came, on purpose. Jumps, a
// wrong last frame and anything appearing or vanishing at once still fail.
const reversed: AnalyzeOptions = {
  ignore: ['jitter', 'backward', 'overshoot', 'flicker', 'missing'],
};

async function smooth(page: Page, action: () => Promise<unknown>, options: AnalyzeOptions = {}) {
  const recording = await recordMotion(page, { targets, action });
  // Each story has only some of the targets.
  await expectSmooth(recording, { ...options, ignore: ['missing', ...(options.ignore ?? [])] });
}

const menus = (page: Page) => page.getByRole('menu');
const submenu = (page: Page) => page.locator(targets.submenu);
const item = (page: Page, name: string | RegExp) => page.getByRole('menuitem', { name });

/** A finger or a mouse moves there; `hover()` would jump over the way to a submenu. */
async function glideTo(page: Page, locator: Locator) {
  const box = (await locator.boundingBox())!;
  await page.mouse.move(box.x + 24, box.y + box.height / 2, { steps: 12 });
}

async function openOptions(page: Page, options: Parameters<typeof openStory>[2] = {}) {
  await openStory(page, 'overlays-menu--playground', options);
  const trigger = page.getByRole('button', { name: 'Options' });
  await trigger.focus();
  await trigger.press('Enter');
  await expect(item(page, /New file/)).toBeFocused();
  return trigger;
}

async function openContext(page: Page, options: Parameters<typeof openStory>[2] = {}) {
  await openStory(page, 'overlays-context-menu--playground', options);
  return page.getByText('Roadmap.pdf').locator('..');
}

test.describe('motion', () => {
  test('opens and closes with the pointer, submenu included', async ({ page }) => {
    await openStory(page, 'overlays-menu--playground');
    const trigger = page.getByRole('button', { name: 'Options' });

    await smooth(page, async () => {
      await trigger.click();
      await menus(page).waitFor();
    });
    await smooth(page, async () => {
      await item(page, 'Share').hover();
      await submenu(page).waitFor();
    });
    await smooth(page, async () => {
      await glideTo(page, item(page, /New file/));
      await submenu(page).waitFor({ state: 'detached' });
    });
    await glideTo(page, item(page, 'Share'));
    await submenu(page).waitFor();
    await settle(page);
    // Both leave together.
    await smooth(page, async () => {
      await page.mouse.click(5, 5);
      await expect(menus(page)).toHaveCount(0);
    });
  });

  test('opens and closes with the keyboard, submenu included', async ({ page }) => {
    await openStory(page, 'overlays-menu--playground');
    const trigger = page.getByRole('button', { name: 'Options' });
    await trigger.focus();

    await smooth(page, async () => {
      await page.keyboard.press('Enter');
      await menus(page).waitFor();
    });
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await smooth(page, async () => {
      await page.keyboard.press('ArrowRight');
      await submenu(page).waitFor();
    });
    await smooth(page, async () => {
      await page.keyboard.press('ArrowLeft');
      await submenu(page).waitFor({ state: 'detached' });
    });
    await smooth(page, async () => {
      await page.keyboard.press('Escape');
      await expect(menus(page)).toHaveCount(0);
    });
  });

  test('reverses halfway and takes rapid toggling', async ({ page }) => {
    await openStory(page, 'overlays-menu--playground');
    const trigger = page.getByRole('button', { name: 'Options' });
    await trigger.focus();

    for (const pause of [150, 60, 20]) {
      await smooth(
        page,
        async () => {
          for (let index = 0; index < 4; index++) {
            await page.keyboard.press('Enter');
            await page.waitForTimeout(pause);
            await page.keyboard.press('Escape');
            await page.waitForTimeout(pause);
          }
        },
        reversed,
      );
      await smooth(
        page,
        async () => {
          for (let index = 0; index < 6; index++) {
            await trigger.click({ force: true });
            await page.waitForTimeout(pause);
          }
        },
        reversed,
      );
      await expect(menus(page)).toHaveCount(0);
      await trigger.focus();
    }
  });

  test('a submenu reverses halfway from where it is', async ({ page }) => {
    await openOptions(page);
    await page.keyboard.press('s');
    await settle(page);
    // Waits for the submenu to be well on its way in or out, however long the
    // machine takes over the frames.
    const halfway = (way: 'in' | 'out') =>
      page.waitForFunction(
        ([css, entering]) => {
          const element = document.querySelector(css);
          const opacity = element ? Number(getComputedStyle(element).opacity) : 0;
          return entering ? opacity > 0.5 : opacity < 0.5;
        },
        [targets.submenu, way === 'in'] as const,
      );
    await smooth(
      page,
      async () => {
        for (let index = 0; index < 3; index++) {
          await page.keyboard.press('ArrowRight');
          await halfway('in');
          await page.keyboard.press('ArrowLeft');
          await halfway('out');
        }
      },
      reversed,
    );
    await expect(submenu(page)).toHaveCount(0);
    await expect(item(page, 'Share')).toBeFocused();
  });

  test('checks draw in and out', async ({ page }) => {
    await openStory(page, 'overlays-menu--selection');
    await page.getByRole('button', { name: 'View' }).click();
    await settle(page);
    const sidebar = page.getByRole('menuitemcheckbox', { name: 'Show sidebar' });

    for (const target of [
      sidebar,
      sidebar,
      page.getByRole('menuitemcheckbox', { name: 'Show hidden files' }),
      page.getByRole('menuitemradio', { name: 'Sort by date' }),
      page.getByRole('menuitemradio', { name: 'Sort by name' }),
    ]) {
      await smooth(page, () => target.click());
    }
    await smooth(
      page,
      async () => {
        for (let index = 0; index < 5; index++) {
          await sidebar.click();
          await page.waitForTimeout(40);
        }
      },
      reversed,
    );
  });

  test('a context menu enters and leaves smoothly, and glides when asked again', async ({
    page,
  }) => {
    const area = await openContext(page);
    await smooth(page, async () => {
      await area.click({ button: 'right', position: { x: 90, y: 20 } });
      await menus(page).waitFor();
    });
    const before = (await menus(page).boundingBox())!;
    const box = (await area.boundingBox())!;
    // Left of the open menu, still on the area.
    await smooth(page, async () => {
      await page.mouse.click(box.x + 10, box.y + 90, { button: 'right' });
      await expect.poll(async () => (await menus(page).boundingBox())!.x).not.toBe(before.x);
    });
    await expect(menus(page)).toHaveCount(1);
    // Asked again and again before it gets there.
    await smooth(
      page,
      async () => {
        for (let index = 0; index < 6; index++) {
          await page.mouse.click(box.x + 10, box.y + (index % 2 ? 60 : 120), { button: 'right' });
          await page.waitForTimeout(40);
        }
      },
      reversed,
    );
    await expect(menus(page)).toHaveCount(1);
    await smooth(page, async () => {
      await page.keyboard.press('Escape');
      await expect(menus(page)).toHaveCount(0);
    });
  });

  test('is smooth at the real speed', async ({ page }) => {
    await openStory(page, 'overlays-menu--playground');
    const trigger = page.getByRole('button', { name: 'Options' });
    for (const action of [() => trigger.click(), () => page.keyboard.press('Escape')]) {
      const recording = await recordMotion(page, { targets, slowDown: 1, action });
      await expectSmooth(recording, { ignore: ['missing'] });
    }
  });

  const rows = {
    menu: '[role=menu]',
    first: '[role=menu] > div > [role^=menuitem]:first-child',
    last: '[role=menu] > div > [role^=menuitem]:last-child',
  };

  /** Records the menu and its first and last rows. */
  async function folds(page: Page, action: () => Promise<unknown>, options: AnalyzeOptions = {}) {
    const recording = await recordMotion(page, { targets: rows, action });
    await expectSmooth(recording, options);
  }

  test('items fold in and out, and the menu changes size with them', async ({ page }) => {
    await openStory(page, 'overlays-menu--changing-items');
    await page.getByRole('button', { name: 'Documents' }).click();
    await settle(page);
    const drafts = page.getByRole('menuitemcheckbox', { name: 'Show drafts' });
    const height = () => menus(page).evaluate((element: HTMLElement) => element.offsetHeight);
    const closed = await height();

    await folds(page, () => drafts.click());
    const open = await height();
    // Two items and a line, with their gaps.
    expect(open - closed).toBe(44 + 44 + 13);
    await folds(page, () => drafts.click());
    expect(await height()).toBe(closed);
    await expect(page.locator('[data-menu-ghost]')).toHaveCount(0);

    // Turned back and forth before it gets there.
    await folds(
      page,
      async () => {
        for (let index = 0; index < 5; index++) {
          await drafts.click();
          await page.waitForTimeout(60);
        }
      },
      reversed,
    );
    await expect(page.locator('[data-menu-ghost]')).toHaveCount(0);
    expect(await height()).toBe(open);
  });

  /** The lower edge after each paint, while `name` is clicked away. */
  const lowerEdges = (page: Page, name: string) =>
    menus(page).evaluate(async (menu, label) => {
      const lower = () => menu.getBoundingClientRect().bottom;
      const seen = [lower()];
      Array.from(menu.querySelectorAll<HTMLElement>('[role=menuitem]'))
        .find((element) => element.textContent === label)!
        .click();
      for (let frame = 0; frame < 30; frame++) {
        await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
        seen.push(lower());
      }
      return seen;
    }, name);

  test('a menu that opened upwards stays there as it shrinks', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 420 });
    await openStory(page, 'overlays-menu--removable-items');
    // Too low for the menu to open downwards, until it is shorter.
    await page.addStyleTag({
      content: '#storybook-root > div { padding-top: 210px !important; height: auto !important }',
    });
    const trigger = page.getByRole('button', { name: 'Recent files' });
    await trigger.click();
    await settle(page);
    await expect(menus(page)).toHaveAttribute('data-side', 'top');
    // The recorder reads a frame before Base UI has moved the menu, so where it is
    // is checked on painted frames.
    const recording = await recordMotion(page, {
      targets: { menu: rows.menu },
      action: () => item(page, 'Roadmap.pdf').click(),
    });
    await expectSmooth(recording, { properties: ['width', 'height', 'opacity'] });
    await expect(menus(page)).toHaveAttribute('data-side', 'top');

    const edges = await lowerEdges(page, 'Budget.xlsx');
    expect(Math.max(...edges) - Math.min(...edges), edges.join(' ')).toBeLessThan(1.5);
    await expect(menus(page)).toHaveAttribute('data-side', 'top');
    // Placed afresh the next time.
    await page.keyboard.press('Escape');
    await expect(menus(page)).toHaveCount(0);
    await trigger.click();
    await settle(page);
    await expect(menus(page)).toHaveAttribute('data-side', 'top');
  });

  test('a menu without the room to grow moves to the side that has it', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 420 });
    await openStory(page, 'overlays-menu--changing-items');
    // Room below for the short menu only.
    await page.addStyleTag({
      content: '#storybook-root > div { padding-top: 220px !important; height: auto !important }',
    });
    await page.getByRole('button', { name: 'Documents' }).click();
    await settle(page);
    await expect(menus(page)).toHaveAttribute('data-side', 'bottom');
    await page.getByRole('menuitemcheckbox', { name: 'Show drafts' }).click();
    await settle(page);
    await expect(menus(page)).toHaveAttribute('data-side', 'top');
    // All of it shows: it was not squeezed into what was left below.
    expect(
      await menus(page).evaluate((menu) => menu.scrollHeight - menu.clientHeight),
    ).toBeLessThanOrEqual(0);
  });

  test('a context menu grows in place, and still glides when asked again', async ({ page }) => {
    await openStory(page, 'overlays-context-menu--changing-items');
    const area = page.getByText('Roadmap.pdf');
    await area.click({ button: 'right', position: { x: 90, y: 48 } });
    await settle(page);
    const versions = page.getByRole('menuitemcheckbox', { name: 'Show versions' });
    // The new rows come after the last one, so only the first stays the same.
    for (let index = 0; index < 2; index++) {
      const recording = await recordMotion(page, {
        targets: { menu: rows.menu, first: rows.first },
        action: () => versions.click(),
      });
      await expectSmooth(recording);
    }

    const before = (await menus(page).boundingBox())!;
    const box = (await area.boundingBox())!;
    await smooth(page, async () => {
      await page.mouse.click(box.x + 10, box.y + 48, { button: 'right' });
      await expect.poll(async () => (await menus(page).boundingBox())!.x).not.toBe(before.x);
    });
    await expect(menus(page)).toHaveCount(1);
  });

  test('fades away with a button scrolled out of view, and back', async ({ page }) => {
    await openStory(page, 'overlays-menu--in-scroll-area');
    await page.getByRole('button', { name: 'Options' }).press('Enter');
    await expect(item(page, /New file/)).toBeFocused();
    await settle(page);
    // The menu follows the scroll at once, as it should: only the fade is judged.
    const scrollTo = async (top: number, opacity: string) => {
      const recording = await recordMotion(page, {
        targets: { menu: rows.menu },
        action: async () => {
          await page.getByTestId('area').evaluate((area, value) => (area.scrollTop = value), top);
          await expect(menus(page)).toHaveCSS('opacity', opacity);
        },
      });
      await expectSmooth(recording, { properties: ['opacity'] });
    };
    await scrollTo(200, '0');
    // Nothing is left in the way of what is under it.
    const box = (await menus(page).boundingBox())!;
    expect(
      await page.evaluate(
        ([x, y]) => !!document.elementFromPoint(x!, y!)?.closest('.z-modal'),
        [box.x + box.width / 2, Math.max(box.y + box.height / 2, 1)],
      ),
    ).toBe(false);
    await scrollTo(0, '1');
  });

  test('rows only fade under reduced motion', async ({ page }) => {
    await openStory(page, 'overlays-menu--changing-items', { reducedMotion: true });
    await page.getByRole('button', { name: 'Documents' }).click();
    await settle(page);
    const drafts = page.getByRole('menuitemcheckbox', { name: 'Show drafts' });
    // Read in the same task as the change: the fades are over in a moment.
    const animated = () =>
      drafts.evaluate(async (element: HTMLElement) => {
        element.click();
        await new Promise((done) => requestAnimationFrame(done));
        const running = element.closest('[role=menu]')!.getAnimations({ subtree: true });
        const names = running
          .filter((animation) => !('transitionProperty' in animation))
          .flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes())
          .flatMap((keyframe) => Object.keys(keyframe))
          .filter((name) => !['offset', 'computedOffset', 'easing', 'composite'].includes(name));
        return [...new Set(names)];
      });
    expect(await animated()).toEqual(['opacity']);
    await settle(page);
    expect(await animated()).toEqual(['opacity']);
    await expect(page.locator('[data-menu-ghost]')).toHaveCount(0);
  });

  test('only fades under reduced motion', async ({ page }) => {
    const still: AnalyzeOptions = { reducedMotion: true };
    await openStory(page, 'overlays-menu--playground', { reducedMotion: true });
    const trigger = page.getByRole('button', { name: 'Options' });
    await trigger.focus();
    await smooth(page, () => page.keyboard.press('Enter'), still);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await smooth(page, () => page.keyboard.press('ArrowRight'), still);
    await smooth(page, () => page.keyboard.press('ArrowLeft'), still);
    await smooth(page, () => page.keyboard.press('Escape'), still);

    await openStory(page, 'overlays-menu--selection', { reducedMotion: true });
    await page.getByRole('button', { name: 'View' }).click();
    await settle(page);
    await smooth(
      page,
      () => page.getByRole('menuitemcheckbox', { name: 'Show hidden files' }).click(),
      still,
    );

    const area = await openContext(page, { reducedMotion: true });
    await smooth(page, () => area.click({ button: 'right', position: { x: 90, y: 20 } }), still);
    const box = (await area.boundingBox())!;
    await smooth(page, () => page.mouse.click(box.x + 10, box.y + 90, { button: 'right' }), still);
  });
});

test.describe('keyboard and focus', () => {
  test('opens from the trigger, moves with arrows, Home, End and letters', async ({ page }) => {
    await openStory(page, 'overlays-menu--playground');
    const trigger = page.getByRole('button', { name: 'Options' });
    await tabTo(page, trigger);
    await expectFocusVisible(trigger);
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await page.keyboard.press('ArrowDown');
    await expect(item(page, /New file/)).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(menus(page)).toHaveAttribute('id', (await trigger.getAttribute('aria-controls'))!);
    await page.keyboard.press('End');
    await expect(item(page, /Delete/)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(item(page, /New file/)).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(item(page, /Delete/)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(item(page, /New file/)).toBeFocused();
    await page.keyboard.press('s');
    await expect(item(page, 'Share')).toBeFocused();
    // A disabled item is reached, and does nothing.
    await page.keyboard.press('ArrowDown');
    await expect(item(page, 'Download')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menus(page)).toHaveCount(1);

    await page.keyboard.press('Escape');
    await expect(menus(page)).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await page.keyboard.press('ArrowUp');
    await expect(item(page, /Delete/)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menus(page)).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`the highlighted item shows, ${theme}`, async ({ page }) => {
      await openOptions(page, { theme });
      await settle(page);
      for (const name of [/New file/, /Delete/]) {
        const target = item(page, name);
        const other = item(page, /Duplicate/);
        await target.focus();
        await expect(target).toHaveAttribute('data-highlighted', '');
        await expect(target).not.toHaveCSS(
          'background-color',
          await other.evaluate((element) => getComputedStyle(element).backgroundColor),
        );
      }
    });
  }

  test('an item that removes its own button leaves focus nearby', async ({ page }) => {
    await openStory(page, 'overlays-menu--removes-its-button');
    for (const [name, how] of [
      ['Edit Budget.xlsx', 'keyboard'],
      ['Edit Notes.md', 'mouse'],
    ] as const) {
      const trigger = page.getByRole('button', { name });
      if (how === 'keyboard') {
        await trigger.press('Enter');
        await expect(item(page, 'Delete')).toBeFocused();
        await page.keyboard.press('Enter');
      } else {
        await trigger.click();
        await item(page, 'Delete').click();
      }
      await expect(menus(page)).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Edit Roadmap.pdf' })).toBeFocused();
    }
  });

  test('Escape in a submenu closes only the submenu; Tab closes all', async ({ page }) => {
    await openOptions(page);
    await page.keyboard.press('s');
    await page.keyboard.press('ArrowRight');
    await expect(item(page, 'Copy link')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menus(page)).toHaveCount(1);
    await expect(item(page, 'Share')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(item(page, 'Copy link')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(menus(page)).toHaveCount(0);
  });

  test('Escape in a dialog closes the menu, then the dialog', async ({ page }) => {
    await openStory(page, 'overlays-menu--in-dialog');
    await page.getByRole('button', { name: 'Edit file' }).click();
    const actions = page.getByRole('button', { name: 'Actions' });
    await actions.focus();
    await actions.press('Enter');
    await expect(item(page, /New file/)).toBeFocused();
    await settle(page);
    // Drawn over the dialog.
    await item(page, /Duplicate/).click({ trial: true });
    await page.keyboard.press('Escape');
    await expect(menus(page)).toHaveCount(0);
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(actions).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  for (const key of ['Shift+F10', 'ContextMenu']) {
    test(`${key} opens the context menu on its first item`, async ({ page }) => {
      const area = await openContext(page);
      await tabTo(page, area);
      await expectFocusVisible(area);
      await page.keyboard.press(key);
      await expect(item(page, 'Open')).toBeFocused();
      await expect(item(page, 'Open')).toHaveAttribute('data-highlighted', '');
      const box = (await area.boundingBox())!;
      await settle(page);
      const menu = (await menus(page).boundingBox())!;
      // At the middle of the area, not in a corner of the page.
      expect(Math.abs(menu.x - (box.x + box.width / 2))).toBeLessThan(8);
      await page.keyboard.press('ArrowDown');
      await expect(item(page, /Rename/)).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(menus(page)).toHaveCount(0);
      await expect(area).toBeFocused();
    });
  }

  test('a right click highlights nothing', async ({ page }) => {
    const area = await openContext(page);
    await area.focus();
    await page.keyboard.press('Shift+F10');
    await expect(item(page, 'Open')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menus(page)).toHaveCount(0);

    await area.click({ button: 'right' });
    await menus(page).waitFor();
    await settle(page);
    await expect(page.locator('[role=menu] [data-highlighted]')).toHaveCount(0);
  });

  test('removing the focused item leaves focus in the menu', async ({ page }) => {
    await openStory(page, 'overlays-menu--removable-items');
    const trigger = page.getByRole('button', { name: 'Recent files' });
    await trigger.focus();
    await trigger.press('Enter');
    await expect(item(page, 'Roadmap.pdf')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    // The next one, then the one before when there is no next.
    await expect(item(page, 'Notes.md')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(item(page, 'Roadmap.pdf')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menus(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  });

  test('a long menu scrolls to where the keyboard is', async ({ page }) => {
    await openStory(page, 'overlays-menu--long-content');
    const trigger = page.getByRole('button', { name: 'Workspaces' });
    await trigger.focus();
    await trigger.press('Enter');
    await page.keyboard.press('End');
    await expect(item(page, 'Folder 40')).toBeFocused();
    await expect(item(page, 'Folder 40')).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Home');
    await expect(item(page, /Create a new file/)).toBeInViewport({ ratio: 1 });
  });
});

test.describe('pointer', () => {
  test('a submenu stays open on the way to it', async ({ page }) => {
    await openStory(page, 'overlays-menu--playground');
    await page.getByRole('button', { name: 'Options' }).click();
    await item(page, 'Share').hover();
    await submenu(page).waitFor();
    await settle(page);
    await glideTo(page, item(page, 'Send by email'));
    await expect(submenu(page)).toHaveCount(1);
    await item(page, 'Send by email').click();
    await expect(menus(page)).toHaveCount(0);
  });

  test('a link item closes the menu', async ({ page }) => {
    await openStory(page, 'overlays-menu--long-content');
    await page.getByRole('button', { name: 'Workspaces' }).click();
    await item(page, /Donau/).click();
    await expect(menus(page)).toHaveCount(0);
    expect(page.url()).toContain('#help');
  });
});

test.describe('a footnote under a group', () => {
  test('folds away and back with the menu, and keys pass it by', async ({ page }) => {
    await openStory(page, 'overlays-menu--groups');
    await page.getByRole('button', { name: 'Issue' }).click();
    const note = page.locator('[data-menu-footnote]');
    await expect(note).toBeVisible();
    await expect(page.getByRole('group', { name: 'Share' })).toHaveAccessibleDescription(
      'Links work again once you are online.',
    );
    await settle(page);
    await page.keyboard.press('End');
    await expect(item(page, /Delete/)).toBeFocused();
    await expectNoAxeViolations(page);

    // Flipped from outside: the menu stays open and its height follows.
    const flip = () =>
      page.evaluate(() => {
        const button = [...document.querySelectorAll('button')].find((each) =>
          /^Go (on|off)line$/.test(each.textContent ?? ''),
        )!;
        button.click();
      });
    for (const shown of [0, 1]) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { menu: '[role=menu]', after: '[role=menu] [role=separator]' },
          action: flip,
        }),
        { properties: ['y', 'height'] },
      );
      await expect(note).toHaveCount(shown);
    }
  });
});

test.describe('accessibility', () => {
  test('stories with their menus open', async ({ page }) => {
    await checkStoriesA11y(page, 'Overlays/Menu', {
      // Its menus are open already, and not modal.
      prepare: async (_, story) => {
        if (story.name === 'All States') return;
        const names = {
          'Long Content': 'Workspaces',
          Selection: 'View',
          'In Dialog': 'Edit file',
          'Removable Items': 'Recent files',
          'Changing Items': 'Documents',
          'Key Shortcuts': 'Commands',
          'Removes Its Button': 'Edit Budget.xlsx',
          Groups: 'Issue',
        };
        const name = names[story.name as keyof typeof names] ?? 'Options';
        await page.getByRole('button', { name }).click();
        if (name === 'Edit file') await page.getByRole('button', { name: 'Actions' }).click();
        await page.getByRole('menu').waitFor();
      },
    });
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`the account menu with its header is accessible, ${theme}`, async ({ page }) => {
      await openStory(page, 'overlays-menu--examples', { theme });
      await page.getByRole('button', { name: 'AK, account' }).click();
      await menus(page).waitFor();
      await expectNoAxeViolations(page);
    });

    test(`highlighted danger and submenu items have contrast, ${theme}`, async ({
      page,
      browserName,
    }) => {
      await openOptions(page, { theme });
      await page.keyboard.press('End');
      await expectNoAxeViolations(page);
      await page.keyboard.press('Home');
      await page.keyboard.press('s');
      await page.keyboard.press('ArrowRight');
      // Safari needs `role="button"` on Base UI's focus guards, which sit next to
      // the submenu's trigger; axe counts them as children of the menu.
      await expectNoAxeViolations(page, {
        disableRules: browserName === 'webkit' ? ['aria-required-children'] : [],
      });
    });
  }

  test('the keys of a shortcut stand in a row, apart', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openStory(page, 'overlays-menu--key-shortcuts', { dir });
      await page.getByRole('button', { name: 'Commands' }).click();
      await settle(page);
      const caps = await item(page, /Command menu/)
        .locator('kbd')
        .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect()));
      expect(caps).toHaveLength(3);
      for (const [index, cap] of caps.slice(1).entries()) {
        // In the order they are written, in either direction of the page.
        expect(cap.x - (caps[index]!.x + caps[index]!.width)).toBeCloseTo(4, 0);
        expect(cap.y).toBe(caps[index]!.y);
      }
    }
  });

  test('items are large enough to hit', async ({ page }) => {
    await openOptions(page);
    await settle(page);
    await expectTargetSize(page.getByRole('menuitem'), 40);
  });
});

test.describe('right to left', () => {
  test('mirrors the submenu and its keys', async ({ page }) => {
    await openOptions(page, { dir: 'rtl' });
    await page.keyboard.press('s');
    await page.keyboard.press('ArrowLeft');
    await expect(item(page, 'Copy link')).toBeFocused();
    await settle(page);
    const parent = (await page.locator(targets.menu).boundingBox())!;
    const child = (await submenu(page).boundingBox())!;
    expect(child.x + child.width).toBeLessThanOrEqual(parent.x);
    await page.keyboard.press('ArrowRight');
    await expect(submenu(page)).toHaveCount(0);
    await expect(item(page, 'Share')).toBeFocused();
    // The key hint still reads ⌘N, at the start of the row.
    const hint = page.getByText('⌘N');
    await expect(hint).toHaveCSS('direction', 'ltr');
    expect((await hint.boundingBox())!.x).toBeLessThan(parent.x + parent.width / 2);
  });

  test('a context menu opens from the keyboard', async ({ page }) => {
    const area = await openContext(page, { dir: 'rtl' });
    await area.focus();
    await page.keyboard.press('Shift+F10');
    await expect(item(page, 'Open')).toBeFocused();
    await settle(page);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('rings the focused context menu area', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const area = await openContext(page);
    await tabTo(page, area);
    await expectFocusVisible(area);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`marks the highlighted item, disabled items and separators, ${theme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ forcedColors: 'active', colorScheme: theme });
      await openOptions(page, { theme });
      await settle(page);
      const first = item(page, /New file/);
      const second = item(page, /Duplicate/);
      await expect(first).toHaveCSS('outline-style', 'solid');
      await expect(first).toHaveCSS('outline-width', '2px');
      await expect(second).toHaveCSS('outline-style', 'none');
      await page.keyboard.press('ArrowDown');
      await expect(second).toHaveCSS('outline-style', 'solid');
      await expect(first).toHaveCSS('outline-style', 'none');

      const color = (locator: Locator) =>
        locator.evaluate((element) => getComputedStyle(element).color);
      expect(await color(item(page, 'Download'))).not.toBe(await color(first));

      const separator = page.getByRole('separator');
      const popup = await page
        .locator(targets.menu)
        .evaluate((element) => getComputedStyle(element).backgroundColor);
      await expect(separator).not.toHaveCSS('background-color', popup);
    });
  }
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('fits the window and scrolls', async ({ page }) => {
    await openOptions(page);
    await settle(page);
    await expectInWindow(page, page.locator(targets.menu));
    await page.keyboard.press('End');
    await expect(item(page, /Delete/)).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Home');
    await page.keyboard.press('s');
    await page.keyboard.press('ArrowRight');
    await settle(page);
    await expectInWindow(page, submenu(page));
    await expectNoHorizontalScroll(page);
  });
});

test.describe('320px', () => {
  test.use(emulate.reflow);

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`menu and submenu stay on screen, ${dir}`, async ({ page }) => {
      await openOptions(page, { dir });
      await page.keyboard.press('s');
      await page.keyboard.press(dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight');
      await settle(page);
      await expectInWindow(page, page.locator(targets.menu));
      await expectInWindow(page, submenu(page));
      await expectNoHorizontalScroll(page);
    });
  }

  test('long texts are cut, not spilled', async ({ page }) => {
    await openStory(page, 'overlays-menu--long-content');
    await page.getByRole('button', { name: 'Workspaces' }).click();
    await settle(page);
    const menu = page.locator(targets.menu);
    await expectInWindow(page, menu);
    expect(await menu.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
    await expectNoHorizontalScroll(page);
  });
});

async function expectInWindow(page: Page, locator: Locator) {
  const box = (await locator.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('taps open the menu and submenu and pick an item', async ({ page }) => {
    await openStory(page, 'overlays-menu--playground');
    await page.getByRole('button', { name: 'Options' }).tap();
    await menus(page).waitFor();
    await settle(page);
    await item(page, 'Share').tap();
    await submenu(page).waitFor();
    await settle(page);
    await item(page, 'Copy link').tap();
    await expect(menus(page)).toHaveCount(0);
  });

  test('a long press opens the context menu', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'touch events are sent through CDP');
    const area = await openContext(page);
    const box = (await area.boundingBox())!;
    const session = await page.context().newCDPSession(page);
    const point = { x: box.x + 20, y: box.y + 20 };
    await smooth(page, async () => {
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      await menus(page).waitFor();
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    });
    await expect(menus(page)).toHaveCount(1);
    await item(page, /Rename/).tap();
    await expect(menus(page)).toHaveCount(0);
  });
});

test.describe('groups and reasons', () => {
  async function openGroups(page: Page) {
    await openStory(page, 'overlays-menu--groups');
    await page.getByRole('button', { name: 'Issue' }).focus();
    await page.keyboard.press('Enter');
    await expect(menus(page)).toBeVisible();
    await settle(page);
  }

  test('reaches an unavailable item with the arrows, reads why and does nothing', async ({
    page,
  }) => {
    await openGroups(page);
    await expect(page.getByRole('group', { name: 'Share' })).toBeVisible();
    await page.keyboard.press('ArrowDown');
    const assign = item(page, 'Assign');
    await expect(assign).toBeFocused();
    await expect(assign).toHaveAttribute('aria-disabled', 'true');
    await expect(assign).toHaveAccessibleDescription('Needs a connection');
    await page.keyboard.press('Enter');
    await expect(menus(page)).toBeVisible();
    // A submenu that cannot be used does not open.
    await item(page, 'Publish').focus();
    await page.keyboard.press('ArrowRight');
    await expect(menus(page)).toHaveCount(1);
  });

  test('gives each item its full height with a reason, and fits the targets', async ({ page }) => {
    await openGroups(page);
    const plain = (await item(page, /^Duplicate/).boundingBox())!;
    const blocked = (await item(page, 'Assign').boundingBox())!;
    expect(plain.height).toBe(40);
    expect(blocked.height).toBeGreaterThan(plain.height);
    await expectTargetSize(page.getByRole('menuitem'));
  });

  test.describe('forced colours', () => {
    test.use(emulate.forcedColors);
    test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

    test('greys an unavailable item and its reason', async ({ page }) => {
      await openGroups(page);
      const assign = item(page, 'Assign');
      const gray = await assign.evaluate((node) => getComputedStyle(node).color);
      await expect(assign.locator('[data-detail]')).toHaveCSS('color', gray);
    });
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`is accessible open, in ${theme}`, async ({ page }) => {
      await openStory(page, 'overlays-menu--groups', { theme });
      await page.getByRole('button', { name: 'Issue' }).click();
      await expect(menus(page)).toBeVisible();
      await settle(page);
      await expectNoAxeViolations(page);
    });
  }
});
