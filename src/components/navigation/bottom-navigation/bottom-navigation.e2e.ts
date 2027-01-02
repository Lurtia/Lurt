// What the definition of done (docs/quality.md) asks of the bottom navigation
// in a browser.
// Not here, because it is a navigation landmark of links and buttons: nothing
// opens over the page, so there is no focus trap, return or Escape; it submits
// nothing, loads nothing and announces nothing; there is nothing to swipe; and
// it is one Tab stop per destination, so there are no arrow keys to mirror.
// The design has no disabled destination. It is made for three to five of them.
import type { Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  tabTo,
  expectOutlineOnFocusAlone,
  expectFocusVisible,
  expectNoHorizontalScroll,
  expectSmooth,
  expectTargetSize,
  openStory,
  pressTab,
  recordMotion,
  settle,
  tabSequence,
  test,
  type AnalyzeOptions,
} from '../../../test/browser';

const motion = 'navigation-bottomnavigation--motion';
const playground = 'navigation-bottomnavigation--playground';
const variants = ['tiles', 'dock', 'line'] as const;

const indicator = 'nav [data-indicator]';
const action = 'nav .motion-item';

const bar = (page: Page) => page.getByRole('navigation').locator('ul');
const item = (page: Page, name: string) => bar(page).getByRole('button', { name });
const press = (page: Page, name: string) => page.getByRole('button', { name }).click();

/** Every destination and its label, and the pill. */
const parts = {
  indicator,
  home: 'nav li:nth-child(1) > *',
  homeLabel: 'nav li:nth-child(1) [data-content] > span:last-child',
  alerts: 'nav li:nth-child(3) > *',
  alertsLabel: 'nav li:nth-child(3) [data-content] > span:last-child',
};

/** The pill lies exactly on the current destination (on its marker in the line). */
async function expectPillOnCurrent(page: Page) {
  await settle(page);
  await expect
    .poll(async () => {
      const current = page.locator('nav [aria-current]');
      const marker = current.locator('[data-marker]');
      const target = (await marker.count()) ? marker : current;
      const a = (await page.locator(indicator).boundingBox())!;
      const b = (await target.boundingBox())!;
      return Math.max(
        Math.abs(a.x - b.x),
        Math.abs(a.y - b.y),
        Math.abs(a.width - b.width),
        Math.abs(a.height - b.height),
      );
    })
    .toBeLessThan(1);
}

async function record(
  page: Page,
  targets: Record<string, string>,
  run: () => Promise<unknown>,
  options?: AnalyzeOptions,
) {
  await expectSmooth(await recordMotion(page, { targets, action: run }), options);
}

/**
 * How far the pill is from the middle of the current destination in every painted
 * frame while `run` runs and settles. Read after each paint, when the pill has
 * had the frame's layout.
 */
async function distancesFromCurrent(page: Page, run: () => Promise<unknown>) {
  const watch = await page.evaluateHandle(() => {
    const state = { distances: [] as number[], done: false };
    const tick = () => {
      const current = document.querySelector('nav [aria-current]')!;
      const target = current.querySelector('[data-marker]') ?? current;
      const pill = document.querySelector<HTMLElement>('nav [data-indicator]')!;
      // The glide runs off the main thread, and WebKit may answer with a style
      // it worked out frames ago: make it work the pill's out again.
      pill.style.setProperty('--sample', String(state.distances.length));
      const a = pill.getBoundingClientRect();
      const b = target.getBoundingClientRect();
      state.distances.push(Math.abs(a.x + a.width / 2 - b.x - b.width / 2));
      if (!state.done) requestAnimationFrame(() => setTimeout(tick));
    };
    tick();
    return state;
  });
  await run();
  await settle(page);
  return watch.evaluate((state) => {
    state.done = true;
    return state.distances;
  });
}

/**
 * How far the pill's width is from that of Home's item, at most, in every
 * painted frame while `run` runs and settles.
 */
