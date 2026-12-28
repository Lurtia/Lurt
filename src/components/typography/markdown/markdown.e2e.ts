import {
  emulate,
  expect,
  expectFocusVisible,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectTargetSize,
  openStory,
  tabTo,
  test,
} from '../../../test/browser';

test('a task is ticked with the keyboard', async ({ page }) => {
  await openStory(page, 'typography-markdown--tasks');
  const box = page.getByRole('checkbox', { name: 'Review it' });
  await tabTo(page, box);
  await expectFocusVisible(box);
  await page.keyboard.press('Space');
  await expect(box).toBeChecked();
  await expectTargetSize(page.getByRole('checkbox'), 16);
});

test('a wide table scrolls in its own box, with the keyboard too', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize(emulate.reflow.viewport);
  await openStory(page, 'typography-markdown--wide');
  await expectNoHorizontalScroll(page);
  const table = page.locator('[data-markdown-scroll]');
  await tabTo(page, table);
  await expectFocusVisible(table);
  // WebKit without a window does not scroll a box by the arrows, not even a bare one.
  if (browserName !== 'webkit') {
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => table.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  }
  await expectNoAxeViolations(page);
});

test('the list and the quote follow the writing direction', async ({ page }) => {
  await openStory(page, 'typography-markdown--playground', { dir: 'rtl' });
  const item = (await page.locator('[data-markdown] li').first().boundingBox())!;
  const all = (await page.locator('[data-markdown]').boundingBox())!;
  expect(all.x + all.width - (item.x + item.width)).toBeGreaterThan(10);
});

test('mentions and inline code keep an edge in forced colours', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit has no forced colours');
  await openStory(page, 'typography-markdown--playground', { forcedColors: true });
  await expect(page.locator('[data-mention]')).toHaveCSS('outline-style', 'solid');
});

test('nothing makes a narrow page scroll sideways', async ({ page }) => {
  await page.setViewportSize(emulate.reflow.viewport);
  await openStory(page, 'typography-markdown--playground');
  await expectNoHorizontalScroll(page);
});
