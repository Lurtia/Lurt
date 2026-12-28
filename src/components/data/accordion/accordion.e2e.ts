// Accordion in real browsers. Not covered here: what a screen reader says, which
// needs a person with NVDA and VoiceOver. It holds no popup, takes no swipe and,
// since APG dropped them, no arrow keys.
import type { Locator, Page } from '@playwright/test';

import {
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
  tabTo,
  test,
} from '../../../test/browser';

const variants = ['tiles', 'plain'] as const;

const item = (key: string) => `#storybook-root [data-list-key$=${key}]`;
const panel = (key: string) => `${item(key)} > [data-slot=accordion-panel]`;
const under = '#storybook-root p.text-body-md:last-child';

/** What moves when a section opens, closes or changes. */
const targets = {
  billing: item('billing'),
  billingPanel: panel('billing'),
  team: item('team'),
  export: item('export'),
  under,
};

const title = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const billing = (page: Page) => title(page, 'How does billing work?');
const team = (page: Page) => title(page, 'Can I invite my team?');
const nested = (page: Page) => title(page, 'Where else can I read more?');
const button = (page: Page, name: string) => () => page.getByRole('button', { name }).click();

/**
 * Notes every transition that starts on the element from now on, however short:
 * a busy machine can miss one that it only looks for afterwards.
 */
async function transitionsOf(locator: Locator) {
  const names = await locator.evaluateHandle((element) => {
    const started: string[] = [];
    element.addEventListener('transitionrun', (event) => {
      if (event.target === element) started.push((event as TransitionEvent).propertyName);
    });
    return started;
  });
  return () => names.jsonValue();
}

/** Turning back is meant to move against the first direction. */
const turning = { ignore: ['jitter', 'backward'] as const };

/** A target that is not on the page during a recording is not looked for. */
const only = <Name extends keyof typeof targets>(...names: Name[]) =>
  Object.fromEntries(names.map((name) => [name, targets[name]]));

/**
 * Waits until the element is part of the way open or closed, however slowly a
 * busy machine gets there: a fixed pause can miss it.
 */
const partway = (page: Page, selector: string) =>
  page.waitForFunction((css) => {
    const element = document.querySelector<HTMLElement>(css);
    const height = element?.offsetHeight ?? 0;
    return height > 8 && height < element!.scrollHeight - 8;
  }, selector);