async function widthsApart(page: Page, run: () => Promise<unknown>) {
  const watch = await page.evaluateHandle(() => {
    const state = { apart: 0, done: false };
    const tick = () => {
      const pill = document.querySelector('nav [data-indicator]');
      const home = document.querySelector('nav li:has([data-name=Home])');
      // The line's pill is its marker, which is not as wide as the item.
      if (pill && home && !home.querySelector('[data-marker]')) {
        const apart = pill.getBoundingClientRect().width - home.getBoundingClientRect().width;
        state.apart = Math.max(state.apart, Math.abs(apart));
      }
      if (!state.done) requestAnimationFrame(() => setTimeout(tick));
    };
    tick();
    return state;
  });
  await run();
  await settle(page);
  return watch.evaluate((state) => ((state.done = true), state.apart));
}

/** A pill that turns round halfway goes back on purpose. */
const turns: AnalyzeOptions = { ignore: ['backward', 'jitter', 'overshoot'], allowReturn: true };

/** Lets a running transition get part of the way. */
const partly = (page: Page) => page.waitForTimeout(250);

for (const variant of variants) {
  test.describe(variant, () => {
    test.beforeEach(async ({ page }) => {
      await openStory(page, motion, { args: { variant } });
      await settle(page);
    });

    test('the pill slides to the new destination and back', async ({ page }) => {
      await expectPillOnCurrent(page);
      await record(page, parts, () => item(page, 'Alerts').click());
      await expectPillOnCurrent(page);
      await record(page, parts, () => item(page, 'Home').click());
      await expectPillOnCurrent(page);
    });

    test('turns round halfway and survives repeated presses', async ({ page }) => {
      await record(
        page,
        parts,
        async () => {
          await item(page, 'Alerts').click();
          await partly(page);
          await item(page, 'Home').click();
        },
        turns,
      );
      await expectPillOnCurrent(page);
      await record(
        page,
        parts,
        async () => {
          for (const name of ['Projects', 'Alerts', 'Home', 'Alerts', 'Projects', 'Alerts']) {
            await item(page, name).click();
          }
        },
        turns,
      );
      await expectPillOnCurrent(page);
      await expect(page.locator(indicator)).toHaveCount(1);
    });

    test('the pill fades out without a destination and in on the next', async ({ page }) => {
      await record(page, parts, () => press(page, 'Go elsewhere'));
      await expect(page.locator('nav [aria-current]')).toHaveCount(0);
      // Not a slide from where it was: it is already on Alerts as it appears.
      await record(page, parts, () => press(page, 'Go to Alerts'));
      await expectPillOnCurrent(page);
    });

    test('a destination chosen again mid-fade keeps the pill', async ({ page }) => {
      await record(
        page,
        parts,
        async () => {
          await press(page, 'Go elsewhere');
          await partly(page);
          await press(page, 'Go to Alerts');
        },
        turns,
      );
      await expectPillOnCurrent(page);
    });

    for (const shape of variant === 'tiles' ? (['rounded', 'full'] as const) : ([null] as const)) {
      test(`the action joins and leaves ${shape ?? ''}`, async ({ page }) => {
        if (shape) await openStory(page, motion, { args: { variant, shape } });
        const targets = { action, button: 'nav [aria-label=New]', indicator, home: parts.home };
        await record(page, targets, () => press(page, 'Toggle action'));
        await expectPillOnCurrent(page);
        await record(page, targets, () => press(page, 'Toggle action'));
        await expectPillOnCurrent(page);
        await expect(page.getByRole('button', { name: 'New' })).toHaveCount(0);
      });
    }

    test('the action turns round halfway', async ({ page }) => {
      const targets = { action, indicator };
      // By its width, not by the clock: on a slow machine a press can land after
      // the action has already left.
      const halfway = (way: 'in' | 'out') =>
        page.waitForFunction(
          ([css, joining]) => {
            const width = document.querySelector(css)?.getBoundingClientRect().width ?? 0;
            return joining ? width > 30 : width < 30;
          },
          [action, way === 'in'] as const,
        );
      await record(
        page,
        targets,
        async () => {
          await press(page, 'Toggle action');
          await halfway('in');
          await press(page, 'Toggle action');
          await halfway('out');
          await press(page, 'Toggle action');
        },
        turns,
      );
      await expectPillOnCurrent(page);
      await expect(page.getByRole('button', { name: 'New' })).toHaveCount(1);
    });

    for (const [width, size] of [
      ['a wide page', { width: 1000, height: 640 }],
      ['320px', emulate.reflow.viewport],
    ] as const) {
      test(`the pill keeps up with a bar that changes width, on ${width}`, async ({ page }) => {
        await page.setViewportSize(size);
        await item(page, 'Alerts').click();
        await settle(page);
        for (let turn = 0; turn < 2; turn++) {
          const distances = await distancesFromCurrent(page, () => press(page, 'Toggle action'));
          expect(Math.max(...distances)).toBeLessThan(1.5);
        }
      });
    }

    // The pill is then the sum of two movements, so what has to hold is that it
    // only ever closes in on its destination.
    test('the action joins while the pill is on its way', async ({ page }) => {
      const distances = await distancesFromCurrent(page, async () => {
        await item(page, 'Alerts').click();
        await press(page, 'Toggle action');
      });
      const furthest = distances.indexOf(Math.max(...distances));
      distances.slice(furthest + 1).forEach((distance, index) => {
        expect(distance).toBeLessThan(distances[furthest + index]! + 1.5);
      });
      expect(distances.at(-1)).toBeLessThan(1);
      await expectPillOnCurrent(page);
    });
  });
}

