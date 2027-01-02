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
  type AnalyzeOptions,
} from '../../../test/browser';

const reversed: AnalyzeOptions = { ignore: ['jitter', 'backward', 'flicker', 'missing'] };

// Each toggle by its value: by place, one that leaves would hand its name to the
// next, which reads as a jump.
const named = Object.fromEntries(
  ['horizontal', 'vertical'].flatMap((group) => [
    [group, `[data-testid=${group}]`],
    ...['list', 'board', 'calendar', 'table'].map((view) => [
      `${group} ${view}`,
      `[data-testid=${group}] > [data-view=${view}]`,
    ]),
  ]),
);

for (const type of ['joined', 'separate'] as const) {
  test(`a toggle joins and leaves a ${type} group smoothly`, async ({ page }) => {
    await openStory(page, 'forms-togglegroup--motion', { args: { variant: type } });
    for (const name of ['Toggle table', 'Toggle table', 'Toggle board', 'Toggle board']) {
      const button = page.getByRole('button', { name });
      await expectSmooth(
        await recordMotion(page, { targets: named, action: () => button.click() }),
        { ignore: ['missing'] },
      );
    }
  });
}

test('a new label in a group eases its width', async ({ page }) => {
  await openStory(page, 'forms-togglegroup--motion');
  const rename = page.getByRole('button', { name: 'Rename list' });
  for (let time = 0; time < 2; time++) {
    await expectSmooth(await recordMotion(page, { targets: named, action: () => rename.click() }), {
      ignore: ['missing'],
    });
  }
});

test('takes changes of mind halfway', async ({ page }) => {
  await openStory(page, 'forms-togglegroup--motion');
  for (const name of ['Toggle table', 'Toggle board']) {
    const button = page.getByRole('button', { name });
    for (const times of [2, 4]) {
      await expectSmooth(
        await recordMotion(page, {
          targets: named,
          action: async () => {
            for (let time = 0; time < times; time++) {
              await button.click();
              await page.waitForTimeout(150);
            }
          },
        }),
        reversed,
      );
    }
  }
  await settle(page);
  await expect(page.getByTestId('horizontal').getByRole('button')).toHaveText([
    'List',
    'Board',
    'Calendar',
  ]);
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('a toggle only fades', async ({ page }) => {
    await openStory(page, 'forms-togglegroup--motion', { reducedMotion: true });
    for (const name of ['Toggle table', 'Toggle table']) {
      const button = page.getByRole('button', { name });
      await expectSmooth(
        await recordMotion(page, { targets: named, action: () => button.click() }),
        // The group and the neighbours take their new places at once.
        { reducedMotion: true, ignore: ['missing', 'moved'] },
      );
      await settle(page);
    }
  });
});

test('arrows move and follow the direction of the text', async ({ page }) => {
  for (const [dir, forward] of [
    ['ltr', 'ArrowRight'],
    ['rtl', 'ArrowLeft'],
  ] as const) {
    await openStory(page, 'forms-togglegroup--playground', { dir });
    const list = page.getByRole('button', { name: 'List' });
    const board = page.getByRole('button', { name: 'Board' });
    await tabTo(page, list);
    await expectFocusVisible(list);
    await page.keyboard.press(forward);
    await expect(board).toBeFocused();
    await expectFocusVisible(board);
    await page.keyboard.press('End');
    await expect(page.getByRole('button', { name: 'Calendar' })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(list).toBeFocused();
    // The first one is on the side the text starts.
    const [first, second] = [await list.boundingBox(), await board.boundingBox()];
    expect(first!.x < second!.x).toBe(dir === 'ltr');
  }
});

test('keeps a tab stop after the toggle that had focus is removed', async ({ page }) => {
  await openStory(page, 'forms-togglegroup--motion');
  const group = page.getByTestId('horizontal');
  const board = group.getByRole('button', { name: 'Board' });
  const remove = page.getByRole('button', { name: 'Toggle board' });
  await board.focus();
  // Without moving focus, as a shortcut or a timer would.
  await remove.evaluate((button: HTMLButtonElement) => button.click());
  await expect(group.getByRole('button', { name: 'Calendar' })).toBeFocused();
  await expect(group.locator('button')).toHaveCount(2);
  await expect(group.getByRole('button', { name: 'Calendar' })).toBeFocused();
  // Tab still finds the group from before it.
  await page.getByRole('button', { name: 'Rename list' }).focus();
  await pressTab(page);
  await expect(group.locator('button:focus')).toHaveCount(1);
});

test('the same after a toggle that was not focused is removed', async ({ page }) => {
  await openStory(page, 'forms-togglegroup--motion');
  const group = page.getByTestId('horizontal');
  // The tab stop is left on Board, which then goes.
  await group.getByRole('button', { name: 'Board' }).focus();
  await page.getByRole('button', { name: 'Toggle board' }).click();
  // Gone from the page, not only from what a screen reader is told.
  await expect(group.locator('button')).toHaveCount(2);
  await page.getByRole('button', { name: 'Rename list' }).focus();
  await pressTab(page);
  await expect(group.locator('button:focus')).toHaveCount(1);
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('the pressed one and focus stand out', async ({ page }) => {
    await openStory(page, 'forms-togglegroup--playground', { forcedColors: true });
    const list = page.getByRole('button', { name: 'List' });
    const board = page.getByRole('button', { name: 'Board' });
    const fill = (locator: typeof list) =>
      locator.evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(await fill(board)).not.toBe(await fill(list));
    await expect(page.getByRole('group')).toHaveCSS('outline-style', 'solid');
    await tabTo(page, list);
    await expectFocusVisible(list);
    await page.keyboard.press('ArrowRight');
    await expectFocusVisible(board);
  });
});

for (const [name, settings] of [
  ['reflow', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);

    test('groups fit without scrolling sideways', async ({ page }) => {
      for (const dir of ['ltr', 'rtl'] as const) {
        await openStory(page, 'forms-togglegroup--long-content', { dir });
        await expectNoHorizontalScroll(page);
        await expectTargetSize(page.getByRole('button'));
      }
    });
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('presses by tap', async ({ page }) => {
    await openStory(page, 'forms-togglegroup--playground');
    const list = page.getByRole('button', { name: 'List' });
    await list.tap();
    await expect(list).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Board' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });
});

test('has no accessibility violations', async ({ page }) => {
  await checkStoriesA11y(page, 'Forms/ToggleGroup');
});
