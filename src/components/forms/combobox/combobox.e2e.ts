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
  type Recording,
} from '../../../test/browser';

const field = '[data-testid=field]';
const control = `${field} [data-field-control]`;
const chip = (name: string) => `${field} [data-value="${name}"]`;
const popup = '[data-combobox-menu]';
const cell = `${field} [data-tags-field]`;
const below = '[data-testid=below]';
const row = (value: string) => `[data-row="option:${value}"]`;

const input = (page: Page) => page.locator(`${field} input[role=combobox]`);
// The open menu hides the rest of the page from screen readers, chips included.
const x = (page: Page, name: string) =>
  page.getByRole('button', { name: `Remove ${name}`, includeHidden: true });
const toggle = (page: Page, name: string) => page.getByRole('button', { name: `Toggle ${name}` });
const chips = (page: Page) => page.locator(`${field} [data-slot=tag]`);
const option = (page: Page, name: string) => page.getByRole('option', { name });
const box = async (locator: Locator) => (await locator.boundingBox())!;
const height = async (locator: Locator) => (await box(locator)).height;
const radius = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).borderTopLeftRadius);

/** Records one change and expects it to be smooth. */
async function smooth(
  page: Page,
  what: Record<string, string>,
  action: () => Promise<unknown>,
  options?: AnalyzeOptions,
) {
  const recording = await recordMotion(page, { targets: what, action });
  // The input fills what the chips leave of a line: it has no edge to see, so
  // only where it starts has to move smoothly, not how wide it is.
  const only = (keep: (name: string) => boolean): Recording => {
    const pick = <T>(all: Record<string, T>) =>
      Object.fromEntries(Object.entries(all).filter(([name]) => keep(name)));
    return {
      ...recording,
      settled: pick(recording.settled),
      frames: recording.frames.map((frame) => ({ ...frame, targets: pick(frame.targets) })),
    };
  };
  await expectSmooth(
    only((name) => name !== 'input'),
    options,
  );
  if (what['input']) {
    await expectSmooth(
      only((name) => name === 'input'),
      { ...options, properties: ['x', 'y', 'opacity'] },
    );
  }
}

async function openMenu(page: Page) {
  await input(page).click();
  await page.getByRole('listbox').waitFor();
  await settle(page);
}