const items = 'navigation-bottomnavigation--items-coming-and-going';

/**
 * The bar, the pill, the destinations that stay and the one that joins or
 * leaves. That one's button keeps its width while its item clips it, so it is
 * the item and the faded content that are watched.
 */
const around = (changing: string, ...staying: string[]) => ({
  bar: 'nav > div',
  indicator,
  item: `nav li:has([data-name=${changing}])`,
  content: `nav [data-name=${changing}] [data-content]`,
  ...Object.fromEntries(
    staying.flatMap((name) => [
      [name, `nav [data-name=${name}]`],
      [`${name} item`, `nav li:has([data-name=${name}])`],
      [`${name} content`, `nav [data-name=${name}] [data-content]`],
    ]),
  ),
});

for (const variant of variants) {
  test.describe(`${variant} destinations`, () => {
    test.beforeEach(async ({ page }) => {
      await openStory(page, items, { args: { variant } });
      await settle(page);
    });

    // Home and Alerts are there at first.
    for (const [place, name] of [
      ['in the middle', 'Projects'],
      ['at the end', 'Profile'],
    ] as const) {
      test(`one joins and leaves ${place}`, async ({ page }) => {
        const targets = around(name, 'Home', 'Alerts');
        await record(page, targets, () => press(page, `Toggle ${name}`));
        await expectPillOnCurrent(page);
        await record(page, targets, () => press(page, `Toggle ${name}`));
        await expectPillOnCurrent(page);
        await expect(bar(page).getByRole('listitem')).toHaveCount(2);
      });
    }

    // The pill follows the size of a current destination that joins or leaves,
    // and the recorder reads before it has: it is watched after paint instead.
    test('the first and current one leaves and joins', async ({ page }) => {
      await press(page, 'Toggle Projects');
      await settle(page);
      const targets: Record<string, string> = around('Home', 'Projects', 'Alerts');
      delete targets.indicator;
      await record(page, targets, () => press(page, 'Toggle Home'));
      await expect(page.locator(indicator)).toHaveCount(0);
      await record(page, targets, () => press(page, 'Toggle Home'));
      await expectPillOnCurrent(page);
      expect(await widthsApart(page, () => press(page, 'Toggle Home'))).toBeLessThan(1.5);
      expect(await widthsApart(page, () => press(page, 'Toggle Home'))).toBeLessThan(1.5);
    });

    test('turns round halfway', async ({ page }) => {
      await record(
        page,
        around('Projects', 'Home', 'Alerts'),
        async () => {
          for (let turn = 0; turn < 3; turn++) {
            await press(page, 'Toggle Projects');
            await partly(page);
          }
        },
        turns,
      );
      await expectPillOnCurrent(page);
      await expect(bar(page).getByRole('listitem')).toHaveCount(3);
      // Nothing of the movement is left on them.
      await expect(page.locator('nav li[data-moving], nav li[data-collapsed]')).toHaveCount(0);
    });

    test('turns the current one round halfway', async ({ page }) => {
      const targets: Record<string, string> = around('Home', 'Alerts');
      delete targets.indicator;
      const twice = async () => {
        for (let turn = 0; turn < 2; turn++) {
          await press(page, 'Toggle Home');
          await page.waitForTimeout(200);
        }
      };
      await record(page, targets, twice, turns);
      await expectPillOnCurrent(page);
      expect(await widthsApart(page, twice)).toBeLessThan(1.5);
    });

    test('another is chosen while the current one is folding away', async ({ page }) => {
      await record(
        page,
        { indicator },
        async () => {
          await press(page, 'Toggle Home');
          await page.waitForTimeout(200);
          // At once: a click waits for an item to stand still, which in WebKit
          // can be after the other one is gone and the pill with it.
          await item(page, 'Alerts').click({ force: true });
        },
        turns,
      );
      await expectPillOnCurrent(page);
    });

    // The one chosen comes towards where the pill started from as the other
    // folds away: the pill must not be carried past there, out of the bar.
    test('the pill does not swing back past a destination that is folding away', async ({
      page,
    }) => {
      const recording = await recordMotion(page, {
        targets: { indicator, bar: 'nav ul' },
        action: async () => {
          await press(page, 'Toggle Home');
          await page.waitForTimeout(200);
          await item(page, 'Alerts').click({ force: true });
        },
      });
      const along = recording.frames.flatMap(({ targets }) =>
        targets.indicator ? [targets.indicator.x - targets.bar!.x] : [],
      );
      expect(Math.min(...along)).toBeGreaterThan(-2);
    });

    test('one that has just joined is chosen while unfolding', async ({ page }) => {
      await record(
        page,
        { indicator },
        async () => {
          await press(page, 'Toggle Profile');
          await page.waitForTimeout(150);
          await item(page, 'Profile').click({ force: true });
        },
        turns,
      );
      await expectPillOnCurrent(page);
    });

    test('joins and leaves from right to left', async ({ page }) => {
      await openStory(page, items, { dir: 'rtl', args: { variant } });
      await settle(page);
      // Without the pill: the bar grows towards the start, so the current
      // destination moves, and the recorder reads before the pill is placed.
      const targets: Record<string, string> = around('Projects', 'Home', 'Alerts');
      delete targets.indicator;
      await record(page, targets, () => press(page, 'Toggle Projects'));
      await record(page, targets, () => press(page, 'Toggle Projects'));
      for (let turn = 0; turn < 2; turn++) {
        const distances = await distancesFromCurrent(page, () => press(page, 'Toggle Projects'));
        expect(Math.max(...distances)).toBeLessThan(1.5);
      }
      await expectPillOnCurrent(page);
    });

    test('on a 320px page it unfolds to the width it settles on', async ({ page }) => {
      await page.setViewportSize(emulate.reflow.viewport);
      await press(page, 'Toggle Projects');
      await settle(page);
      const targets = around('Profile', 'Home', 'Projects', 'Alerts');
      await record(page, targets, () => press(page, 'Toggle Profile'));
      await expectPillOnCurrent(page);
      await expectNoHorizontalScroll(page);
    });
  });
}

