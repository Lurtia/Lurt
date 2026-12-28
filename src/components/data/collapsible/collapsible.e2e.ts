// Collapsible in real browsers. Not covered here: what a screen reader says, which
// needs a person with NVDA and VoiceOver. It holds no popup and takes no swipe.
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

const variants = ['inline', 'tile', 'card'] as const;

const root = '#storybook-root > div > [data-slot=collapsible]';
/** The component with a title, then the two composed ones of the motion story. */
const framed = `${root}:nth-of-type(1)`;
const composed = (trigger: 'button' | 'row') => `${root}:nth-of-type(${trigger === 'button' ? 2 : 3})`;
const panelOf = (selector: string) => `${selector} > [data-slot=collapsible-panel]`;
const under = '#storybook-root > div > p:last-child';

const targets = {
  framed,
  panel: panelOf(framed),
  content: `${panelOf(framed)} > div`,
  next: composed('button'),
  under,
};

const names = ['framed', 'panel', 'content', 'next', 'under'] as const;
const only = <Name extends keyof typeof targets>(...keys: Name[]) =>
  Object.fromEntries(keys.map((key) => [key, targets[key]]));

const billing = (page: Page) => page.getByRole('button', { name: 'Billing details' });
const moreText = (page: Page) => page.getByRole('button', { name: 'Toggle more text' });

/** Turning back is meant to move against the first direction. */
const turning = { ignore: ['jitter', 'backward'] as const };

/** Waits until the panel is part of the way open or closed, however slow the machine. */
const partway = (page: Page, selector: string) =>
  page.waitForFunction((css) => {
    const element = document.querySelector<HTMLElement>(css);
    const height = element?.offsetHeight ?? 0;
    return height > 16 && height < element!.scrollHeight - 16;
  }, selector);

const settledOpen = (page: Page, selector = panelOf(framed)) =>
  expect(page.locator(selector)).toHaveAttribute('style', /height: auto/);

/** Whether any panel around the control would cut its focus ring off. */
const clipped = (control: Locator) =>
  control.evaluate((element) => {
    for (let node = element.parentElement; node; node = node.parentElement) {
      if (getComputedStyle(node).overflow !== 'visible' && node.matches('[data-slot$=panel]')) {
        return true;
      }
    }
    return false;
  });

