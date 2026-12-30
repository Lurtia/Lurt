import type { Locator, Page } from '@playwright/test';

import {
  checkStoriesA11y,
  emulate,
  expect,
  expectFocusReturns,
  expectFocusTrapped,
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
  type AnalyzeOptions,
  type Recording,
} from '../../../test/browser';

const popup = '.motion-pop';
/** A menu that has been open stays in the page, hidden. */
const menuOf = (page: Page) => page.locator(popup).filter({ visible: true });
/** A row of the list, which carries the fold. */
const row = (name: string) => `[data-row="${name}"]`;
/** A text of the trigger; the placeholder has no value. */
const valueText = (text: string) => `[role=combobox] [data-text="${text}"]`;

const rows = [
  // The playground.
  'option:newest',
  'option:oldest',
  'option:name',
  'option:archived',
  // The motion stories.
  'option:apple',
  'option:banana',
  'option:damson',
  'heading:Vegetables',
  'option:leek',
  'empty',
];
const targets = { popup, ...Object.fromEntries(rows.map((name) => [name, row(name)])) };

// A change of mind halfway goes back the way it came, on purpose, and may pass
// where it ends up. Jumps, a wrong last frame and anything appearing or
// vanishing at once still fail.
const reversed: AnalyzeOptions = {
  ignore: ['jitter', 'backward', 'overshoot', 'flicker', 'missing'],
};

const combobox = (page: Page, name: string | RegExp = 'Food') =>
  page.getByRole('combobox', { name });
const listbox = (page: Page) => page.getByRole('listbox');

async function openMenu(page: Page, trigger: Locator) {
  await trigger.click();
  await expect(listbox(page)).toBeVisible();
  await settle(page);
}

/** Records one transition and fails on anything abrupt. Absent targets are fine. */
async function record(page: Page, action: () => Promise<unknown>, options: AnalyzeOptions = {}) {
  const recording = await recordMotion(page, { targets, action });
  await expectSmooth(recording, { ...options, ignore: ['missing', ...(options.ignore ?? [])] });
  return recording;
}

const press = (page: Page, key: string, visible: boolean) => async () => {
  await page.keyboard.press(key);
  await listbox(page).waitFor({ state: visible ? 'visible' : 'hidden' });
};

/** Presses a button of the motion stories without a pointer, which would close the menu. */
const toggle = (page: Page, name: string) => () =>
  page
    .locator('button', { hasText: `Toggle ${name}` })
    .evaluate((button: HTMLButtonElement) => button.click());

/** Every distinct value of a computed style over the frames of an action. */
async function framesOf(element: Locator, property: string, action: () => Promise<unknown>) {
  const handle = await element.evaluateHandle((node, name) => {
    const frames: string[] = [];
    const tick = () => {
      frames.push(getComputedStyle(node).getPropertyValue(name));
      if (frames.length < 60) requestAnimationFrame(tick);
    };
    tick();
    return frames;
  }, property);
  await action();
  await element.page().waitForFunction((frames) => frames.length >= 60, handle);
  return handle.jsonValue();
}

/** How much of each animation's duration has passed, at most, when it is cut off. */
const slow = (page: Page) =>
  page.evaluate(() => {
    for (const name of ['instant', 'fast', 'quick', 'base']) {
      document.documentElement.style.setProperty(`--lurt-duration-${name}`, '600ms');
    }
  });

/** The most the menu's height changes from one recorded frame to the next. */
const largestStep = (recording: Recording) => {
  const heights = recording.frames.map((frame) => frame.targets.popup?.height ?? 0);
  return Math.max(...heights.slice(1).map((height, index) => Math.abs(height - heights[index]!)));
};

/**
 * The bottom edge of the menu in every painted frame. The recorder measures
 * before a ResizeObserver has moved the menu back into place, so an edge that
 * stays put can only be seen after the paint.
 */