for (const variant of variants) {
  test.describe(variant, () => {
    const motion = (page: Page) =>
      openStory(page, 'data-accordion--motion', { args: { variant } });

    test('opens, switches and closes smoothly', async ({ page }) => {
      await motion(page);
      const record = async (names: (keyof typeof targets)[], action: () => Promise<unknown>) =>
        expectSmooth(await recordMotion(page, { targets: only(...names), action }));

      await record(['billing', 'billingPanel', 'team', 'export', 'under'], () =>
        billing(page).click(),
      );
      await record(['billing', 'billingPanel', 'team', 'export', 'under'], () =>
        team(page).click(),
      );
      await record(['team', 'export', 'under'], () => team(page).click());
      await expect(page.locator(panel('team'))).toHaveCount(0);
    });

    test('turns around halfway without a jump', async ({ page }) => {
      await motion(page);
      const twice = async () => {
        await billing(page).click();
        await partway(page, panel('billing'));
        await billing(page).click();
      };
      const names = only('billing', 'billingPanel', 'team', 'under');

      // Opening, then closing again; closing, then opening again.
      await expectSmooth(await recordMotion(page, { targets: names, action: twice }), {
        ignore: [...turning.ignore],
      });
      await billing(page).click();
      await settle(page);
      await expectSmooth(await recordMotion(page, { targets: names, action: twice }), {
        ignore: [...turning.ignore],
      });
    });

    test('keeps up with a title pressed again and again', async ({ page }) => {
      await motion(page);
      await expectSmooth(
        await recordMotion(page, {
          targets: only('billing', 'under'),
          action: async () => {
            for (let press = 0; press < 5; press++) {
              await billing(page).click();
              await page.waitForTimeout(90);
            }
          },
        }),
        { ignore: [...turning.ignore] },
      );
      await expect(billing(page)).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator(panel('billing'))).toHaveAttribute('style', /height: auto/);
    });

    test('eases an open answer to its new height, both ways', async ({ page }) => {
      await motion(page);
      await billing(page).click();
      await settle(page);
      const names = only('billing', 'billingPanel', 'team', 'export', 'under');

      for (let step = 0; step < 2; step++) {
        await expectSmooth(
          await recordMotion(page, { targets: names, action: button(page, 'Toggle more text') }),
        );
        await expect(page.locator(panel('billing'))).toHaveAttribute('style', /height: auto/);
      }

      // Back again before it got there.
      const twice = async () => {
        await page.getByRole('button', { name: 'Toggle more text' }).click();
        await page.waitForTimeout(350);
        await page.getByRole('button', { name: 'Toggle more text' }).click();
      };
      await expectSmooth(await recordMotion(page, { targets: names, action: twice }), {
        ignore: [...turning.ignore],
      });
      await expect(page.locator(panel('billing'))).toHaveAttribute('style', /height: auto/);
    });

    test('eases content React does not know about', async ({ page }) => {
      await motion(page);
      await billing(page).click();
      await settle(page);
      // As an image that loads or a child with its own state would.
      await expectSmooth(
        await recordMotion(page, {
          targets: only('billingPanel', 'team', 'under'),
          action: () =>
            page.locator(`${panel('billing')} > div`).evaluate((content) => {
              const block = document.createElement('div');
              block.style.height = '80px';
              // After the recorder's own frame callback: it measures before the
              // ResizeObserver runs, on a layout that is never painted.
              requestAnimationFrame(() => content.append(block));
            }),
        }),
      );
    });

    test('takes a change while it opens and a close while it resizes', async ({ page }) => {
      await motion(page);
      const names = only('billing', 'under');
      await expectSmooth(
        await recordMotion(page, {
          targets: names,
          action: async () => {
            await billing(page).click();
            await page.waitForTimeout(300);
            await page.getByRole('button', { name: 'Toggle more text' }).click();
          },
        }),
      );
      await expect(page.locator(panel('billing'))).toHaveAttribute('style', /height: auto/);
      await expectSmooth(
        await recordMotion(page, {
          targets: names,
          action: async () => {
            await page.getByRole('button', { name: 'Toggle more text' }).click();
            await page.waitForTimeout(300);
            await billing(page).click();
          },
        }),
        { ignore: [...turning.ignore] },
      );
    });

    test('follows a nested accordion without a second animation', async ({ page }) => {
      await motion(page);
      const names = { nested: item('nested'), under };
      const record = async (action: () => Promise<unknown>) =>
        expectSmooth(await recordMotion(page, { targets: names, action }));

      await record(() => nested(page).click());
      await record(() => title(page, 'In the docs').click());
      await record(() => title(page, 'On the blog').click());
      await record(() => title(page, 'On the blog').click());
    });

    test('lets items in the middle and at the end come and go', async ({ page }) => {
      await motion(page);
      const record = async (names: (keyof typeof targets)[], name: string) =>
        expectSmooth(
          await recordMotion(page, { targets: only(...names), action: button(page, name) }),
        );

      await record(['billing', 'team', 'export', 'under'], 'Toggle the second item');
      await record(['billing', 'team', 'export', 'under'], 'Toggle the second item');
      // An open one too.
      await team(page).click();
      await settle(page);
      await record(['team', 'export', 'under'], 'Toggle the second item');
      await record(['export', 'under'], 'Toggle the last item');
      await record(['export', 'under'], 'Toggle the last item');
    });

    test('turns an item around on its way out or in', async ({ page }) => {
      await motion(page);
      for (const [name, key] of [
        ['Toggle the second item', 'team'],
        ['Toggle the last item', 'export'],
      ] as const) {
        const twice = async () => {
          await page.getByRole('button', { name }).click();
          await partway(page, item(key));
          await page.getByRole('button', { name }).click();
        };
        // Gone and back, then back and gone.
        for (let round = 0; round < 2; round++) {
          await expectSmooth(
            await recordMotion(page, { targets: only(key, 'under'), action: twice }),
            { ignore: [...turning.ignore] },
          );
          await page.getByRole('button', { name }).click();
          await settle(page);
        }
        await expect(page.locator(item(key))).toHaveCount(1);
      }
    });

    test('only fades with reduced motion', async ({ page }) => {
      await openStory(page, 'data-accordion--motion', { args: { variant }, reducedMotion: true });
      const record = async (names: (keyof typeof targets)[], action: () => Promise<unknown>) =>
        expectSmooth(await recordMotion(page, { targets: only(...names), action }), {
          reducedMotion: true,
        });

      await record(['billing', 'billingPanel', 'under'], () => billing(page).click());
      await record(['billing', 'billingPanel', 'under'], button(page, 'Toggle more text'));
      // One section for another: the old answer fades out, then its room goes to
      // the new one in a single step, and that fades in.
      const swap = await recordMotion(page, {
        targets: only('billing', 'team', 'export', 'under'),
        action: () => team(page).click(),
      });
      expectSmooth(swap, { reducedMotion: true, ignore: ['moved'] });
      for (const name of ['team', 'export', 'under']) {
        const places = swap.frames.map((frame) => Math.round(frame.targets[name]!.y));
        expect(new Set(places).size, `places of ${name}`).toBeLessThanOrEqual(2);
      }
      expect(await page.locator(item('team')).evaluate((e) => e.getAnimations().length)).toBe(0);
      await record(['team', 'export', 'under'], button(page, 'Toggle the second item'));
      await record(['export', 'under'], button(page, 'Toggle the second item'));
      await record(['team', 'under'], () => team(page).click());
    });

    test('keeps an answer in place when a switch is taken back', async ({ page }) => {
      await openStory(page, 'data-accordion--motion', { args: { variant }, reducedMotion: true });
      await billing(page).click();
      await settle(page);
      // Slow enough to press again while the old answer is fading.
      await page.addStyleTag({ content: ':root { --lurt-duration-base: 2s !important }' });
      const height = () => page.locator(panel('billing')).evaluate((e) => e.clientHeight);
      const before = await height();
      await team(page).click();
      await expect(page.locator(panel('team'))).toHaveCSS('height', '0px');
      await billing(page).click();
      expect(await height()).toBe(before);
      await expect(page.locator(panel('team'))).toHaveCount(0);
      expect(await height()).toBe(before);
    });

    test('takes its chevron and icons along with reduced motion', async ({ page }) => {
      await openStory(page, 'data-accordion--motion', { args: { variant }, reducedMotion: true });
      const icon = `${item('billing')} [data-slot=accordion-trigger] > span[aria-hidden] > *`;
      const names = { closed: `${icon}:first-child`, open: `${icon}:last-child` };
      for (let step = 0; step < 2; step++) {
        // A chevron that snaps over would be a jump of its opacity.
        expectSmooth(
          await recordMotion(page, { targets: names, action: () => billing(page).click() }),
          { reducedMotion: true },
        );
      }
    });

    test('lets the focus ring of a first control out of an open answer', async ({ page }) => {
      await openStory(page, 'data-accordion--in-form', { args: { variant } });
      const answer = page.getByRole('region', { name: 'Email' });
      await expect(answer).toHaveCSS('overflow-y', 'visible');
      const first = page.getByRole('button', { name: 'Send a test email' });
      await tabTo(page, first);
      await expectFocusVisible(first);

      // While it moves, it clips.
      await page.addStyleTag({ content: ':root { --lurt-duration-base: 5s !important }' });
      await title(page, 'Profile').click();
      const opening = page.getByRole('region', { name: 'Profile' });
      await expect(opening).toHaveCSS('overflow-y', 'hidden');
      await title(page, 'Email').click();
      await expect(answer).toHaveCSS('overflow-y', 'hidden');
    });

    test('cross-fades a title that changes and eases to its height', async ({ page }) => {
      await openStory(page, 'data-accordion--motion', { args: { variant } });
      for (let step = 0; step < 2; step++) {
        expectSmooth(
          await recordMotion(page, {
            targets: only('billing', 'team', 'under'),
            action: button(page, 'Rename the first item'),
          }),
        );
      }
      // The old text is still there while the new one fades in.
      await page.addStyleTag({ content: ':root { --lurt-duration-quick: 5s !important }' });
      await page.getByRole('button', { name: 'Rename the first item' }).click();
      const texts = page.locator(`${item('billing')} [data-slot=accordion-trigger] > span:not([aria-hidden]) > span`);
      await expect(texts).toHaveCount(2);
    });

    test('fades to and from disabled', async ({ page }) => {
      await openStory(page, 'data-accordion--in-form', { args: { variant } });
      // The answer's own text, which only a transition on it keeps from snapping.
      const faded = await transitionsOf(page.locator('[data-slot=accordion-panel] > div').first());
      await page.getByRole('button', { name: 'Lock the settings' }).click();
      await expect.poll(faded).toContain('color');
    });

    for (const theme of ['light', 'dark'] as const) {
      test(`shows keyboard focus and is accessible open, ${theme}`, async ({ page }) => {
        await openStory(page, 'data-accordion--motion', { args: { variant }, theme });
        await tabTo(page, billing(page));
        await expectFocusVisible(billing(page));
        await page.keyboard.press('Enter');
        await pressTab(page);
        await expectFocusVisible(team(page));
        await page.keyboard.press('Space');
        await expect(team(page)).toHaveAttribute('aria-expanded', 'true');
        await settle(page);
        await expectNoAxeViolations(page);
      });
    }
  });
}