test('focus in a destination that leaves goes to the current one', async ({ page }) => {
  await openStory(page, items);
  await press(page, 'Toggle Projects');
  await item(page, 'Projects').focus();
  // Not a click, which would take the focus away itself.
  await page.getByRole('button', { name: 'Toggle Projects' }).dispatchEvent('click');
  await expect(item(page, 'Home')).toBeFocused();
});

test('the action cross-fades from one screen’s to the next', async ({ page }) => {
  await openStory(page, 'navigation-bottomnavigation--action-coming-and-going');
  await item(page, 'Projects').click();
  await settle(page);
  const targets = {
    action,
    plus: 'nav .motion-item .lucide-plus',
    check: 'nav .motion-item .lucide-check',
  };
  await record(page, targets, () => item(page, 'Alerts').click());
  await record(page, targets, () => item(page, 'Projects').click());
  await expect(page.locator('nav .motion-item svg')).toHaveCount(1);
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  for (const variant of variants) {
    test(`${variant} fades from one destination to the next, nothing moves`, async ({ page }) => {
      await openStory(page, motion, { args: { variant } });
      await settle(page);
      const targets = { home: parts.home, alerts: parts.alerts };
      await record(page, targets, () => item(page, 'Alerts').click(), { reducedMotion: true });
      await record(page, targets, () => press(page, 'Go elsewhere'), { reducedMotion: true });
      await expect(page.locator(indicator)).toBeHidden();

      // The destination paints itself and fades, in the line by its marker.
      const painted = (name: string) =>
        item(page, name).evaluate((element, line) => {
          const style = line
            ? getComputedStyle(element.querySelector('[data-marker]')!)
            : getComputedStyle(element, '::before');
          return style.backgroundColor;
        }, variant === 'line');
      const accent = await page.evaluate(() => {
        const probe = document.body.appendChild(document.createElement('span'));
        probe.style.color = 'var(--lurt-accent)';
        const { color } = getComputedStyle(probe);
        probe.remove();
        return color;
      });
      await press(page, 'Go to Alerts');
      expect(
        await page.evaluate(() =>
          document
            .getAnimations()
            .map((animation) => (animation as CSSTransition).transitionProperty),
        ),
      ).toContain('background-color');
      await settle(page);
      expect(await painted('Alerts')).toBe(accent);
      expect(await painted('Home')).not.toBe(accent);
    });

    test(`${variant} fades a destination in and out, nothing moves`, async ({ page }) => {
      await openStory(page, items, { args: { variant } });
      await settle(page);
      const targets = { content: 'nav [data-name=Profile] [data-content]' };
      const reduced = { reducedMotion: true };
      await record(page, targets, () => press(page, 'Toggle Profile'), reduced);
      await record(page, targets, () => press(page, 'Toggle Profile'), reduced);
      await expect(bar(page).getByRole('listitem')).toHaveCount(2);
    });

    test(`${variant} fades the action in and out`, async ({ page }) => {
      await openStory(page, motion, { args: { variant } });
      const targets = { action, button: 'nav [aria-label=New]' };
      await record(page, targets, () => press(page, 'Toggle action'), { reducedMotion: true });
      await record(page, targets, () => press(page, 'Toggle action'), { reducedMotion: true });
    });
  }
});

