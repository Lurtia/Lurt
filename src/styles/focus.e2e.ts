// The shared focus outline of forced colours (base.css), on the controls that
// rely on it. Components that draw their own test it themselves.
import type { Locator, Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusVisible,
  openStory,
  settle,
  tabTo,
  test,
} from '../test/browser';

const outline = (element: Locator) =>
  element.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      line: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineOffset}`,
      color: style.outlineColor,
    };
  });

/** The focused element has the wide outline, in a colour it does not rest in. */
async function expectOutlinedFocus(element: Locator, line = 'solid 4px 0px') {
  const page = element.page();
  await settle(page);
  await expectFocusVisible(element);
  // Its own blur and focus restart the colour's transition.
  await settle(page);
  await expect.poll(async () => (await outline(element)).line).toBe(line);
  const focused = await outline(element);
  await element.blur();
  await settle(page);
  const resting = await outline(element);
  expect(resting.line).not.toBe(focused.line);
  expect(resting.color, 'the highlight colour, not only a wider line').not.toBe(focused.color);
  await element.focus();
}

const tabbed: [name: string, story: string, target: (page: Page) => Locator][] = [
  ['accordion', 'data-accordion--playground', (page) => page.locator('h3 button').first()],
  ['radio', 'forms-radiogroup--playground', (page) => page.getByRole('radio', { checked: true })],
  ['switch', 'forms-switch--playground', (page) => page.getByRole('switch')],
  ['page', 'navigation-pagination--playground', (page) => page.locator('[aria-current=page]')],
  [
    'bottom navigation',
    'navigation-bottomnavigation--playground',
    (page) => page.locator('nav [aria-current=page]'),
  ],
  [
    'sidebar item',
    'navigation-sidebar--playground',
    (page) => page.locator('[aria-current=page]'),
  ],
  [
    'docked drawer item',
    'overlays-docked-drawer--playground',
    (page) => page.locator('li button').first(),
  ],
  ['breadcrumb', 'navigation-breadcrumbs--playground', (page) => page.getByRole('link').first()],
];

test.describe('keyboard focus in forced colours', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');
  test.use(emulate.forcedColors);

  for (const [name, story, target] of tabbed) {
    test(name, async ({ page }) => {
      await openStory(page, story, { forcedColors: true });
      const element = target(page);
      await tabTo(page, element);
      await expectOutlinedFocus(element);
    });
  }

  // The border of the field marks focus; a ring inside would cross it.
  test('leaves a text field to its border', async ({ page }) => {
    await openStory(page, 'forms-textarea--playground', { forcedColors: true });
    const textarea = page.getByRole('textbox');
    await tabTo(page, textarea);
    // A textarea draws its border with an outline, which grows on focus.
    await expect.poll(async () => (await outline(textarea)).line).toBe('solid 2px -2px');
  });
});