test('cross-fades plus and minus, scaling with the fade', async ({ page }) => {
  await openStory(page, 'data-accordion--motion', { args: { variant: 'plain' } });
  const icon = `${item('billing')} [data-slot=accordion-trigger] > span[aria-hidden] > span`;
  const names = { plus: `${icon}:first-child`, minus: `${icon}:last-child` };
  for (let step = 0; step < 2; step++) {
    // A scale that snaps would be a jump of the icon's size.
    await expectSmooth(
      await recordMotion(page, { targets: names, action: () => billing(page).click() }),
    );
  }
});

test('turns the chevron and fades the line of a new last item', async ({ page }) => {
  const animated = (selector: string) =>
    page.locator(selector).evaluate((element) =>
      element
        .getAnimations({ subtree: true })
        .map((animation) => [
          (animation.effect as KeyframeEffect).pseudoElement ?? '',
          (animation as CSSTransition).transitionProperty,
        ])
        .map((parts) => parts.join(' ').trim()),
    );

  await openStory(page, 'data-accordion--motion');
  await billing(page).click();
  expect(await animated(`${item('billing')} [data-slot=accordion-trigger] svg:first-child`)).toContain(
    'rotate',
  );

  await openStory(page, 'data-accordion--motion', { args: { variant: 'plain' } });
  const line = () =>
    page
      .locator(item('nested'))
      .evaluate((element) => getComputedStyle(element, '::after').opacity);
  expect(await line()).toBe('1');
  await page.getByRole('button', { name: 'Toggle the last item' }).click();
  expect(await animated(item('nested'))).toContain('::after opacity');
  await expect.poll(line).toBe('0');
});