test('Tab goes through the destinations and the action, Enter and Space choose', async ({
  page,
}) => {
  await openStory(page, motion);
  await press(page, 'Toggle action');
  await page.getByRole('button', { name: 'Toggle action' }).focus();
  expect(await tabSequence(page, 4)).toEqual([
    'button "Home"',
    'button "Projects"',
    'button "Alerts"',
    'button "New"',
  ]);
  await pressTab(page, { shift: true });
  await page.keyboard.press('Enter');
  await expect(item(page, 'Alerts')).toHaveAttribute('aria-current', 'page');
  await pressTab(page, { shift: true });
  await page.keyboard.press('Space');
  await expect(item(page, 'Projects')).toHaveAttribute('aria-current', 'page');
});

for (const theme of ['light', 'dark'] as const) {
  for (const variant of variants) {
    test(`focus is visible in ${variant}, ${theme}`, async ({ page }) => {
      await openStory(page, motion, { theme, args: { variant } });
      await press(page, 'Toggle action');
      await page.getByRole('button', { name: 'Toggle action' }).focus();
      for (const name of ['Home', 'Projects', 'Alerts', 'New']) {
        await pressTab(page);
        await settle(page);
        await expectFocusVisible(page.getByRole('button', { name, exact: true }));
      }
    });
  }
}

test('focus moves to the current destination when the focused action leaves', async ({ page }) => {
  await openStory(page, motion);
  await press(page, 'Toggle action');
  await page.getByRole('button', { name: 'New' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'New' })).toHaveCount(0);
  await expect(item(page, 'Home')).toBeFocused();
});