test.describe('shape and layout', () => {
  test('is a 44px pill on one line and has a 24px radius once the chips wrap', async ({ page }) => {
    await openStory(page, 'forms-combobox--controlled');
    const pill = page.locator(control);
    expect(await height(pill)).toBe(44);
    // The corner of a wrapped field, which is a pill on one line of 44px.
    expect(await radius(pill)).toBe('24px');
    for (const name of ['Marek', 'Ola Nowak', 'Jola Zielińska']) await toggle(page, name).click();
    await settle(page);
    expect(await height(pill)).toBeGreaterThan(70);
    expect(await radius(pill)).toBe('24px');
  });

  test('lays the chips out as the design does', async ({ page }) => {
    await openStory(page, 'forms-combobox--many-chips');
    const pill = page.locator(control);
    // Three lines of 28 with 6 between, 7 around and the border.
    await expect.poll(() => height(pill)).toBe(112);
    const field_ = await box(pill);
    const first = await box(page.locator(chip('Design')));
    expect(first.height).toBe(28);
    expect(first.x - field_.x).toBe(9);
    expect(first.y - field_.y).toBe(8);
    const second = await box(page.locator(chip('Frontend')));
    expect(second.x - first.x - first.width).toBeCloseTo(6, 1);
    // The search stays in sight, on a line of its own.
    await expect(input(page)).toHaveAttribute('placeholder', 'Search people…');
    expect((await box(page.locator(cell))).y - field_.y).toBe(76);
  });

  test('keeps the variants of the design 44px high', async ({ page }) => {
    await openStory(page, 'forms-combobox--all-states');
    const all = await page.locator('[data-field-control]').all();
    expect(all).toHaveLength(7);
    for (const pill of all) expect(await height(pill)).toBe(44);
  });

  test('opens a menu as wide as the field, centred 8px under it', async ({ page }) => {
    await openStory(page, 'forms-combobox--playground');
    await openMenu(page);
    const [anchor, menu] = await Promise.all([
      box(page.locator(control)),
      box(page.locator(popup)),
    ]);
    expect(menu.width).toBeCloseTo(anchor.width, 0);
    expect(menu.x).toBeCloseTo(anchor.x, 0);
    expect(menu.y - anchor.y - anchor.height).toBeCloseTo(8, 0);
  });

  test('keeps the loading line under the text after the chips', async ({ page }) => {
    await openStory(page, 'forms-combobox--controlled');
    await page.getByRole('button', { name: 'Toggle loading' }).click();
    const line = page.locator(`${field} [data-field-loading]`);
    const under = async () => {
      const [a, b, c] = await Promise.all([
        box(line),
        box(input(page)),
        box(page.locator(control)),
      ]);
      return {
        start: a.x - b.x,
        end: c.x + c.width - a.x - a.width,
        bottom: c.y + c.height - a.y - a.height,
      };
    };
    await settle(page);
    // From where the text starts (6px in) to the 24px inset at the other end.
    await expect.poll(async () => (await under()).start).toBeCloseTo(6, 0);
    expect((await under()).end).toBeCloseTo(24, 0);
    expect((await under()).bottom).toBeCloseTo(5, 0);
    // Another chip: the line follows the text.
    await toggle(page, 'Marek').click();
    await settle(page);
    await expect.poll(async () => (await under()).start).toBeCloseTo(6, 0);
  });

  test('scrolls hundreds of options inside the menu', async ({ page }) => {
    await openStory(page, 'forms-combobox--long-list');
    await openMenu(page);
    const list = page.getByRole('listbox');
    expect(await height(page.locator(popup))).toBeLessThanOrEqual(400);
    expect(await list.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
    // The keyboard takes the list along.
    await page.keyboard.press('ArrowUp');
    await expect(option(page, 'Person 300')).toHaveAttribute('data-highlighted');
    await expect(option(page, 'Person 300')).toBeInViewport();
    await input(page).fill('Person 29');
    await expect(page.getByRole('option')).toHaveCount(11);
  });

  test('folds only the rows that can be seen when a search drops hundreds', async ({ page }) => {
    await openStory(page, 'forms-combobox--long-list');
    await openMenu(page);
    // Looks as soon as a row in sight starts to fold: is one far down still there?
    const far = page.evaluate(
      ([near, away]) =>
        new Promise<boolean>((resolve) => {
          new MutationObserver((_, observer) => {
            if (!document.querySelector(`${near}[data-ending-style]`)) return;
            observer.disconnect();
            resolve(document.querySelector(away!) !== null);
          }).observe(document.body, { subtree: true, childList: true, attributes: true });
        }),
      [row('Person 2'), row('Person 250')],
    );
    await input(page).fill('Person 1');
    expect(await far).toBe(false);
    await expect(page.locator(row('Person 2'))).toHaveCount(0);
    // Back again, both unfold.
    await input(page).fill('');
    await expect(page.getByRole('option', { name: 'Person 2', exact: true })).toBeVisible();
    await expect(page.locator(row('Person 250'))).toHaveCount(1);
  });
});

test.describe('motion', () => {
  test('opens and closes the menu smoothly', async ({ page }) => {
    await openStory(page, 'forms-combobox--playground');
    await settle(page);
    await smooth(page, { popup }, async () => {
      await input(page).click();
      await page.getByRole('listbox').waitFor();
    });
    await settle(page);
    await smooth(page, { popup }, async () => {
      await page.keyboard.press('Escape');
      await page.getByRole('listbox').waitFor({ state: 'hidden' });
    });
  });

  test('turns round when closed halfway', async ({ page }) => {
    await openStory(page, 'forms-combobox--playground');
    await settle(page);
    await smooth(
      page,
      { popup },
      async () => {
        await input(page).click();
        await page.waitForTimeout(100);
        await page.keyboard.press('Escape');
      },
      // It grows and then goes: the growing reads as backward.
      { allowReturn: true, ignore: ['backward'] },
    );
    await expect(page.getByRole('listbox')).toBeHidden();
  });

  test('folds the rows away and back as you type', async ({ page }) => {
    await openStory(page, 'forms-combobox--playground');
    await openMenu(page);
    const what = { popup, anna: row('Anna'), ola: row('Ola Nowak') };
    await smooth(page, what, () => input(page).fill('ol'));
    await expect(page.getByRole('option')).toHaveCount(3);
    await settle(page);
    await smooth(page, what, () => input(page).fill(''));
    await expect(page.getByRole('option')).toHaveCount(8);
  });

  test('brings in the empty row and the create action smoothly', async ({ page }) => {
    await openStory(page, 'forms-combobox--create-action');
    await openMenu(page);
    const what = {
      popup,
      message: '[data-row=message]',
      create: '[data-row=create]',
      anna: row('Anna'),
    };
    await smooth(page, what, () => input(page).fill('Zuza'));
    await expect(option(page, 'Invite “Zuza”')).toHaveAttribute('data-highlighted');
    await expect(page.locator(popup)).toContainText('No people found');
    await settle(page);
    await smooth(page, what, () => input(page).fill('Anna'));
    await expect(page.getByRole('option')).toHaveText(['Anna']);
  });

  test('adds a chip and drops a chip smoothly, menu open', async ({ page }) => {
    await openStory(page, 'forms-combobox--playground');
    await openMenu(page);
    const what = { control, popup, anna: chip('Anna'), input: cell };
    await smooth(page, what, () => option(page, 'Anna').click());
    await expect(chips(page)).toHaveCount(1);
    await settle(page);
    await smooth(page, what, () => x(page, 'Anna').click());
    await expect(chips(page)).toHaveCount(0);
    await expect(input(page)).toBeFocused();
  });

  test('grows onto new lines and shrinks back, the menu following', async ({ page }) => {
    await openStory(page, 'forms-combobox--playground');
    await openMenu(page);
    await option(page, 'Jola Zielińska').click();
    await option(page, 'Olek Wiśniewski').click();
    await settle(page);
    const what = { control, popup, below, input: cell };
    await smooth(page, what, () => option(page, 'Piotr Kowal').click());
    expect(await height(page.locator(control))).toBeGreaterThan(70);
    await settle(page);
    await smooth(page, what, () => x(page, 'Piotr Kowal').click());
    await expect(chips(page)).toHaveCount(2);
  });

  for (const name of ['Design', 'Marketing', 'Research']) {
    test(`closes up smoothly around ${name} as it leaves`, async ({ page }) => {
      await openStory(page, 'forms-combobox--many-chips');
      await settle(page);
      const others = ['Frontend', 'Mobile'];
      await smooth(
        page,
        {
          control,
          below,
          leaving: chip(name),
          input: cell,
          ...Object.fromEntries(others.map((other) => [other, chip(other)])),
        },
        () => x(page, name).click(),
      );
      await expect(chips(page)).toHaveCount(5);
    });
  }

  test('takes values set from outside smoothly, also turning round halfway', async ({ page }) => {
    await openStory(page, 'forms-combobox--controlled');
    await settle(page);
    const what = { control, below, marek: chip('Marek'), input: cell };
    await smooth(page, what, () => toggle(page, 'Marek').click());
    await settle(page);
    await smooth(page, what, () => toggle(page, 'Marek').click());
    await settle(page);
    await smooth(
      page,
      what,
      async () => {
        await toggle(page, 'Marek').click();
        await page.waitForTimeout(150);
        await toggle(page, 'Marek').click();
      },
      // The chip was not there and is not again: it grows in and goes back.
      { allowReturn: true, ignore: ['backward'] },
    );
    await expect(chips(page)).toHaveCount(1);
  });

  test('brings the loading line in and out without moving anything', async ({ page }) => {
    await openStory(page, 'forms-combobox--controlled');
    await settle(page);
    const what = { control, below, line: `${field} [data-field-loading]` };
    const loading = page.getByRole('button', { name: 'Toggle loading' });
    await smooth(page, what, () => loading.click());
    await settle(page);
    await smooth(page, what, () => loading.click());
    await expect(page.locator(what.line)).toHaveCount(0);
  });

  test('swaps results from a server smoothly, keeping the old ones meanwhile', async ({ page }) => {
    await openStory(page, 'forms-combobox--server-search');
    await openMenu(page);
    await expect(page.getByRole('option')).toHaveCount(8);
    await input(page).fill('ol');
    // The old results stay while the new ones load.
    await expect(page.locator(`${field} [data-field-loading]`)).toBeAttached();
    expect(await page.getByRole('option').count()).toBe(8);
    await settle(page);
    await smooth(page, { popup, anna: row('Anna'), ola: row('Ola Nowak') }, async () => {
      await expect(page.getByRole('option')).toHaveCount(3);
    });
    await settle(page);
    await input(page).fill('zzz');
    await expect(page.locator(popup)).toContainText('No results');
    await settle(page);
    // Nothing to keep this time: it says that it is searching.
    await smooth(page, { popup, message: '[data-row=message]' }, async () => {
      await input(page).fill('zzzz');
      await expect(page.locator(popup)).toContainText('Searching…');
    });
  });

  test('fades out in place over a pick from a search, as the field grows', async ({ page }) => {
    await openStory(page, 'forms-combobox--playground');
    await openMenu(page);
    await option(page, 'Jola Zielińska').click();
    await option(page, 'Olek Wiśniewski').click();
    await input(page).fill('pio');
    // The pointer still rests where the rows were.
    await expect(option(page, 'Piotr Kowal')).toHaveAttribute('data-highlighted');
    await settle(page);
    await expect(option(page, 'Piotr Kowal')).toHaveAttribute('data-highlighted');
    await smooth(page, { control, below, popup, found: row('Piotr Kowal'), input: cell }, () =>
      page.keyboard.press('Enter'),
    );
    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(chips(page)).toHaveCount(3);
  });

  test('closes smoothly over a create, keeping what it showed', async ({ page }) => {
    await openStory(page, 'forms-combobox--create-action');
    await openMenu(page);
    await input(page).fill('Zuza');
    await settle(page);
    await smooth(
      page,
      { control, below, popup, create: '[data-row=create]', message: '[data-row=message]' },
      () => page.keyboard.press('Enter'),
    );
    await expect(chips(page)).toHaveText(['Zuza']);
  });

  test('turns round when reopened while it closes', async ({ page }) => {
    await openStory(page, 'forms-combobox--playground');
    await openMenu(page);
    await input(page).fill('ol');
    await settle(page);
    await smooth(
      page,
      { popup },
      async () => {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(100);
        await page.keyboard.press('ArrowDown');
        await page.getByRole('listbox').waitFor();
      },
      // It shrinks, then grows with all the options again.
      { allowReturn: true, ignore: ['backward'] },
    );
    await expect(page.getByRole('option')).toHaveCount(8);
  });

  test('filters smoothly when the menu opens upwards', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 640 });
    await openStory(page, 'forms-combobox--playground');
    await page
      .locator(field)
      .evaluate((element) => ((element as HTMLElement).style.marginTop = '440px'));
    await openMenu(page);
    await expect(page.locator(popup)).toHaveAttribute('data-side', 'top');
    // The recorder reads a frame before the positioner has answered the new
    // size, so here the edge next to the field is read after each paint.
    await page.evaluate((selector) => {
      const menu = document.querySelector(selector)!;
      const edges: number[] = [];
      (window as unknown as { edges: number[] }).edges = edges;
      const frame = () =>
        setTimeout(() => {
          edges.push(menu.getBoundingClientRect().bottom);
          if (edges.length < 90) requestAnimationFrame(frame);
        });
      requestAnimationFrame(frame);
    }, popup);
    const anchor = await box(page.locator(control));
    await input(page).fill('ol');
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { edges: number[] }).edges.length))
      .toBe(90);
    for (const edge of await page.evaluate(() => (window as unknown as { edges: number[] }).edges)) {
      expect(Math.abs(anchor.y - 8 - edge)).toBeLessThanOrEqual(1);
    }
    await expect(page.getByRole('option')).toHaveCount(3);
    await input(page).fill('');
    await settle(page);
    const recording = await recordMotion(page, {
      targets: { popup },
      action: () => input(page).fill('ol'),
    });
    await expectSmooth(recording, { properties: ['height', 'width', 'opacity'] });
  });

  test('brings in the error of a required field smoothly', async ({ page }) => {
    await openStory(page, 'forms-combobox--in-form');
    await settle(page);
    const save = page.getByRole('button', { name: 'Save' });
    await smooth(page, { save: 'button[type=submit]' }, () => save.click());
    await expect(page.getByRole('combobox', { name: 'Team members' })).toBeFocused();
    await expect(page.getByRole('combobox', { name: 'Team members' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('fades the menu, the rows and the chips without moving them', async ({ page }) => {
    await openStory(page, 'forms-combobox--playground', { reducedMotion: true });
    await settle(page);
    const still = { reducedMotion: true };
    await smooth(
      page,
      { popup },
      async () => {
        await input(page).click();
        await page.getByRole('listbox').waitFor();
      },
      still,
    );
    await settle(page);
    await smooth(page, { popup, anna: row('Anna') }, () => input(page).fill('ol'), still);
    await settle(page);
    await input(page).fill('');
    await settle(page);
    await smooth(page, { popup, chip: chip('Anna') }, () => option(page, 'Anna').click(), still);
    await settle(page);
    await smooth(page, { popup, chip: chip('Anna') }, () => x(page, 'Anna').click(), still);
  });

  test('changes the size of the field at once', async ({ page }) => {
    await openStory(page, 'forms-combobox--controlled', { reducedMotion: true });
    await settle(page);
    await toggle(page, 'Marek').click();
    await toggle(page, 'Ola Nowak').click();
    await settle(page);
    await smooth(page, { control, below }, () => toggle(page, 'Jola Zielińska').click(), {
      reducedMotion: true,
    });
  });
});

test.describe('keyboard and focus', () => {
  test('shows focus on the field and on each X', async ({ page }) => {
    await openStory(page, 'forms-combobox--many-chips');
    await tabTo(page, input(page));
    await expect(page.locator(control)).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('ArrowLeft');
    await expect(x(page, 'Research')).toBeFocused();
    await expect(chips(page).last()).not.toHaveCSS('box-shadow', 'none');
    await page.keyboard.press('Home');
    await expect(x(page, 'Design')).toBeFocused();
    await page.keyboard.press('End');
    await expect(input(page)).toBeFocused();
  });

  test('is one Tab stop', async ({ page }) => {
    await openStory(page, 'forms-combobox--in-form');
    await tabTo(page, page.getByRole('combobox', { name: 'Team members' }));
    await page.keyboard.type('mar');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Remove Marek' })).toBeVisible();
    await tabTo(page, page.getByRole('combobox', { name: 'Owner' }));
    await expect(page.getByRole('listbox')).toBeHidden();
  });

  test('searches, picks and removes without the pointer', async ({ page }) => {
    await openStory(page, 'forms-combobox--playground');
    await tabTo(page, input(page));
    await page.keyboard.type('ol');
    await expect(option(page, 'Ola Nowak')).toHaveAttribute('data-highlighted');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(chips(page)).toHaveText(['Olek Wiśniewski']);
    await expect(page.getByRole('listbox')).toBeHidden();
    // It opens on the picked option, and the next one is below it.
    await page.keyboard.press('ArrowDown');
    await expect(option(page, 'Olek Wiśniewski')).toHaveAttribute('data-highlighted');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(chips(page)).toHaveCount(2);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
    await page.keyboard.press('ArrowLeft');
    await expect(x(page, 'Jola Zielińska')).toBeFocused();
    await page.keyboard.press('Delete');
    // The last chip hands focus on to what follows it: the input.
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('Backspace');
    await expect(chips(page)).toHaveCount(0);
    await expect(input(page)).toBeFocused();
  });

  test('keeps focus somewhere as chips are removed one by one', async ({ page }) => {
    await openStory(page, 'forms-combobox--many-chips');
    await tabTo(page, input(page));
    await page.keyboard.press('ArrowLeft');
    for (let left = 5; left >= 0; left--) {
      await page.keyboard.press('Backspace');
      await expect(chips(page)).toHaveCount(left);
      expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
    }
    await expect(input(page)).toBeFocused();
  });

  test('keeps focus in the input on presses on the field, a chip and an option', async ({
    page,
  }) => {
    await openStory(page, 'forms-combobox--many-chips');
    await page.locator(chip('Design')).click({ position: { x: 8, y: 14 } });
    await expect(input(page)).toBeFocused();
    await expect(page.getByRole('listbox')).toBeVisible();
    await page.keyboard.press('Escape');
    await x(page, 'Design').click();
    await expect(input(page)).toBeFocused();
    await expect(chips(page)).toHaveCount(5);
  });

  test('closes when the page is pressed', async ({ page }) => {
    await openStory(page, 'forms-combobox--playground');
    await openMenu(page);
    await page.locator(below).click({ position: { x: 1, y: 1 }, force: true });
    await page.mouse.click(5, 5);
    await expect(page.getByRole('listbox')).toBeHidden();
  });

  test('opens above a dialog, closes first and leaves the dialog open', async ({ page }) => {
    await openStory(page, 'forms-combobox--in-dialog');
    await page.getByRole('button', { name: 'Share project' }).click();
    const dialog = page.getByRole('dialog', { name: 'Share project' });
    const search = dialog.getByRole('combobox', { name: 'Team members' });
    await search.click();
    await option(page, 'Marek').click();
    await option(page, 'Anna').click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(dialog).toBeVisible();
    // Escape does not take the picks away: it closes the dialog.
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

test.describe('forms', () => {
  test('submits, resets and asks for a pick', async ({ page }) => {
    await openStory(page, 'forms-combobox--in-form');
    const save = page.getByRole('button', { name: 'Save' });
    await save.click();
    await expect(page.locator('output')).toHaveText('');
    const members = page.getByRole('combobox', { name: 'Team members' });
    await members.fill('ola');
    await option(page, 'Ola Nowak').click();
    await page.getByRole('combobox', { name: 'Owner' }).fill('jo');
    await option(page, 'Jola Zielińska').click();
    await save.click();
    await expect(page.locator('output')).toHaveText(
      '{"members":["Ola Nowak"],"owner":["Jola Zielińska"]}',
    );
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.getByRole('button', { name: 'Remove Ola Nowak' })).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Owner' })).toHaveValue('');
  });
});

test.describe('accessibility', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`has no violations open and empty, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-combobox--create-action', { theme });
      await openMenu(page);
      await option(page, 'Anna').click();
      await settle(page);
      await expectNoAxeViolations(page);
      await input(page).fill('Zuza');
      await expect(option(page, 'Invite “Zuza”')).toBeVisible();
      await settle(page);
      await expectNoAxeViolations(page);
    });
  }

  test('has no violations in any story', async ({ page }) => {
    await checkStoriesA11y(page, 'Forms/Combobox');
  });

  test('has targets of 24px', async ({ page }) => {
    await openStory(page, 'forms-combobox--many-chips');
    await expectTargetSize(page.locator(`${field} [data-slot=tag] button`));
    await openMenu(page);
    await expectTargetSize(page.getByRole('option'));
  });
});

test.describe('right to left', () => {
  test('mirrors the field, the menu and the arrows', async ({ page }) => {
    await openStory(page, 'forms-combobox--many-chips', { dir: 'rtl' });
    const pill = await box(page.locator(control));
    const first = await box(page.locator(chip('Design')));
    expect(pill.x + pill.width - first.x - first.width).toBe(9);
    await tabTo(page, input(page));
    await page.keyboard.press('ArrowRight');
    await expect(x(page, 'Research')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(x(page, 'Mobile')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(input(page)).toBeFocused();
    await openMenu(page);
    const menu = await box(page.locator(popup));
    expect(menu.x).toBeCloseTo(pill.x, 0);
    // The check is at the start of the line, which is the left.
    const picked = option(page, 'Design');
    const check = await box(picked.locator('svg'));
    expect(check.x - (await box(picked)).x).toBeLessThan(20);
  });

  test('adds and removes smoothly', async ({ page }) => {
    await openStory(page, 'forms-combobox--controlled', { dir: 'rtl' });
    await settle(page);
    const what = { control, below, marek: chip('Marek'), input: cell };
    await smooth(page, what, () => toggle(page, 'Marek').click());
    await settle(page);
    await smooth(page, what, () => toggle(page, 'Marek').click());
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('shows focus, the highlight, the check and the menu', async ({ page }) => {
    await openStory(page, 'forms-combobox--many-chips', { forcedColors: true });
    await tabTo(page, input(page));
    await page.keyboard.press('ArrowLeft');
    await expectFocusVisible(x(page, 'Research'));
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowDown');
    const highlighted = page.locator('[role=option][data-highlighted]');
    await expect(highlighted).toHaveCSS('outline-style', 'solid');
    await expect(page.locator(popup)).toHaveCSS('outline-style', 'solid');
    await expect(option(page, 'Design').locator('svg')).toBeVisible();
  });
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('fits, open', async ({ page }) => {
    await openStory(page, 'forms-combobox--many-chips');
    await input(page).click();
    await page.getByRole('listbox').waitFor();
    await settle(page);
    await expectNoHorizontalScroll(page);
    const menu = await box(page.locator(popup));
    expect(menu.y).toBeGreaterThanOrEqual(0);
    expect(menu.y + menu.height).toBeLessThanOrEqual(360);
  });
});

test.describe('320px', () => {
  test.use(emulate.reflow);

  test('cuts long chips and wraps long options', async ({ page }) => {
    await openStory(page, 'forms-combobox--long-content');
    await expectNoHorizontalScroll(page);
    const pill = await box(page.locator(control));
    for (const each of await chips(page).all()) {
      expect((await box(each)).width).toBeLessThanOrEqual(pill.width - 16);
    }
    await openMenu(page);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('opens, picks and removes with taps', async ({ page }) => {
    await openStory(page, 'forms-combobox--playground');
    await input(page).tap();
    await option(page, 'Marek').tap();
    await option(page, 'Anna').tap();
    await expect(chips(page)).toHaveText(['Marek', 'Anna']);
    await x(page, 'Marek').tap();
    await expect(chips(page)).toHaveText(['Anna']);
  });
});

test.describe('with something before its labels', () => {
  const story = 'forms-combobox--rich-options';
  const [reviewers, assignee] = [
    '#storybook-root [data-field]:nth-child(1)',
    '#storybook-root [data-field]:nth-child(3)',
  ];
  const owner = (page: Page) => page.getByRole('combobox', { name: 'Assignee' });
  const lead = `${assignee} [data-combobox-leading]`;
  const single = {
    lead,
    input: `${assignee} input[role=combobox]`,
    control: `${assignee} [data-field-control]`,
  };

  test('puts the avatar of a chip 4px inside it', async ({ page }) => {
    await openStory(page, story);
    const tag = page.locator(`${reviewers} [data-value="anna"]`);
    const avatar = tag.locator('[data-leading] > *');
    const [outer, inner] = [await box(tag), await box(avatar)];
    expect(outer.height).toBe(28);
    expect(inner.width).toBe(20);
    expect(inner.x - outer.x).toBeCloseTo(4, 0);
    expect(inner.y - outer.y).toBeCloseTo(4, 0);
  });

  test('adds and removes a chip with an avatar smoothly', async ({ page }) => {
    await openStory(page, story);
    await page.getByRole('combobox', { name: 'Reviewers' }).click();
    await settle(page);
    const what = {
      control: `${reviewers} [data-field-control]`,
      chip: `${reviewers} [data-value="jan"]`,
      avatar: `${reviewers} [data-value="jan"] [data-leading]`,
    };
    await smooth(page, what, () => option(page, 'Jan Lis').click());
    await smooth(page, what, () => x(page, 'Jan Lis').click());
  });

  test('folds the avatar of a single pick away for a search and back', async ({ page }) => {
    await openStory(page, story);
    await expect(page.locator(lead)).toHaveCount(1);
    // Where the text starts has to move smoothly; the input is as wide as what is left.
    await smooth(page, single, async () => {
      await owner(page).fill('ja');
      await expect(page.locator(lead)).toHaveCount(0);
    });
    await settle(page);
    await smooth(page, single, async () => {
      await option(page, 'Jan Lis').click();
      await page.locator(lead).waitFor();
    });
    await settle(page);
    expect((await box(page.locator(lead))).width).toBe(26);
  });

  test.describe('reduced motion', () => {
    test.use(emulate.reducedMotion);

    test('only fades it', async ({ page }) => {
      await openStory(page, story);
      await expectSmooth(
        await recordMotion(page, {
          targets: { lead },
          action: async () => {
            await owner(page).fill('ja');
            await expect(page.locator(lead)).toHaveCount(0);
          },
        }),
        { reducedMotion: true },
      );
    });
  });

  test('fits a narrow page right to left, with targets big enough', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openStory(page, story, { dir: 'rtl' });
    await expectNoHorizontalScroll(page);
    await expectTargetSize(page.locator(`${reviewers} [data-slot=tag] button`), 12);
    const tag = page.locator(`${reviewers} [data-value="anna"]`);
    const [outer, inner] = [await box(tag), await box(tag.locator('[data-leading] > *'))];
    expect(outer.x + outer.width - (inner.x + inner.width)).toBeCloseTo(4, 0);
  });
});