test('eases the margin of a title that becomes the first or stops being it', async ({ page }) => {
  await openStory(page, 'data-accordion--removable', { args: { variant: 'plain' } });
  await billing(page).click();
  const eased = await transitionsOf(team(page));
  await page.getByRole('button', { name: 'Remove this question' }).click();
  await expect.poll(eased).toEqual(expect.arrayContaining(['margin-top', 'min-height']));
});

test('does not let anyone into an answer on its way out', async ({ page }) => {
  await openStory(page, 'data-accordion--controlled');
  await billing(page).click();
  await settle(page);
  // Slow enough to press keys while it closes.
  await page.addStyleTag({ content: ':root { --lurt-duration-base: 5s !important }' });
  await billing(page).click();
  await expect(page.locator(panel('billing'))).toHaveAttribute('inert');
  await pressTab(page);
  await expect(team(page)).toBeFocused();
  // And it can be used again once it is back.
  await billing(page).click();
  await expect(page.locator(panel('billing'))).not.toHaveAttribute('inert');
});

for (const variant of variants) {
  test(`hands focus on when an answer closes or goes, ${variant}`, async ({ page }) => {
    await openStory(page, 'data-accordion--controlled', { args: { variant } });
    await tabTo(page, billing(page));
    await page.keyboard.press('Enter');
    const done = page.getByRole('button', { name: 'Got it' });
    await tabTo(page, done);
    await page.keyboard.press('Enter');
    await expect(billing(page)).toBeFocused();
    await expectFocusVisible(billing(page));

    await openStory(page, 'data-accordion--removable', { args: { variant } });
    await tabTo(page, team(page));
    await page.keyboard.press('Enter');
    await tabTo(page, page.getByRole('button', { name: 'Remove this question' }));
    await page.keyboard.press('Enter');
    const next = title(page, 'Is there a dark theme?');
    await expect(next).toBeFocused();
    await expect(team(page)).toHaveCount(0);
    await expect(next).toBeFocused();
    // Its corners ease to those of its new place.
    await settle(page);
    await expectFocusVisible(next);
  });
}