for (const variant of variants) {
  test.describe(variant, () => {
    const motion = (page: Page) =>
      openStory(page, 'data-collapsible--motion', { args: { variant } });

    test('opens and closes smoothly', async ({ page }) => {
      await motion(page);
      for (let step = 0; step < 4; step++) {
        await expectSmooth(
          await recordMotion(page, {
            targets: only(...names),
            action: () => billing(page).click(),
          }),
        );
      }
      await expect(page.locator(panelOf(framed))).toHaveCount(0);
    });

    test('turns around halfway without a jump', async ({ page }) => {
      await motion(page);
      const twice = async () => {
        await billing(page).click();
        await partway(page, panelOf(framed));
        await billing(page).click();
      };
      const moving = only('framed', 'panel', 'next', 'under');
      await expectSmooth(await recordMotion(page, { targets: moving, action: twice }), {
        ignore: [...turning.ignore],
      });
      await billing(page).click();
      await settle(page);
      await expectSmooth(await recordMotion(page, { targets: moving, action: twice }), {
        ignore: [...turning.ignore],
      });
    });

    test('keeps up with a header pressed again and again', async ({ page }) => {
      await motion(page);
      await expectSmooth(
        await recordMotion(page, {
          targets: only('framed', 'under'),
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
      await settledOpen(page);
    });

    test('eases open content to its new height, both ways', async ({ page }) => {
      await motion(page);
      await billing(page).click();
      await settle(page);
      const moving = only('framed', 'panel', 'next', 'under');
      for (let step = 0; step < 2; step++) {
        await expectSmooth(
          await recordMotion(page, { targets: moving, action: () => moreText(page).click() }),
        );
        await settledOpen(page);
      }
      // Back again before it got there.
      await expectSmooth(
        await recordMotion(page, {
          targets: moving,
          action: async () => {
            await moreText(page).click();
            await page.waitForTimeout(350);
            await moreText(page).click();
          },
        }),
        { ignore: [...turning.ignore] },
      );
      await settledOpen(page);
    });

    test('takes a change while it opens and a close while it resizes', async ({ page }) => {
      await motion(page);
      const moving = only('framed', 'under');
      await expectSmooth(
        await recordMotion(page, {
          targets: moving,
          action: async () => {
            await billing(page).click();
            await page.waitForTimeout(300);
            await moreText(page).click();
          },
        }),
      );
      await settledOpen(page);
      await expectSmooth(
        await recordMotion(page, {
          targets: moving,
          action: async () => {
            await moreText(page).click();
            await page.waitForTimeout(300);
            await billing(page).click();
          },
        }),
        { ignore: [...turning.ignore] },
      );
    });

    test('only fades with reduced motion', async ({ page }) => {
      await openStory(page, 'data-collapsible--motion', {
        args: { variant },
        reducedMotion: true,
      });
      const record = async (action: () => Promise<unknown>) =>
        expectSmooth(
          await recordMotion(page, {
            targets: only('framed', 'panel', 'content', 'under'),
            action,
          }),
          { reducedMotion: true },
        );
      await record(() => billing(page).click());
      await record(() => moreText(page).click());
      await record(() => billing(page).click());
    });

    for (const theme of ['light', 'dark'] as const) {
      test(`shows keyboard focus and is accessible open, ${theme}`, async ({ page }) => {
        await openStory(page, 'data-collapsible--playground', { args: { variant }, theme });
        await tabTo(page, billing(page));
        await expectFocusVisible(billing(page));
        await page.keyboard.press('Enter');
        await expect(billing(page)).toHaveAttribute('aria-expanded', 'true');
        await settle(page);
        await expectFocusVisible(billing(page));
        await expectNoAxeViolations(page);
        await page.keyboard.press('Space');
        await expect(billing(page)).toHaveAttribute('aria-expanded', 'false');
      });
    }

    test('opens from anywhere on its header, up to the edge', async ({ page }) => {
      await motion(page);
      // By position: on an inline header the button's hit area lies over the title.
      const title = (await page.locator(framed).getByText('Billing details').boundingBox())!;
      await page.mouse.click(title.x + 4, title.y + title.height / 2);
      await expect(billing(page)).toHaveAttribute('aria-expanded', 'true');
      await settle(page);
      // Nothing of the panel lies over the button.
      const box = (await billing(page).boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height - 2);
      await expect(billing(page)).toHaveAttribute('aria-expanded', 'false');
    });
  });
}

for (const trigger of ['button', 'row'] as const) {
  test(`opens and closes the ${trigger} trigger's content smoothly`, async ({ page }) => {
    await openStory(page, 'data-collapsible--motion');
    const show = page.getByRole('button', { name: `Show ${trigger} details` });
    const inner = page.getByRole('button', { name: `Read more in ${trigger}` });
    const moving = {
      own: composed(trigger),
      content: `${panelOf(composed(trigger))} > div`,
      under,
    };
    const record = async (action: () => Promise<unknown>) =>
      expectSmooth(await recordMotion(page, { targets: moving, action }));

    await record(() => show.click());
    // A nested one: the outer panel only follows.
    await record(() => inner.click());
    await record(() => inner.click());
    await record(() => show.click());
    await record(() => show.click());
  });
}

test('eases content React does not know about', async ({ page }) => {
  await openStory(page, 'data-collapsible--motion');
  await billing(page).click();
  await settle(page);
  // As an image that loads or a child with its own state would.
  await expectSmooth(
    await recordMotion(page, {
      targets: only('panel', 'next', 'under'),
      action: () =>
        page.locator(targets.content).evaluate((content) => {
          const block = document.createElement('div');
          block.style.height = '80px';
          // After the recorder's own frame callback: it measures before the
          // ResizeObserver runs, on a layout that is never painted.
          requestAnimationFrame(() => content.append(block));
        }),
    }),
  );
});

test('turns the chevron and cross-fades its colour', async ({ page }) => {
  await openStory(page, 'data-collapsible--playground');
  await billing(page).click();
  const moving = await billing(page)
    .locator('svg')
    .evaluate((icon) =>
      icon.getAnimations().map((animation) => (animation as CSSTransition).transitionProperty),
    );
  expect(moving).toContain('rotate');
  expect(moving).toContain('color');
});

test('leaves the closed chevron muted and a disabled one grey', async ({ page }) => {
  await openStory(page, 'data-collapsible--triggers');
  const color = (state: string, index: number, part: 'svg' | 'button') =>
    page
      .locator(`[data-matrix=${state}] button`)
      .nth(index)
      .evaluate(
        (button, selector) =>
          getComputedStyle(selector === 'svg' ? button.querySelector('svg')! : button).color,
        part,
      );
  // Rows come in the order button closed, button open, row closed, row open.
  expect(await color('default', 1, 'svg')).not.toBe(await color('default', 0, 'svg'));
  for (let row = 0; row < 4; row++) {
    expect(await color('disabled', row, 'svg')).toBe(await color('disabled', row, 'button'));
  }
});

test('does not let anyone into content on its way out, and keeps focus', async ({ page }) => {
  await openStory(page, 'data-collapsible--controlled');
  const done = page.getByRole('button', { name: 'Got it' });
  const outside = page.getByRole('button', { name: 'Open from outside' });
  await tabTo(page, billing(page));
  await page.keyboard.press('Enter');
  await tabTo(page, done);
  await settle(page);
  await page.keyboard.press('Enter');
  await expect(billing(page)).toBeFocused();
  await expectFocusVisible(billing(page));
  await expect(done).toHaveCount(0);

  await outside.click();
  await settle(page);
  // Slow enough to press keys while it closes.
  await page.addStyleTag({ content: ':root { --lurt-duration-base: 5s !important }' });
  await billing(page).click();
  const panel = page.locator(panelOf(root));
  await expect(panel).toHaveAttribute('inert');
  await pressTab(page);
  await expect(outside).toBeFocused();
  // And it can be used again once it is back.
  await billing(page).click();
  await expect(panel).not.toHaveAttribute('inert');
});

test('clips only while it moves, so focus rings at the edges show', async ({ page }) => {
  for (const variant of variants) {
    await openStory(page, 'data-collapsible--controlled', { args: { variant } });
    await billing(page).click();
    await settle(page);
    const done = page.getByRole('button', { name: 'Got it' });
    await tabTo(page, done);
    await expectFocusVisible(done);
    expect(await clipped(done)).toBe(false);
  }

  await openStory(page, 'data-collapsible--motion');
  await billing(page).click();
  await settledOpen(page);
  const panel = page.locator(panelOf(framed));
  await expect(panel).toHaveCSS('overflow', 'visible');
  // While it eases to a new height, and while it closes.
  await page.addStyleTag({ content: ':root { --lurt-duration-base: 5s !important }' });
  await moreText(page).click();
  await expect(panel).toHaveCSS('overflow', 'hidden');
  await billing(page).click();
  await expect(panel).toHaveAttribute('data-ending-style');
  await expect(panel).toHaveCSS('overflow', 'hidden');
});

test('opens kept content as smoothly the second time', async ({ page }) => {
  await openStory(page, 'data-collapsible--playground', { args: { keepMounted: true } });
  const playground = '#storybook-root > [data-slot=collapsible]';
  const moving = { root: playground, panel: panelOf(playground) };
  await expect(page.locator(moving.panel)).toBeHidden();
  for (let press = 0; press < 3; press++) {
    await expectSmooth(
      await recordMotion(page, { targets: moving, action: () => billing(page).click() }),
    );
  }
  await expect(page.locator(moving.panel)).not.toHaveAttribute('inert');
});

test('takes no room while closed but findable', async ({ page }) => {
  for (const [variant, height] of [
    ['inline', 32],
    ['card', 64],
  ] as const) {
    await openStory(page, 'data-collapsible--playground', {
      args: { variant, hiddenUntilFound: true },
    });
    const all = page.locator('#storybook-root > [data-slot=collapsible]');
    const tall = () => all.evaluate((element) => element.getBoundingClientRect().height);
    const panel = page.locator('[data-slot=collapsible-panel]');
    expect(await tall()).toBe(height);
    await billing(page).click();
    // Not `settle`: a findable closed panel keeps its starting style.
    await expect(panel).toHaveAttribute('style', /height: auto/);
    await expect(panel).toHaveCSS('overflow', 'visible');
    await billing(page).click();
    await expect.poll(tall).toBe(height);
    await expect(panel).toHaveAttribute('hidden', 'until-found');
  }
});

test('is as tall as the design, closed and open', async ({ page }) => {
  await openStory(page, 'data-collapsible--variants');
  const heights = await page
    .locator('#storybook-root [data-slot=collapsible]')
    .evaluateAll((all) => all.map((element) => element.getBoundingClientRect().height));
  expect(heights).toEqual([32, 56, 64, 176, 200, 216]);
});

test('stays still when only the width changes', async ({ page }) => {
  await openStory(page, 'data-collapsible--long-content');
  const panel = page.locator('[data-slot=collapsible-panel]').first();
  const before = (await panel.boundingBox())!;
  await page.setViewportSize({ width: 280, height: 640 });
  await expect.poll(async () => (await panel.boundingBox())!.height).toBeGreaterThan(before.height);
  expect(await panel.evaluate((element) => element.getAnimations().length)).toBe(0);
});

test('mirrors right to left', async ({ page }) => {
  await openStory(page, 'data-collapsible--variants', { dir: 'rtl' });
  const headers = page.locator('#storybook-root [data-slot=collapsible] > :first-child');
  for (const header of await headers.all()) {
    const title = (await header.locator('span').first().boundingBox())!;
    const chevron = (await header.locator('svg').boundingBox())!;
    expect(chevron.x + chevron.width).toBeLessThanOrEqual(title.x);
  }
});

for (const [name, settings] of [
  ['200% zoom', emulate.zoom200],
  ['320px', emulate.reflow],
] as const) {
  test.describe(name, () => {
    test.use(settings);

    test('wraps long words, titles and labels', async ({ page }) => {
      await openStory(page, 'data-collapsible--long-content');
      await expectNoHorizontalScroll(page);
      await expectTargetSize(page.getByRole('button'));
      const cut = await page
        .locator('#storybook-root :is(span, p, [data-slot=collapsible-panel] > div)')
        .evaluateAll((all) =>
          all.filter((node) => node.clientWidth > 0 && node.scrollWidth > node.clientWidth + 1),
        );
      expect(cut).toHaveLength(0);
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  for (const variant of variants) {
    test(`opens and closes with taps, ${variant}`, async ({ page }) => {
      await openStory(page, 'data-collapsible--playground', { args: { variant } });
      await expectTargetSize(page.getByRole('button'));
      await billing(page).tap();
      await expect(page.getByText('Europe')).toBeVisible();
      await billing(page).tap();
      await expect(page.getByText('Europe')).toHaveCount(0);
    });
  }
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  const style = (locator: Locator, property: string) =>
    locator.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

  test('keeps the surfaces, buttons and what is disabled apart', async ({ page }) => {
    await openStory(page, 'data-collapsible--variants', { forcedColors: true });
    const all = page.locator('#storybook-root [data-slot=collapsible]');
    for (const framedOne of [all.nth(1), all.nth(2)]) {
      expect(await style(framedOne, 'outline-style')).toBe('solid');
    }
    for (const button of await page.getByRole('button').all()) {
      expect(await style(button, 'outline-style')).toBe('solid');
    }

    await openStory(page, 'data-collapsible--triggers', { forcedColors: true });
    const enabled = page.locator('[data-matrix=default] button').first();
    const disabled = page.locator('[data-matrix=disabled] button').first();
    expect(await style(disabled, 'color')).not.toBe(await style(enabled, 'color'));
  });

  for (const variant of variants) {
    test(`shows focus, ${variant}`, async ({ page }) => {
      await openStory(page, 'data-collapsible--playground', {
        args: { variant },
        forcedColors: true,
      });
      await tabTo(page, billing(page));
      await expectFocusVisible(billing(page));
    });
  }

  test('shows focus on both triggers', async ({ page }) => {
    await openStory(page, 'data-collapsible--motion', { forcedColors: true });
    for (const name of ['Show button details', 'Show row details']) {
      const button = page.getByRole('button', { name });
      await tabTo(page, button);
      await expectFocusVisible(button);
    }
  });
});