async function paintedBottoms(page: Page, action: () => Promise<unknown>) {
  const handle = await page.evaluateHandle(() => {
    const bottoms: number[] = [];
    const tick = () => {
      setTimeout(() => {
        const menu = document.querySelector('.motion-pop')!;
        bottoms.push(menu.getBoundingClientRect().bottom);
      });
      if (bottoms.length < 40) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return bottoms;
  });
  await action();
  await page.waitForFunction((bottoms) => bottoms.length >= 40, handle);
  return handle.jsonValue();
}

const opacities = (recording: Recording) =>
  recording.frames.map((frame) => frame.targets.popup?.opacity ?? 0);

test.describe('motion', () => {
  for (const story of ['motion', 'motion-search']) {
    test(`${story}: opens and closes smoothly`, async ({ page }) => {
      await openStory(page, `forms-select--${story}`);
      const opening = await record(page, async () => {
        await combobox(page).click();
        await listbox(page).waitFor();
      });
      expect(new Set(opacities(opening)).size).toBeGreaterThan(4);
      await record(page, press(page, 'Escape', false));
      // And again: the second time the list is already there.
      await record(page, press(page, 'Enter', true));
      await record(page, press(page, 'Enter', false));
      await record(page, press(page, 'ArrowDown', true));
      await record(page, async () => {
        await page.mouse.click(700, 500);
        await listbox(page).waitFor({ state: 'hidden' });
      });
    });

    test(`${story}: reverses halfway and takes rapid toggling`, async ({ page }) => {
      await openStory(page, `forms-select--${story}`);
      await combobox(page).focus();
      for (const [times, pause] of [
        [2, 250],
        [7, 90],
        [6, 30],
      ]) {
        await record(
          page,
          async () => {
            for (let index = 0; index < times!; index++) {
              await page.keyboard.press(index % 2 ? 'Escape' : 'Enter');
              await page.waitForTimeout(pause!);
            }
          },
          reversed,
        );
        await page.keyboard.press('Escape');
        await expect(listbox(page)).toBeHidden();
        await settle(page);
      }
    });
  }

  test('the chevron turns by degrees both ways', async ({ page }) => {
    await openStory(page, 'forms-select--playground');
    await slow(page);
    const icon = page.locator('[role=combobox] > span:last-child');
    for (const [key, end] of [
      ['Enter', '180deg'],
      ['Escape', 'none'],
    ] as const) {
      await page.getByRole('combobox').focus();
      const frames = await framesOf(icon, 'rotate', () => page.keyboard.press(key));
      const degrees = frames.map((value) => Number.parseFloat(value) || 0);
      const way = key === 'Enter' ? 1 : -1;
      expect(new Set(degrees).size).toBeGreaterThan(8);
      for (let index = 1; index < degrees.length; index++) {
        expect(way * (degrees[index]! - degrees[index - 1]!)).toBeGreaterThanOrEqual(-0.01);
      }
      await settle(page);
      await expect(icon).toHaveCSS('rotate', end);
    }
  });

  test('picking closes smoothly and the new value cross-fades', async ({ page }) => {
    await openStory(page, 'forms-select--playground');
    const trigger = page.getByRole('combobox');
    for (const name of ['Oldest first', 'Alphabetical', 'Oldest first']) {
      await openMenu(page, trigger);
      await record(page, async () => {
        await page.getByRole('option', { name }).click();
        await listbox(page).waitFor({ state: 'hidden' });
      });
      await expect(trigger).toHaveText(name);
    }
  });

  test('the value cross-fades, also back to the placeholder', async ({ page }) => {
    await openStory(page, 'forms-select--motion');
    const texts = { placeholder: valueText(''), value: valueText('Banana') };
    for (let index = 0; index < 4; index++) {
      const recording = await recordMotion(page, { targets: texts, action: toggle(page, 'value') });
      await expectSmooth(recording, { ignore: ['missing'] });
      // Both are there halfway: neither leaves before the other arrives.
      const together = recording.frames.filter(({ targets: at }) =>
        [at.placeholder, at.value].every((text) => text && text.opacity > 0.05),
      );
      expect(together.length).toBeGreaterThan(2);
    }
    const quick = await recordMotion(page, {
      targets: texts,
      action: async () => {
        for (let index = 0; index < 5; index++) {
          await toggle(page, 'value')();
          await page.waitForTimeout(60);
        }
      },
    });
    await expectSmooth(quick, reversed);
    await expect(combobox(page)).toHaveText('Banana');
  });

  test.describe('search', () => {
    const search = (page: Page) => page.getByRole('searchbox');

    test.beforeEach(async ({ page }) => {
      await openStory(page, 'forms-select--playground', { args: { searchable: true } });
      await openMenu(page, page.getByRole('combobox'));
    });

    test('rows fold away and back', async ({ page }) => {
      for (const query of ['old', 'est', 'zz', 'Al', '']) {
        await record(page, () => search(page).fill(query));
      }
    });

    test('the empty message takes the place of the rows', async ({ page }) => {
      await record(page, () => search(page).fill('zz'));
      await record(page, () => search(page).fill('zzz'));
      await record(page, () => search(page).fill(''));
      await record(page, () => search(page).fill('zz'));
      await record(page, async () => {
        await page.keyboard.press('Escape');
        await listbox(page).waitFor({ state: 'hidden' });
      });
      // The next time it starts over, without the rows growing into place.
      await record(page, async () => {
        await page.getByRole('combobox').press('Enter');
        await listbox(page).waitFor();
      });
      await expect(page.getByRole('option')).toHaveCount(4);
    });

    test('takes typing and erasing faster than the rows fold', async ({ page }) => {
      for (const pause of [200, 80, 30]) {
        // A transition turned around starts over from rest, which the analysis
        // reads as a jump: compare the steps with those of one fold instead.
        const recording = await record(
          page,
          async () => {
            for (const query of ['o', 'zz', 'ol', '', 'zz', '']) {
              await search(page).fill(query);
              await page.waitForTimeout(pause);
            }
          },
          { ignore: [...reversed.ignore!, 'jump'] },
        );
        // Four rows of 44px folding together peak at 9px a frame.
        expect(largestStep(recording)).toBeLessThan(12);
      }
      await expect(page.getByRole('option')).toHaveCount(4);
    });

    test('a highlighted row keeps its fill while it leaves', async ({ page }) => {
      await slow(page);
      await search(page).press('ArrowDown');
      await search(page).press('ArrowDown');
      await settle(page);
      await search(page).fill('al');
      const ghost = page.locator(`${row('option:oldest')}[data-ending-style] > div > div > div`);
      const fill = await ghost.evaluate((element) => getComputedStyle(element).backgroundColor);
      expect(fill).not.toBe('rgba(0, 0, 0, 0)');
    });

    test('picking closes without the rows coming back', async ({ page }) => {
      await record(page, () => search(page).fill('old'));
      await record(page, press(page, 'Enter', false));
      await expect(page.getByRole('combobox')).toHaveText('Oldest first');
    });
  });

  test('reopens a search while it is still closing', async ({ page }) => {
    await openStory(page, 'forms-select--motion-search');
    await openMenu(page, combobox(page));
    await page.getByRole('searchbox').fill('ban');
    await settle(page);
    await record(
      page,
      async () => {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(100);
        await combobox(page).press('Enter');
        await listbox(page).waitFor();
      },
      reversed,
    );
    await expect(page.getByRole('searchbox')).toHaveValue('');
    await expect(page.getByRole('option')).toHaveCount(2);
  });

  test('takes rapid clicks on the field', async ({ page }) => {
    await openStory(page, 'forms-select--playground');
    const box = (await page.getByRole('combobox').boundingBox())!;
    await record(
      page,
      async () => {
        for (let index = 0; index < 6; index++) {
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
          await page.waitForTimeout(70);
        }
      },
      reversed,
    );
  });

  test('highlight, checkbox and value change gradually', async ({ page }) => {
    await openStory(page, 'forms-select--menu-types');
    await openMenu(page, combobox(page, 'Teams'));
    await slow(page);
    const option = page.getByRole('option', { name: 'Backend' });
    const fill = await framesOf(option, 'background-color', () => option.hover());
    expect(new Set(fill).size).toBeGreaterThan(4);
    const mark = option.locator('.checkbox-mark').first();
    for (let index = 0; index < 2; index++) {
      const opacity = await framesOf(mark, 'opacity', () => option.click());
      expect(new Set(opacity).size).toBeGreaterThan(4);
      await settle(page);
    }
    const left = await framesOf(option, 'background-color', () => page.mouse.move(0, 0));
    expect(new Set(left).size).toBeGreaterThan(1);
  });

  test('an option picked from outside turns medium by degrees', async ({ page }) => {
    await openStory(page, 'forms-select--motion');
    await openMenu(page, combobox(page));
    await slow(page);
    const label = page.getByRole('option', { name: 'Banana' }).locator('span').first();
    for (const weight of ['500', '400']) {
      const frames = await framesOf(label, 'font-weight', toggle(page, 'value'));
      expect(new Set(frames).size).toBeGreaterThan(4);
      await settle(page);
      await expect(label).toHaveCSS('font-weight', weight);
    }
  });

  for (const story of ['motion', 'motion-search']) {
    test(`${story}: options that come and go fold in and out`, async ({ page }) => {
      await openStory(page, `forms-select--${story}`);
      await openMenu(page, combobox(page));
      for (const name of ['more options', 'more options', 'more options', 'all options']) {
        await record(page, toggle(page, name));
      }
      await expect(listbox(page).getByRole('option')).toHaveCount(0);
      await record(page, toggle(page, 'all options'));
      await expect(listbox(page).getByRole('option')).toHaveCount(5);
      await record(
        page,
        async () => {
          for (let index = 0; index < 7; index++) {
            await toggle(page, index % 3 ? 'all options' : 'more options')();
            await page.waitForTimeout(60);
          }
        },
        reversed,
      );
    });
  }

  for (const story of ['Searchable', 'Plain']) {
    test(`above the field, ${story}: opens, shrinks and closes in place`, async ({ page }) => {
      await openStory(page, 'forms-select--at-the-bottom');
      const trigger = page.getByRole('combobox', { name: story });
      await record(page, async () => {
        await trigger.click();
        await listbox(page).waitFor();
      });
      await expect(menuOf(page)).toHaveAttribute('data-side', 'top');
      if (story === 'Searchable') {
        await settle(page);
        await slow(page);
        for (const query of ['ber', '', 'zz', '']) {
          const bottoms = await paintedBottoms(page, () => page.getByRole('searchbox').fill(query));
          expect(Math.max(...bottoms) - Math.min(...bottoms), query).toBeLessThan(1.5);
          await settle(page);
          await expect(menuOf(page)).toHaveAttribute('data-side', 'top');
        }
      }
      await record(page, press(page, 'Escape', false));
    });
  }

  test('is smooth at the real speed', async ({ page }) => {
    await openStory(page, 'forms-select--playground');
    const trigger = page.getByRole('combobox');
    const recording = await recordMotion(page, {
      targets: { popup },
      slowDown: 1,
      action: async () => {
        await trigger.click();
        await listbox(page).waitFor();
      },
    });
    await expectSmooth(recording);
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('the menu and the value only fade', async ({ page }) => {
      await openStory(page, 'forms-select--playground');
      const trigger = page.getByRole('combobox');
      await record(
        page,
        async () => {
          await trigger.click();
          await listbox(page).waitFor();
        },
        { reducedMotion: true },
      );
      await record(
        page,
        async () => {
          await page.getByRole('option', { name: 'Oldest first' }).click();
          await listbox(page).waitFor({ state: 'hidden' });
        },
        { reducedMotion: true },
      );
    });

    test('rows fade without folding', async ({ page }) => {
      await openStory(page, 'forms-select--playground', { args: { searchable: true } });
      await openMenu(page, page.getByRole('combobox'));
      for (const query of ['old', '', 'zz', '']) {
        await record(page, () => page.getByRole('searchbox').fill(query), { reducedMotion: true });
      }
    });

    test('options that come and go only fade', async ({ page }) => {
      await openStory(page, 'forms-select--motion');
      await openMenu(page, combobox(page));
      for (const name of ['more options', 'more options', 'all options', 'all options']) {
        await record(page, toggle(page, name), { reducedMotion: true });
      }
    });
  });
});

test.describe('keyboard and focus', () => {
  const active = (page: Page) => page.locator('[role=option][data-highlighted]');

  for (const key of ['Enter', 'Space', 'ArrowDown', 'ArrowUp']) {
    test(`${key} opens on an option and Escape comes back`, async ({ page }) => {
      await openStory(page, 'forms-select--playground');
      const trigger = page.getByRole('combobox');
      await tabTo(page, trigger);
      await expectFocusVisible(trigger);
      await page.keyboard.press(key);
      await expect(active(page)).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(listbox(page)).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  }

  test('arrows, Home, End and typing move through the options', async ({ page }) => {
    await openStory(page, 'forms-select--playground');
    const trigger = page.getByRole('combobox');
    await tabTo(page, trigger);
    // Typing on the closed field picks, once a tick after focus has mounted the
    // options.
    await expect(page.locator('[role=option]').first()).toBeAttached();
    await page.keyboard.press('a');
    await expect(trigger).toHaveText('Alphabetical');
    await expect(listbox(page)).toBeHidden();
    await page.waitForTimeout(1000);

    await page.keyboard.press('Enter');
    await expect(active(page)).toHaveText('Alphabetical');
    for (const [key, name] of [
      ['Home', 'Newest first'],
      ['End', 'Archived'],
      ['ArrowUp', 'Alphabetical'],
      ['o', 'Oldest first'],
    ]) {
      await page.keyboard.press(key!);
      await expect(active(page)).toHaveText(name!);
      await expect(active(page)).toBeFocused();
    }
    await page.keyboard.press('Enter');
    await expect(trigger).toHaveText('Oldest first');
    await expect(trigger).toBeFocused();
  });

  test('a disabled option can be passed but not picked', async ({ page }) => {
    await openStory(page, 'forms-select--playground');
    const trigger = page.getByRole('combobox');
    await tabTo(page, trigger);
    await page.keyboard.press('Enter');
    // A key pressed before the menu takes focus is lost.
    await expect(active(page)).toBeFocused();
    await page.keyboard.press('End');
    await expect(active(page)).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('Enter');
    await expect(listbox(page)).toBeVisible();
    await expect(trigger).toHaveText('Choose an option');
  });

  test('searching keeps focus in the field and Enter picks', async ({ page }) => {
    await openStory(page, 'forms-select--playground', { args: { searchable: true } });
    const trigger = page.getByRole('combobox');
    await tabTo(page, trigger);
    await page.keyboard.press('Enter');
    const search = page.getByRole('searchbox', { name: 'Search…' });
    await expect(search).toBeFocused();
    await page.keyboard.type('al');
    await expect(page.getByRole('option')).toHaveCount(1);
    await expect(page.getByRole('status')).toHaveText('1 result');
    await expect(search).toHaveAttribute(
      'aria-activedescendant',
      (await page.getByRole('option').getAttribute('id'))!,
    );
    await page.keyboard.press('Enter');
    await expect(trigger).toHaveText('Alphabetical');
    await expect(trigger).toBeFocused();
  });

  test('says how many options a search left, or that none are', async ({ page }) => {
    await openStory(page, 'forms-select--playground', { args: { searchable: true } });
    await openMenu(page, page.getByRole('combobox'));
    const search = page.getByRole('searchbox');
    // Nothing to report before the first search.
    await expect(page.getByRole('status')).toHaveText('');
    await search.fill('st');
    await expect(page.getByRole('status')).toHaveText('2 results');
    await search.fill('zz');
    await expect(page.getByRole('status').filter({ hasText: /\S/ })).toHaveText(['No results']);
  });

  for (const searchable of [false, true]) {
    test(`Tab closes the menu and moves on, searchable ${searchable}`, async ({ page }) => {
      await openStory(page, 'forms-select--in-form');
      const city = combobox(page, 'City');
      const teams = combobox(page, 'Teams');
      // Teams is searchable.
      const [from, to] = searchable
        ? [teams, page.getByRole('button', { name: 'Send' })]
        : [city, teams];
      await tabTo(page, from);
      await page.keyboard.press('Enter');
      await expect(searchable ? page.getByRole('searchbox') : active(page)).toBeFocused();
      await pressTab(page);
      await expect(listbox(page)).toBeHidden();
      await expect(to).toBeFocused();
    });
  }

  test('focus returns to the field from every way out', async ({ page }) => {
    await openStory(page, 'forms-select--playground');
    const trigger = page.getByRole('combobox');
    await expectFocusReturns(trigger, listbox(page));
    await openMenu(page, trigger);
    await page.getByRole('option', { name: 'Oldest first' }).click();
    await expect(trigger).toBeFocused();
    await openMenu(page, trigger);
    await page.mouse.click(700, 500);
    await expect(listbox(page)).toBeHidden();
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
  });

  test('keeps focus in the menu when the highlighted option is removed', async ({ page }) => {
    await openStory(page, 'forms-select--motion');
    await toggle(page, 'more options')();
    await combobox(page).focus();
    await page.keyboard.press('Enter');
    await expect(active(page)).toBeFocused();
    await page.keyboard.press('End');
    await expect(active(page)).toHaveText('Leek');
    await toggle(page, 'more options')();
    await expect(page.getByRole('option')).toHaveCount(2);
    await page.keyboard.press('ArrowDown');
    await expect(active(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(combobox(page)).toBeFocused();
  });

  test('an empty menu closes with Escape', async ({ page }) => {
    await openStory(page, 'forms-select--content');
    for (const name of ['No options', 'No options, searchable']) {
      const trigger = page.getByRole('combobox', { name, exact: true });
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(menuOf(page)).toContainText('No results');
      await page.keyboard.press('Escape');
      await expect(menuOf(page)).toBeHidden();
      await expect(trigger).toBeFocused();
    }
  });

  test('opens a long list on the picked option', async ({ page }) => {
    await openStory(page, 'forms-select--content');
    const trigger = combobox(page, 'Many options');
    const recording = await recordMotion(page, {
      targets: { popup, picked: row('option:150') },
      action: async () => {
        await trigger.first().click();
        await listbox(page).waitFor();
      },
    });
    await expectSmooth(recording);
    await expect(page.getByRole('option', { name: 'Option 150' })).toBeInViewport();
    await expect(active(page)).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.getByRole('option', { name: 'Option 300' })).toBeInViewport();
    await page.keyboard.press('Home');
    await expect(page.getByRole('option', { name: 'Option 1', exact: true })).toBeInViewport();
  });
});

test.describe('in a scroll area', () => {
  for (const name of ['City', 'Team']) {
    test(`${name}: fades away with a field scrolled out of view, and back`, async ({ page }) => {
      await openStory(page, 'forms-select--in-scroll-area');
      await openMenu(page, combobox(page, name));
      // The menu follows the scroll at once, as it should: only the fade is judged.
      const scrollTo = async (top: number, opacity: string) => {
        const recording = await recordMotion(page, {
          targets: { popup },
          action: async () => {
            await page
              .getByTestId('area')
              .evaluate((area, value) => (area.scrollTop = value), top);
            await expect(menuOf(page)).toHaveCSS('opacity', opacity);
          },
        });
        await expectSmooth(recording, { properties: ['opacity'] });
      };
      await scrollTo(300, '0');
      // Nothing is left in the way of what is under it.
      await expect(menuOf(page)).toHaveCSS('pointer-events', 'none');
      await scrollTo(0, '1');
      await expect(menuOf(page)).toHaveCSS('pointer-events', 'auto');
      // And it closes as ever.
      await scrollTo(300, '0');
      await page.keyboard.press('Escape');
      await expect(listbox(page)).toBeHidden();
      await expect(combobox(page, name)).toBeFocused();
    });
  }
});

test.describe('in a container', () => {
  for (const [how, opens] of [
    ['a press', (field: Locator) => field.click()],
    ['a key', (field: Locator) => field.press('Enter')],
  ] as const) {
    test(`${how} opens the menu there, by its field, and the page stays`, async ({ page }) => {
      await openStory(page, 'forms-select--in-container');
      const field = combobox(page, 'City');
      await field.evaluate((element) => element.scrollIntoView({ block: 'center' }));
      const scrolled = () => page.evaluate(() => window.scrollY);
      const before = await scrolled();
      expect(before).toBeGreaterThan(0);

      await record(page, async () => {
        await opens(field);
        await listbox(page).waitFor();
      });
      await expect(page.getByTestId('container').getByRole('listbox')).toBeVisible();
      await expect(page.getByRole('option', { name: 'Warsaw' })).toBeFocused();
      expect(await scrolled()).toBe(before);
      const trigger = (await field.boundingBox())!;
      const menu = (await menuOf(page).boundingBox())!;
      expect(menu.y).toBeCloseTo(trigger.y + trigger.height + 8, 0);

      await record(page, press(page, 'Escape', false));
      await expect(field).toBeFocused();
      expect(await scrolled()).toBe(before);
    });
  }
});

test.describe('in a dialog', () => {
  test('the menu is on top, Escape closes it alone and focus stays inside', async ({ page }) => {
    await openStory(page, 'forms-select--in-modal');
    await page.getByRole('button', { name: 'Open dialog' }).click();
    const dialog = page.getByRole('dialog', { name: 'Preferences' });
    await expect(dialog).toBeVisible();
    for (const name of ['City', 'Team']) {
      const trigger = combobox(page, name);
      await settle(page);
      await expectFocusReturns(trigger, listbox(page));
      await expect(dialog).toBeVisible();
      await openMenu(page, trigger);
      const option = page.getByRole('option').first();
      const box = (await option.boundingBox())!;
      const top = await page.evaluate(
        ([x, y]) => document.elementFromPoint(x!, y!)?.closest('[role=option]') !== null,
        [box.x + box.width / 2, box.y + box.height / 2],
      );
      expect(top).toBe(true);
      await option.click();
      await expect(listbox(page)).toBeHidden();
    }
    await expectFocusTrapped(page, dialog);
  });
});

test.describe('forms', () => {
  test('is required, submits what was picked and resets', async ({ page }) => {
    await openStory(page, 'forms-select--in-form');
    const city = combobox(page, 'City');
    const teams = combobox(page, 'Teams');
    const sent = page.locator('output');
    await expect(city).toHaveAttribute('aria-required', 'true');
    await page.getByRole('button', { name: 'Send' }).focus();
    await page.keyboard.press('Enter');
    await expect(sent).toHaveText('');
    // Firefox keeps its own bubble open over the next click: start over.
    await openStory(page, 'forms-select--in-form');
    await openMenu(page, city);
    await page.getByRole('option', { name: 'Lisbon' }).click();
    await expect(listbox(page)).toBeHidden();
    await openMenu(page, teams);
    await page.getByRole('option', { name: 'Mobile' }).click();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(sent).toHaveText('city=lisbon&teams=design&teams=mobile');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(city).toHaveText('Choose an option');
    await expect(teams).toHaveText('Design');
  });

  test('looks disabled in a disabled fieldset', async ({ page }) => {
    await openStory(page, 'forms-select--in-fieldset');
    const disabled = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('span'));
      probe.style.color = 'var(--lurt-disabled-text)';
      const { color } = getComputedStyle(probe);
      probe.remove();
      return color;
    });
    for (const name of ['City', 'Team']) {
      const trigger = combobox(page, name);
      await expect(trigger).toBeDisabled();
      // The value or the placeholder, and the chevron.
      await expect(trigger.locator('[data-text]')).toHaveCSS('color', disabled);
      await expect(trigger.locator('> span').last()).toHaveCSS('color', disabled);
      await expect(trigger).toHaveCSS('cursor', 'not-allowed');
    }
  });

  test('the browser focuses a required field left empty', async ({ page }) => {
    await openStory(page, 'forms-select--in-form');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(combobox(page, 'City')).toBeFocused();
  });
});

test.describe('accessibility', () => {
  test('stories, closed', async ({ page }) => {
    await checkStoriesA11y(page, 'Forms/Select');
  });

  const states = [
    { name: 'open', story: 'menu-types', field: 'Sort by' },
    { name: 'groups', story: 'menu-types', field: 'Food' },
    { name: 'search', story: 'menu-types', field: 'City' },
    { name: 'multiple', story: 'menu-types', field: 'Teams' },
    { name: 'no options', story: 'content', field: 'No options' },
    { name: 'no options, search', story: 'content', field: 'No options, searchable' },
  ];
  for (const theme of ['light', 'dark'] as const) {
    for (const { name, story, field } of states) {
      test(`open menu: ${name}, ${theme}`, async ({ page }) => {
        await openStory(page, `forms-select--${story}`, { theme });
        await page.getByRole('combobox', { name: field, exact: true }).click();
        await expect(menuOf(page)).toBeVisible();
        await expectNoAxeViolations(page);
      });
    }

    test(`a search that finds nothing, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-select--menu-types', { theme });
      await openMenu(page, combobox(page, 'City'));
      await page.getByRole('searchbox').fill('zz');
      await expect(page.getByRole('option')).toHaveCount(0);
      await expectNoAxeViolations(page);
    });
  }

  test('the list is named like its field', async ({ page }) => {
    await openStory(page, 'forms-select--content');
    await page.getByRole('combobox', { name: 'One option' }).click();
    await expect(listbox(page)).toHaveAccessibleName('One option');
    await openStory(page, 'forms-select--menu-types');
    await openMenu(page, combobox(page, 'Sort by'));
    await expect(listbox(page)).toHaveAccessibleName('Sort by');
  });
});

test.describe('forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test.use(emulate.forcedColors);

  const outline = (element: Locator) =>
    element.evaluate((node) => {
      const style = getComputedStyle(node);
      return style.outlineStyle === 'none' ? 'none' : `${style.outlineWidth} ${style.outlineColor}`;
    });

  for (const searchable of [false, true]) {
    test(`shows the keyboard position alone, searchable ${searchable}`, async ({ page }) => {
      await openStory(page, 'forms-select--playground', {
        forcedColors: true,
        args: { searchable },
      });
      await page.getByRole('combobox').focus();
      await page.keyboard.press('Enter');
      await expect(
        searchable ? page.getByRole('searchbox') : page.locator('[role=option]:focus'),
      ).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await settle(page);
      const options = await page.getByRole('option').all();
      const outlines = await Promise.all(options.map(outline));
      expect(outlines.filter((value) => value.startsWith('2px'))).toHaveLength(1);
      expect(outlines.filter((value) => value !== 'none')).toHaveLength(1);
      // The menu keeps an edge, without a box around its round corners.
      expect(await outline(menuOf(page))).not.toBe('none');
      expect(await outline(menuOf(page).locator('..'))).toBe('none');
      if (searchable) {
        expect(await outline(page.getByRole('searchbox'))).toBe('none');
        expect(await outline(page.getByRole('searchbox').locator('..'))).toMatch(/^2px /);
      }
    });
  }

  test('tells the picked and the disabled options apart', async ({ page }) => {
    await openStory(page, 'forms-select--playground', { forcedColors: true });
    const trigger = page.getByRole('combobox');
    await openMenu(page, trigger);
    await page.getByRole('option', { name: 'Oldest first' }).click();
    await openMenu(page, trigger);
    const color = (name: string) =>
      page.getByRole('option', { name }).evaluate((node) => getComputedStyle(node).color);
    expect(await color('Archived')).not.toBe(await color('Newest first'));
    const check = (name: string) =>
      page.getByRole('option', { name }).locator('.motion-swap');
    await expect(check('Oldest first')).toHaveCSS('opacity', '1');
    await expect(check('Newest first')).toHaveCSS('opacity', '0');
  });
});

test.describe('layout', () => {
  test('one line keeps the designed heights', async ({ page }) => {
    await openStory(page, 'forms-select--menu-types');
    await openMenu(page, combobox(page, 'Food'));
    for (const option of await page.getByRole('option').all()) {
      expect((await option.boundingBox())!.height).toBeCloseTo(40, 0);
    }
    expect((await combobox(page, 'Food').boundingBox())!.height).toBe(40);
  });

  for (const dir of ['ltr', 'rtl'] as const) {
    test.describe(`320px wide, ${dir}`, () => {
      test.use(emulate.reflow);

      test('long labels wrap and nothing scrolls sideways', async ({ page }) => {
        await openStory(page, 'forms-select--long-content', { dir });
        await expectNoHorizontalScroll(page);
        for (const field of await page.getByRole('combobox').all()) {
          await openMenu(page, field);
          await expectNoHorizontalScroll(page);
          const menu = (await menuOf(page).boundingBox())!;
          expect(menu.x).toBeGreaterThanOrEqual(0);
          expect(menu.x + menu.width).toBeLessThanOrEqual(320);
          for (const option of await page.getByRole('option').all()) {
            expect(
              await option.evaluate((element) => element.scrollWidth - element.clientWidth),
            ).toBeLessThanOrEqual(0);
            const text = (await option.locator('span').first().boundingBox())!;
            const box = (await option.boundingBox())!;
            expect(text.height).toBeLessThanOrEqual(box.height);
          }
          await page.keyboard.press('Escape');
          await expect(listbox(page)).toBeHidden();
        }
      });
    });
  }

  test('right to left mirrors the field and the options', async ({ page }) => {
    await openStory(page, 'forms-select--playground', { dir: 'rtl', args: { searchable: true } });
    const trigger = page.getByRole('combobox');
    const x = async (locator: Locator) => (await locator.boundingBox())!.x;
    const value = trigger.locator('> span').first();
    expect(await x(trigger.locator('> span').last())).toBeLessThan(await x(value));
    await openMenu(page, trigger);
    await page.getByRole('option', { name: 'Oldest first' }).click();
    await openMenu(page, trigger);
    const option = page.getByRole('option', { name: 'Oldest first' });
    expect(await x(option.locator('.motion-swap'))).toBeLessThan(
      await x(option.locator('span').first()),
    );
    const search = page.getByRole('searchbox');
    expect(await x(search.locator('..').locator('svg'))).toBeGreaterThan(await x(search));
    await expect(option).toHaveCSS('padding-right', '16px');
    await expect(option).toHaveCSS('padding-left', '14px');
  });

  test.describe('200% zoom', () => {
    test.use(emulate.zoom200);

    test('the menu fits the screen and scrolls', async ({ page }) => {
      await openStory(page, 'forms-select--playground');
      await openMenu(page, page.getByRole('combobox'));
      await expectNoHorizontalScroll(page);
      const menu = (await menuOf(page).boundingBox())!;
      expect(menu.y).toBeGreaterThanOrEqual(0);
      expect(menu.y + menu.height).toBeLessThanOrEqual(360);
      await page.keyboard.press('End');
      await expect(page.getByRole('option', { name: 'Archived' })).toBeInViewport();
    });
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  for (const searchable of [false, true]) {
    test(`works with taps, searchable ${searchable}`, async ({ page }) => {
      await openStory(page, 'forms-select--playground', { args: { searchable } });
      const trigger = page.getByRole('combobox');
      await expectTargetSize(trigger);
      await trigger.tap();
      await expect(listbox(page)).toBeVisible();
      await settle(page);
      await expectTargetSize(page.getByRole('option'));
      // A tap must not raise the keyboard over the options.
      if (searchable) await expect(page.getByRole('searchbox')).not.toBeFocused();
      await page.getByRole('option', { name: 'Oldest first' }).tap();
      await expect(listbox(page)).toBeHidden();
      await expect(trigger).toHaveText('Oldest first');
      await trigger.tap();
      await expect(listbox(page)).toBeVisible();
      await settle(page);
      await page.touchscreen.tap(360, 800);
      await expect(listbox(page)).toBeHidden();
    });
  }
});

test.describe('with something before its labels', () => {
  const story = 'forms-select--rich-options';
  const box = async (locator: Locator) => (await locator.boundingBox())!;
  const named = (page: Page, name: string) => page.getByRole('combobox', { name });

  test('keeps the height of the pill and lines up the labels', async ({ page }) => {
    await openStory(page, story);
    expect((await box(named(page, 'Status'))).height).toBe(32);
    expect((await box(named(page, 'Assignee'))).height).toBe(40);
    expect((await box(named(page, 'Priority'))).height).toBe(48);
    await named(page, 'Assignee').click();
    await page.getByRole('listbox').waitFor();
    await settle(page);
    const labels = await page
      .locator('[role=option] [data-leading] + span')
      .evaluateAll((spans) => spans.map((span) => span.getBoundingClientRect().x));
    expect(labels).toHaveLength(5);
    expect(new Set(labels).size).toBe(1);
  });

  test('cross-fades the picked value without moving the pill', async ({ page }) => {
    await openStory(page, story);
    const trigger = named(page, 'Priority');
    await trigger.click();
    await page.getByRole('listbox').waitFor();
    await settle(page);
    const field = '#storybook-root [data-field]:nth-child(4)';
    await expectSmooth(
      await recordMotion(page, {
        targets: {
          trigger: `${field} [data-field-control]`,
          // The placeholder is on its way out as the value comes.
          value: `${field} [data-text*="Done"]`,
        },
        action: async () => {
          await page.getByRole('option', { name: 'Done' }).click();
          await page.getByRole('listbox').waitFor({ state: 'hidden' });
        },
      }),
    );
  });
});