for (const variant of variants) {
  test(`closes the gap of a removed first item, ${variant}`, async ({ page }) => {
    await openStory(page, 'data-accordion--removable', { args: { variant } });
    await billing(page).click();
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { team: item('team'), dark: item('dark') },
        action: button(page, 'Remove this question'),
      }),
    );
  });
}

test('opens a kept answer as smoothly the second time', async ({ page }) => {
  await openStory(page, 'data-accordion--playground', { args: { keepMounted: true } });
  const names = { item: item('billing'), team: item('team') };
  for (let press = 0; press < 3; press++) {
    await expectSmooth(
      await recordMotion(page, { targets: names, action: () => billing(page).click() }),
    );
  }
  await expect(page.locator(panel('billing'))).not.toHaveAttribute('inert');
  await expect(page.locator(panel('team'))).toBeHidden();
  await expect(page.locator(panel('team'))).not.toHaveAttribute('inert');
});

test('lets a kept answer wait its turn each time, with reduced motion', async ({ page }) => {
  await openStory(page, 'data-accordion--playground', {
    args: { keepMounted: true },
    reducedMotion: true,
  });
  await billing(page).click();
  await settle(page);
  // There and back, twice: what waited before has to wait again.
  for (const [next, key] of [
    [team, 'team'],
    [billing, 'billing'],
    [team, 'team'],
    [billing, 'billing'],
  ] as const) {
    const swap = await recordMotion(page, {
      targets: { under: item('export') },
      action: () => next(page).click(),
    });
    const places = swap.frames.map((frame) => Math.round(frame.targets.under!.y));
    expect(new Set(places).size).toBeLessThanOrEqual(2);
    await expect(page.locator(panel(key))).toHaveCSS('opacity', '1');
    expect(await page.locator(panel(key)).evaluate((e) => e.clientHeight)).toBeGreaterThan(0);
  }
});

