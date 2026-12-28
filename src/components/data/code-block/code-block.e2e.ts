import {
  emulate,
  expect,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  expectTargetSize,
  openStory,
  recordMotion,
  systemColor,
  tabTo,
  test,
} from '../../../test/browser';

const tabbed = 'data-codeblock--tabbed';
const block = '[data-testid=block] [data-code-block]';
const targets = { block, below: '[data-testid=below]' };
const pill = '[data-copied]';

test('the card eases to the height of the next tab', async ({ page }) => {
  await openStory(page, tabbed);
  const open = async (name: string) => {
    const recording = await recordMotion(page, {
      targets,
      action: () => page.getByRole('tab', { name, exact: true }).click(),
    });
    await expectSmooth(recording, { properties: ['y', 'height'] });
  };
  await open('Config');
  await open('npm');
});

test('the word "Copied" comes and goes', async ({ page }) => {
  await openStory(page, tabbed);
  const copy = page.getByRole('button', { name: 'Copy code' });
  const record = (action: () => Promise<unknown>) =>
    recordMotion(page, { targets: { pill }, slowDown: 1, action });
  const enter = await record(() => copy.click());
  await expectSmooth(enter, { properties: ['y', 'opacity'] });
  const exit = await record(() => page.locator(pill).waitFor({ state: 'detached' }));
  await expectSmooth(exit, { properties: ['y', 'opacity'] });
  await expect(page.getByRole('status')).toBeEmpty();
});

test('the tabs and the button work with the keyboard', async ({ page }) => {
  await openStory(page, tabbed);
  const first = page.getByRole('tab', { name: 'pnpm' });
  await tabTo(page, first);
  await expectFocusVisible(first);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'npm', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  const copy = page.getByRole('button', { name: 'Copy code' });
  await tabTo(page, copy);
  await expectFocusVisible(copy);
  await expectTargetSize(page.locator('[data-code-block] button'));
});

test('a long line can be scrolled with the keyboard, and stays in the card', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize(emulate.reflow.viewport);
  await openStory(page, 'data-codeblock--long-lines');
  await expectNoHorizontalScroll(page);
  const code = page.getByRole('group', { name: 'Code' });
  await tabTo(page, code);
  await expectFocusVisible(code);
  // WebKit without a window does not scroll a box by the arrows, not even a bare one.
  if (browserName !== 'webkit') {
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => code.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  }
  await expectNoAxeViolations(page);
});

test('code reads from the left in a page that reads from the right', async ({ page }) => {
  await openStory(page, 'data-codeblock--playground', { dir: 'rtl' });
  await expect(page.locator('[data-code-scroll]')).toHaveCSS('direction', 'ltr');
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('the card does not ease, and the word only fades', async ({ page }) => {
    await openStory(page, tabbed);
    const recording = await recordMotion(page, {
      targets: { ...targets, pill },
      action: async () => {
        await page.getByRole('tab', { name: 'Config' }).click();
        await page.getByRole('button', { name: 'Copy code' }).click();
        await page.locator(pill).waitFor();
      },
    });
    // The word fades in, and may fade out again before the recording ends.
    await expectSmooth(recording, { reducedMotion: true, ignore: ['jitter'] });
  });
});

test('the card and the focused code have edges in forced colours', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', 'WebKit has no forced colours');
  await openStory(page, tabbed, { forcedColors: true });
  await expect(page.locator(block)).toHaveCSS('outline-style', 'solid');
  const code = page.getByRole('group', { name: 'Code' });
  await tabTo(page, page.getByRole('button', { name: 'Copy code' }));
  await expect(page.getByRole('button', { name: 'Copy code' })).toHaveCSS(
    'outline-color',
    await systemColor(page, 'Highlight'),
  );
  await expect(code).toBeVisible();
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap picks a tab and copies', async ({ page }) => {
    await openStory(page, tabbed);
    await page.getByRole('tab', { name: 'yarn' }).tap();
    await page.getByRole('button', { name: 'Copy code' }).tap();
    await expect(page.locator(pill)).toBeVisible();
  });
});