for (const theme of ['light', 'dark'] as const) {
  test(`hover is visible, ${theme}`, async ({ page }) => {
    await openStory(page, playground, { theme });
    for (const variant of variants) {
      await openStory(page, playground, { theme, args: { variant } });
      const target = item(page, 'Projects');
      const box = (await target.boundingBox())!;
      const shot = () => page.screenshot({ clip: box, animations: 'disabled' });
      const rest = await shot();
      await target.hover();
      await settle(page);
      expect((await shot()).equals(rest), `${variant} hover changes nothing`).toBe(false);
    }
  });
}

test('every story is accessible in both themes', async ({ page }) => {
  await checkStoriesA11y(page, 'Navigation/BottomNavigation');
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  /** What the pixels of an element are, to tell the current destination apart. */
  const background = (page: Page, name: string, line: boolean) =>
    item(page, name).evaluate((element, isLine) => {
      const style = isLine
        ? getComputedStyle(element.querySelector('[data-marker]')!)
        : getComputedStyle(element, '::before');
      return style.backgroundColor;
    }, line);

  for (const variant of variants) {
    test(`the current destination stands out in ${variant}`, async ({ page }) => {
      await openStory(page, motion, { args: { variant } });
      await settle(page);
      await expect(page.locator(indicator)).toBeHidden();
      const line = variant === 'line';
      const current = await background(page, 'Home', line);
      expect(current).not.toBe(await background(page, 'Projects', line));
      await item(page, 'Projects').click();
      await settle(page);
      expect(await background(page, 'Projects', line)).toBe(current);
      expect(await background(page, 'Home', line)).not.toBe(current);
    });

    test(`the bar keeps an edge in ${variant}`, async ({ page }) => {
      await openStory(page, motion, { args: { variant } });
      const style = await page
        .locator('nav > div')
        .first()
        .evaluate((element) => getComputedStyle(element).outlineStyle);
      expect(style).toBe('solid');
    });
  }

  test('draws an outline on a destination on focus alone', async ({ page }) => {
    for (const variant of variants) {
      await openStory(page, motion, { args: { variant } });
      const projects = item(page, 'Projects');
      await expectOutlineOnFocusAlone(projects, () => tabTo(page, projects));
      await expectFocusVisible(projects);
    }
  });

  test('a disabled action reads as disabled', async ({ page }) => {
    await openStory(page, 'navigation-bottomnavigation--disabled-action');
    const [color, gray] = await page.getByRole('button', { name: 'New' }).evaluate((element) => {
      const probe = document.body.appendChild(document.createElement('span'));
      probe.style.color = 'GrayText';
      const gray = getComputedStyle(probe).color;
      probe.remove();
      return [getComputedStyle(element).color, gray];
    });
    expect(color).toBe(gray);
  });
});

test.describe('right to left', () => {
  for (const shape of ['rounded', 'full'] as const) {
    test(`the outer corners of ${shape} tiles are outside`, async ({ page }) => {
      await openStory(page, playground, { dir: 'rtl', args: { shape } });
      const radius = shape === 'full' ? '30px' : '16px';
      const corners = (name: string) =>
        item(page, name).evaluate((element) => {
          const style = getComputedStyle(element);
          return [style.borderTopLeftRadius, style.borderTopRightRadius];
        });
      // The first destination is on the right.
      expect(await corners('Home')).toEqual(['6px', radius]);
      expect(await corners('Profile')).toEqual([radius, '6px']);
      const [home, profile] = await Promise.all(
        ['Home', 'Profile'].map(async (name) => (await item(page, name).boundingBox())!.x),
      );
      expect(home!).toBeGreaterThan(profile!);
    });
  }

  for (const variant of variants) {
    test(`${variant} puts the pill on the current destination`, async ({ page }) => {
      await openStory(page, motion, { dir: 'rtl', args: { variant } });
      await expectPillOnCurrent(page);
      await record(page, parts, () => item(page, 'Alerts').click());
      await expectPillOnCurrent(page);
      const targets = { action, indicator };
      await record(page, targets, () => press(page, 'Toggle action'));
      await record(page, targets, () => press(page, 'Toggle action'));
      await expectPillOnCurrent(page);
    });
  }
});

