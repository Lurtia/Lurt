import type { Locator, Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectFocusVisible,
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

const story = (name: string) => `navigation-tabs--${name}`;
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });

/** The indicator, the root's height and the two panels of these tabs, by tab. */
async function parts(page: Page, names: [string, string]) {
  const ids = await Promise.all(names.map((name) => tab(page, name).getAttribute('id')));
  const panel = (id: string | null) => `[role=tabpanel][aria-labelledby="${id}"]`;
  return {
    indicator: '[data-indicator]',
    root: '[data-tabs]',
    list: '[role=tablist]',
    first: panel(ids[0]!),
    second: panel(ids[1]!),
  };
}

/** A click that does not scroll the list first, as Playwright's own would. */
const activate = (locator: Locator) =>
  locator.evaluate((element: HTMLElement) => element.click());

test.describe('motion', () => {
  for (const slowDown of [4, 1]) {
    for (const [name, id, args, labels] of [
      ['underline, with the height', 'panel-heights', undefined, ['Short', 'Long']],
      ['pill', 'playground', { variant: 'pill' }, ['Overview', 'Activity']],
    ] as const) {
      test(`switches smoothly: ${name}, at 1/${slowDown} speed`, async ({ page }) => {
        await openStory(page, story(id), args ? { args } : {});
        const targets = await parts(page, [...labels]);
        for (const label of [labels[1], labels[0]]) {
          await expectSmooth(
            await recordMotion(page, {
              targets,
              slowDown,
              action: () => tab(page, label).click(),
            }),
          );
        }
      });
    }
  }

  test('turns back halfway and survives rapid switching', async ({ page }) => {
    await openStory(page, story('panel-heights'));
    const targets = await parts(page, ['Short', 'Long']);
    const [short, long] = [tab(page, 'Short'), tab(page, 'Long')];
    // The panels are not measured: a closing one is clipped to the height of the
    // moment, which changes its box but nothing on screen.
    const { indicator, root, list } = targets;
    for (const clicks of [
      [long, short],
      [long, short, long, short, long, short, long],
    ]) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { indicator, root, list },
          action: async () => {
            for (const next of clicks) {
              await next.click();
              await page.waitForTimeout(clicks.length > 2 ? 60 : 350);
            }
          },
        }),
        // Turning back is the point.
        { allowReturn: true, ignore: ['backward', 'jitter'] },
      );
      await expect(page.getByRole('tabpanel')).toHaveCount(1);
      await short.click();
      await settle(page);
    }
  });

  for (const variant of ['underline', 'pill'] as const) {
    for (const reducedMotion of [false, true]) {
      const how = reducedMotion ? 'fades, without moving,' : 'folds';
      test(`${how} closed and added tabs: ${variant}`, async ({ page }) => {
        await openStory(page, story('closable'), { args: { variant }, reducedMotion });
        const part = (name: string) => `[data-testid=${name}]`;
        const tabs = {
          list: '[role=tablist]',
          indicator: '[data-indicator]',
          one: part('tab-One'),
          two: part('tab-Two'),
          three: part('tab-Three'),
        };
        const panels = { first: part('panel-One'), second: part('panel-Two') };
        const press = (name: string) => () => page.getByRole('button', { name }).click();
        const remove = (name: string) => () => tab(page, name).press('Delete');

        for (const { action, targets, leaving } of [
          // The selected tab in the middle, then an unselected first one.
          { action: press('Close two'), targets: { ...tabs, ...panels }, leaving: 'two' },
          { action: remove('One'), targets: tabs, leaving: 'one' },
          // It is added at the end and selected. The panels are left out: a closing
          // one takes the width of the column, which changes nothing on screen.
          { action: press('Add tab'), targets: tabs },
          // The selected last one.
          { action: remove('One'), targets: tabs, leaving: 'one' },
        ]) {
          const recording = await recordMotion(page, { targets, action });
          await expectSmooth(recording, { ignore: ['missing'], reducedMotion });
          if (!leaving) continue;
          // It is seen on its way out, not only gone.
          const fading = recording.frames.filter((frame) => {
            const opacity = frame.targets[leaving]?.opacity;
            return opacity !== undefined && opacity > 0.1 && opacity < 0.9;
          });
          expect(fading.length).toBeGreaterThan(2);
        }
        await expect(page.getByRole('tab')).toHaveCount(1);
        await expect(page.locator('[data-leaving]')).toHaveCount(0);
      });
    }
  }

  for (const id of ['plain', 'in-card']) {
    test(`eases the height when the content changes: ${id}`, async ({ page }) => {
      await openStory(page, story('changing-content'));
      const scope = page.getByTestId(id);
      const root = `[data-testid=${id}] [data-tabs]`;
      for (const name of ['More rows', 'Fewer rows']) {
        const recording = await recordMotion(page, {
          targets: { root, below: `[data-testid=${id}] > p` },
          action: () => scope.getByRole('button', { name }).click(),
        });
        await expectSmooth(recording);
        expect(recording.frames.filter((frame) => frame.animating).length).toBeGreaterThan(10);
      }
    });
  }

  test('keeps a panel in a card where it was while it closes', async ({ page }) => {
    await openStory(page, story('changing-content'));
    const scope = page.getByTestId('in-card');
    await scope.getByRole('button', { name: 'More rows' }).click();
    await settle(page);
    const id = await scope.getByRole('tab', { name: 'Rows' }).getAttribute('id');
    const targets = {
      root: '[data-testid=in-card] [data-tabs]',
      card: '[data-testid=in-card] [role=tablist] + div',
      rows: `[role=tabpanel][aria-labelledby="${id}"]`,
    };
    const before = (await scope.getByRole('tabpanel').boundingBox())!;
    const recording = await recordMotion(page, {
      targets,
      action: () => scope.getByRole('tab', { name: 'About' }).click(),
    });
    await expectSmooth(recording, { ignore: ['missing'] });
    for (const frame of recording.frames) {
      const rows = frame.targets.rows;
      if (!rows) continue;
      expect(rows.x).toBeCloseTo(before.x, 0);
      expect(rows.y).toBeCloseTo(before.y, 0);
      expect(rows.width).toBeCloseTo(before.width, 0);
    }
    await expectSmooth(
      await recordMotion(page, {
        targets: { root: targets.root, card: targets.card },
        action: () => scope.getByRole('tab', { name: 'Rows' }).click(),
      }),
    );
  });

  test('turns back halfway with a panel in a card', async ({ page }) => {
    await openStory(page, story('changing-content'));
    const scope = page.getByTestId('in-card');
    await scope.getByRole('button', { name: 'More rows' }).click();
    await settle(page);
    const [rows, about] = ['Rows', 'About'].map((name) => scope.getByRole('tab', { name }));
    await expectSmooth(
      await recordMotion(page, {
        targets: {
          card: '[data-testid=in-card] [role=tablist] + div',
          below: '[data-testid=in-card] > p',
        },
        action: async () => {
          await about!.click();
          await page.waitForTimeout(350);
          await rows!.click();
        },
      }),
      // Turning back is the point.
      { allowReturn: true, ignore: ['backward', 'jitter'] },
    );
    await expect(scope.getByRole('tabpanel')).toHaveCount(1);
  });

  test('lets nested tabs ease their own height once', async ({ page }) => {
    await openStory(page, story('nested'));
    for (const name of ['Second', 'First']) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { outer: '[data-tabs]', inner: '[data-tabs] [data-tabs]' },
          action: () => tab(page, name).click(),
        }),
      );
    }
  });

  test('changes the height at once under reduced motion', async ({ page }) => {
    await openStory(page, story('changing-content'), { reducedMotion: true });
    for (const id of ['plain', 'in-card']) {
      await expectSmooth(
        await recordMotion(page, {
          targets: { root: `[data-testid=${id}] [data-tabs]` },
          action: () => page.getByTestId(id).getByRole('button', { name: 'More rows' }).click(),
        }),
        { reducedMotion: true },
      );
    }
  });

  for (const variant of ['underline', 'pill'] as const) {
    test(`slides reordered tabs with their indicator: ${variant}`, async ({ page }) => {
      await openStory(page, story('arranged'), { args: { variant } });
      const targets = {
        indicator: '[data-indicator]',
        first: '[role=tab]:nth-of-type(1)',
      };
      const one = tab(page, 'One');
      const from = (await one.boundingBox())!.x;
      const recording = await recordMotion(page, {
        targets: { indicator: targets.indicator },
        action: () => page.getByRole('button', { name: 'Reverse the order' }).click(),
      });
      await expectSmooth(recording);
      expect((await one.boundingBox())!.x).toBeGreaterThan(from);
      const line = (await page.locator(targets.indicator).boundingBox())!;
      const to = (await one.boundingBox())!;
      expect(line.x + line.width / 2).toBeCloseTo(to.x + to.width / 2, 0);
    });
  }

  test('fades the indicator when the selection is cleared, and back', async ({ page }) => {
    await openStory(page, story('arranged'));
    // The indicator, or the picture of it that stays behind.
    const shown = { shown: '[role=tablist] > span:not([hidden])' };
    for (const name of ['Clear the selection', 'Select two']) {
      const recording = await recordMotion(page, {
        targets: shown,
        action: () => page.getByRole('button', { name }).click(),
      });
      await expectSmooth(recording, { ignore: ['missing'] });
      const between = recording.frames.filter((frame) => {
        const opacity = frame.targets.shown?.opacity;
        return opacity !== undefined && opacity > 0.1 && opacity < 0.9;
      });
      expect(between.length).toBeGreaterThan(2);
    }
    await expect(page.locator('[data-leaving]')).toHaveCount(0);
  });

  test('keeps the list and the panels in place while the height eases', async ({ page }) => {
    await openStory(page, story('panel-heights'));
    const top = () => page.getByRole('tablist').evaluate((list: HTMLElement) => list.offsetHeight);
    const before = await top();
    await tab(page, 'Long').click();
    // In the middle of the height animation, when the list could be squeezed.
    expect(await top()).toBe(before);
  });

  test('fades the hover hint in and out', async ({ page }) => {
    await openStory(page, story('playground'));
    const hint = { hint: '[role=tab]:nth-of-type(2) span[aria-hidden]' };
    await expectSmooth(
      await recordMotion(page, { targets: hint, action: () => tab(page, 'Activity').hover() }),
    );
    await expectSmooth(
      await recordMotion(page, { targets: hint, action: () => page.mouse.move(600, 600) }),
    );
  });

  test('scrolls a long list together with the indicator', async ({ page }) => {
    await openStory(page, story('long-list'));
    const list = page.getByRole('tablist');
    // Headless Firefox jumps through the first smooth scroll of a page.
    await list.evaluate(async (element) => {
      element.scrollBy({ left: -1, behavior: 'smooth' });
      await new Promise((resolve) => setTimeout(resolve, 500));
      element.scrollBy({ left: 1, behavior: 'instant' });
    });
    const x = () => page.locator('[data-indicator]').evaluate((e) => e.getBoundingClientRect().x);
    const from = await x();
    const recording = await recordMotion(page, {
      targets: { indicator: '[data-indicator]' },
      action: () => activate(tab(page, 'Billing')),
    });
    // The recorder reads each frame before that frame's scroll step, so frame by
    // frame checks would report its own lag. What must hold: the indicator never
    // strays outside the way from where it was to where it ends up.
    const to = await x();
    for (const frame of recording.frames) {
      const at = frame.targets.indicator!.x;
      expect(at).toBeGreaterThanOrEqual(Math.min(from, to) - 8);
      expect(at).toBeLessThanOrEqual(Math.max(from, to) + 8);
    }
    expect(recording.frames.filter((frame) => frame.animating).length).toBeGreaterThan(10);
  });

  test('moves nothing under reduced motion', async ({ page }) => {
    await openStory(page, story('panel-heights'), { reducedMotion: true });
    const targets = await parts(page, ['Short', 'Long']);
    for (const label of ['Long', 'Short']) {
      await expectSmooth(
        await recordMotion(page, { targets, action: () => tab(page, label).click() }),
        { reducedMotion: true },
      );
    }
  });

  test('scrolls the list in one step under reduced motion', async ({ page }) => {
    await openStory(page, story('long-list'), { reducedMotion: true });
    await expectSmooth(
      await recordMotion(page, {
        targets: { indicator: '[data-indicator]' },
        action: () => activate(tab(page, 'Billing')),
      }),
      { reducedMotion: true },
    );
  });

  test('does not ease the height while mounting without a defaultValue', async ({ page }) => {
    await page.addInitScript(() => {
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (keyframes, options) {
        if (JSON.stringify(keyframes).includes('height')) document.body.dataset.eased = '';
        return animate.call(this, keyframes, options);
      };
    });
    await page.goto(`iframe.html?id=${story('playground')}&args=defaultValue:!undefined`);
    await expect(page.getByRole('tabpanel')).toBeVisible();
    await expect(page.locator('body')).not.toHaveAttribute('data-eased');
  });
});