test('stays still when only the width changes', async ({ page }) => {
  await openStory(page, 'data-accordion--long-content');
  const answer = page.getByRole('region');
  const before = (await answer.boundingBox())!;
  await page.setViewportSize({ width: 320, height: 640 });
  await expect
    .poll(async () => (await answer.boundingBox())!.height)
    .toBeGreaterThan(before.height);
  expect(await answer.evaluate((element) => element.getAnimations().length)).toBe(0);
});

test('mirrors right to left', async ({ page }) => {
  await openStory(page, 'data-accordion--long-content', { dir: 'rtl' });
  for (const heading of await page.getByRole('heading').all()) {
    const text = (await heading.locator('button > span:not([aria-hidden])').boundingBox())!;
    const icon = (await heading.locator('button > [aria-hidden]').boundingBox())!;
    const box = (await heading.boundingBox())!;
    expect(icon.x + icon.width).toBeLessThanOrEqual(text.x);
    expect(icon.x - box.x).toBeCloseTo(16, 0);
    expect(box.x + box.width - (text.x + text.width)).toBeCloseTo(20, 0);
    await expect(heading.locator('button')).toHaveCSS('text-align', 'start');
  }
});

for (const [name, settings] of [
  ['200% zoom', emulate.zoom200],
  ['320px', emulate.reflow],
] as const) {
  test.describe(name, () => {
    test.use(settings);

    for (const variant of variants) {
      test(`wraps long words and titles, ${variant}`, async ({ page }) => {
        await openStory(page, 'data-accordion--long-content', { args: { variant } });
        await expectNoHorizontalScroll(page);
        await expectTargetSize(page.getByRole('button'));
        const cut = await page
          .locator('#storybook-root [data-slot=accordion-trigger] > span, [role=region] > div')
          .evaluateAll((all) => all.filter((node) => node.scrollWidth > node.clientWidth + 1));
        expect(cut).toHaveLength(0);
      });
    }
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('opens and closes with taps', async ({ page }) => {
    await openStory(page, 'data-accordion--playground');
    await expectTargetSize(page.getByRole('button'));
    await billing(page).tap();
    await expect(page.getByRole('region')).toBeVisible();
    await billing(page).tap();
    await expect(page.getByRole('region')).toHaveCount(0);
  });
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  const color = (page: Page, selector: string, property: string, pseudo?: string) =>
    page
      .locator(selector)
      .first()
      .evaluate(
        (element, [name, part]) => getComputedStyle(element, part).getPropertyValue(name!),
        [property, pseudo] as const,
      );

  test('keeps the card, its lines and what is disabled apart', async ({ page }) => {
    await openStory(page, 'data-accordion--examples', { forcedColors: true });
    const card = '#storybook-root .shadow-soft-4';
    expect(await color(page, card, 'outline-style')).toBe('solid');
    const line = await color(page, `${card} > div`, 'background-color', '::after');
    // And one tile apart from the next.
    const tile = '#storybook-root [data-list-key]';
    expect(await color(page, tile, 'outline-style')).toBe('solid');
    // No box of its own around a title, across its answer, until it has focus.
    const first = page.locator(`${tile} [data-slot=accordion-trigger]`).first();
    await expect(first).toHaveCSS('outline-style', 'none');
    await tabTo(page, first);
    await expect(first).toHaveCSS('outline-style', 'solid');
    await expect(first).toHaveCSS('outline-width', '4px');
    expect(line).not.toBe('rgba(0, 0, 0, 0)');
    expect(line).not.toBe(await color(page, 'body', 'background-color'));

    await openStory(page, 'data-accordion--states', { forcedColors: true });
    const enabled = '[data-matrix=default] [data-slot=accordion-trigger]';
    const disabled = '[data-matrix=disabled] [data-slot=accordion-trigger]';
    expect(await color(page, disabled, 'color')).not.toBe(await color(page, enabled, 'color'));
  });
});