/** Nothing of the bar is outside the page or on top of a neighbour. */
async function expectAllInside(page: Page) {
  await expectNoHorizontalScroll(page);
  const problems = await page.locator('nav').evaluateAll((navs) =>
    navs.flatMap((nav) => {
      const out: string[] = [];
      const width = document.documentElement.clientWidth;
      const boxes = [...nav.querySelectorAll('li > *, .motion-item button')].map((element) => ({
        name: element.getAttribute('aria-label') ?? element.textContent,
        rect: element.getBoundingClientRect(),
        element,
      }));
      boxes.forEach(({ name, rect, element }, index) => {
        if (rect.left < -0.5 || rect.right > width + 0.5) out.push(`${name} leaves the page`);
        if (element.scrollWidth > element.clientWidth + 1) out.push(`${name} overflows`);
        const next = boxes[index + 1]?.rect;
        if (next && next.left < rect.right - 0.5 && next.right > rect.left + 0.5)
          out.push(`${name} overlaps the next`);
      });
      return out;
    }),
  );
  expect(problems).toEqual([]);
}

for (const [name, settings] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);

    for (const variant of variants) {
      test(`${variant} fits, with and without the action`, async ({ page }) => {
        await openStory(page, motion, { args: { variant } });
        await expectAllInside(page);
        await press(page, 'Toggle action');
        await settle(page);
        await expectAllInside(page);
        await expectPillOnCurrent(page);
      });
    }

    for (const dir of ['ltr', 'rtl'] as const) {
      test(`long labels wrap, ${dir}`, async ({ page }) => {
        await openStory(page, 'navigation-bottomnavigation--long-content', { dir });
        await expectAllInside(page);
      });
    }
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('taps choose, on targets large enough', async ({ page }) => {
    for (const variant of variants) {
      await openStory(page, motion, { args: { variant } });
      await page.getByRole('button', { name: 'Toggle action' }).tap();
      await settle(page);
      await expectTargetSize(page.locator('nav button'), 44);
      await item(page, 'Alerts').tap();
      await expect(item(page, 'Alerts')).toHaveAttribute('aria-current', 'page');
      await expectPillOnCurrent(page);
    }
  });
});

test.describe('safe area', () => {
  // Only Chromium can be given one: elsewhere env() stays 0.
  test.skip(({ browserName }) => browserName !== 'chromium', 'needs the Chrome DevTools Protocol');

  test('the line grows over it and keeps its destinations clear', async ({ page }) => {
    await openStory(page, 'navigation-bottomnavigation--playground', { args: { variant: 'line' } });
    const bar = page.locator('nav[aria-label=Main] > div:first-child');
    const destination = bar.getByRole('link').or(bar.getByRole('button')).first();
    const measure = async () => {
      const outer = (await bar.boundingBox())!;
      const inner = (await destination.boundingBox())!;
      return {
        height: outer.height,
        above: inner.y - outer.y,
        below: outer.y + outer.height - (inner.y + inner.height),
      };
    };
    const without = await measure();
    expect(without.height).toBe(80);

    const session = await page.context().newCDPSession(page);
    const inset = (bottom: number) =>
      session.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom } });
    await inset(34);
    await expect.poll(async () => (await measure()).height).toBe(106);
    const clear = await measure();
    expect(clear.above).toBe(without.above);
    expect(clear.below).toBe(without.below - 8 + 34);
    // An inset smaller than the design's own padding changes nothing.
    await inset(5);
    await expect.poll(async () => (await measure()).height).toBe(80);
  });
});

test('the icons of tiles stay in a line where a label takes two', async ({ page }) => {
  await openStory(page, 'navigation-bottomnavigation--long-content');
  const tops = await page
    .getByRole('navigation', { name: 'Long labels, tiles' })
    .locator('li [data-content] > span:first-child')
    .evaluateAll((icons) => icons.map((icon) => icon.getBoundingClientRect().top));
  expect(tops.length).toBeGreaterThan(3);
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(0.5);
});