test.describe('keyboard and focus', () => {
  test('shows focus on tabs and panel, and enters on the selected tab', async ({ page }) => {
    await openStory(page, story('playground'));
    await pressTab(page);
    await expectFocusVisible(tab(page, 'Overview'));
    await page.keyboard.press('ArrowRight');
    await expectFocusVisible(tab(page, 'Activity'));
    await pressTab(page);
    await expectFocusVisible(page.getByRole('tabpanel'));
    await pressTab(page, { shift: true });
    await expect(tab(page, 'Overview')).toBeFocused();
  });

  test('mirrors the arrows from right to left', async ({ page }) => {
    await openStory(page, story('playground'), { dir: 'rtl' });
    await tabTo(page, tab(page, 'Overview'));
    await page.keyboard.press('ArrowLeft');
    await expect(tab(page, 'Activity')).toBeFocused();
  });

  test('keeps focus off the body when a tab or its panel is removed', async ({ page }) => {
    await openStory(page, story('closable'));
    await tabTo(page, tab(page, 'Two'));
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Delete');
    await expect(tab(page, 'Two')).toBeFocused();
    await expect(tab(page, 'Two')).toHaveAttribute('tabindex', '0');

    await pressTab(page);
    await pressTab(page);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('tabpanel', { name: 'One' })).toBeFocused();
  });
});

test.describe('layout', () => {
  test('leaves the panels of nested tabs in place while the outer one closes', async ({ page }) => {
    await openStory(page, story('nested'));
    const inner = page.getByRole('tabpanel', { name: 'First' });
    await tab(page, 'Other').click();
    await expect(inner).toHaveCSS('position', 'static');
  });

  test('keeps the width of a closing panel inside a padded root', async ({ page }) => {
    await openStory(page, story('long-list'));
    const panel = page.locator('[role=tabpanel]');
    const open = (await panel.boundingBox())!.width;
    await activate(tab(page, 'Security'));
    await expect(panel.and(page.locator('[inert]'))).toHaveCSS('width', `${open}px`);
  });

  test('puts the indicator under the selected tab, from right to left too', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openStory(page, story('long-list'), { dir });
      const selected = (await page.getByRole('tab', { selected: true }).boundingBox())!;
      const line = (await page.locator('[data-indicator]').boundingBox())!;
      expect(line.x).toBeCloseTo(selected.x + 8, 0);
      expect(line.width).toBeCloseTo(selected.width - 16, 0);
      const list = (await page.getByRole('tablist').boundingBox())!;
      expect(selected.x).toBeGreaterThanOrEqual(list.x);
      expect(selected.x + selected.width).toBeLessThanOrEqual(list.x + list.width + 0.5);
    }
  });

  test('brings tabs into view from right to left', async ({ page }) => {
    await openStory(page, story('long-list'), { dir: 'rtl' });
    await activate(tab(page, 'Overview'));
    await expect(tab(page, 'Overview')).toBeInViewport({ ratio: 1 });
    await activate(tab(page, 'Security'));
    await expect(tab(page, 'Security')).toBeInViewport({ ratio: 1 });
  });

  test('shows the start of a label wider than the list', async ({ page }) => {
    for (const dir of ['ltr', 'rtl'] as const) {
      await openStory(page, story('long-content'), { dir });
      // Base UI scrolls the list after the story renders: look once that is over.
      await page.waitForTimeout(500);
      const list = (await page.getByRole('tablist', { name: 'Long content' }).boundingBox())!;
      const long = (await page.getByRole('tab', { name: /far too long/ }).boundingBox())!;
      expect(long.width).toBeGreaterThan(list.width);
      if (dir === 'ltr') expect(long.x).toBeCloseTo(list.x + 4, 0);
      else expect(long.x + long.width).toBeCloseTo(list.x + list.width - 4, 0);
    }
  });

  test('marks the selected tab before the indicator is measured', async ({ page }) => {
    await openStory(page, story('examples'));
    const indicators = page.locator('[data-indicator]');
    await indicators.evaluateAll((all: HTMLElement[]) => all.forEach((element) => (element.hidden = true)));
    await settle(page);
    const accent = 'rgb(47, 82, 214)';
    await expect(tab(page, 'Overview').last()).toHaveCSS('background-color', accent);
    await expect(tab(page, 'Overview').first().locator('span')).toHaveCSS(
      'background-color',
      accent,
    );
  });

  test.describe('320px', () => {
    test.use(emulate.reflow);
    test('scrolls the list, not the page', async ({ page }) => {
      for (const name of ['playground', 'examples', 'long-list', 'long-content']) {
        await openStory(page, story(name));
        await expectNoHorizontalScroll(page);
      }
      await openStory(page, story('long-list'));
      await expect(page.getByRole('tab', { selected: true })).toBeInViewport({ ratio: 1 });
    });
  });

  test.describe('200% zoom', () => {
    test.use(emulate.zoom200);
    test('fits', async ({ page }) => {
      await openStory(page, story('playground'), { dir: 'rtl' });
      await expectNoHorizontalScroll(page);
      await expectTargetSize(page.getByRole('tab'));
    });
  });

  test.describe('touch', () => {
    test.use(emulate.touch);
    test('selects with a tap', async ({ page }) => {
      await openStory(page, story('playground'), { args: { variant: 'pill' } });
      await expectTargetSize(page.getByRole('tab'));
      await tab(page, 'Activity').tap();
      await expect(tab(page, 'Activity')).toHaveAttribute('aria-selected', 'true');
    });
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('shows selection and focus', async ({ page }) => {
    await openStory(page, story('examples'));
    const background = (locator: Locator) =>
      locator.evaluate((element) => getComputedStyle(element).backgroundColor);
    for (const indicator of await page.locator('[data-indicator]').all()) {
      expect(await background(indicator)).not.toBe(await background(page.locator('body')));
    }
    const selected = tab(page, 'Overview').last();
    await expect(selected).toHaveCSS('forced-color-adjust', 'none');
    // Only the focused tab has an outline.
    await expect(selected).toHaveCSS('outline-style', 'none');
    await tabTo(page, tab(page, 'Overview').first());
    await expectFocusVisible(tab(page, 'Overview').first());
    await pressTab(page);
    await expectFocusVisible(selected);
  });
});

test('every story is accessible, light and dark, hovered and not', async ({ page }) => {
  await checkStoriesA11y(page, 'Navigation/Tabs');
});
