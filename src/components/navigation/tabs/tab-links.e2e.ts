// TabLinks in real browsers. Not covered here, and why:
// - forms, swipe, Escape and focus trapping: it has no value and opens no layer.
import type { Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectFocusVisible,
  expectNoAxeViolations,
  expectSmooth,
  openStory,
  recordMotion,
  settle,
  tabTo,
  test,
} from '../../../test/browser';

const open = (page: Page, story = 'playground', options?: Parameters<typeof openStory>[2]) =>
  openStory(page, `navigation-tablinks--${story}`, options);
const root = (page: Page) => page.locator('#storybook-root');
const link = (page: Page, name: string) => root(page).getByRole('link', { name, exact: true });
const indicator = '#storybook-root [data-indicator]';

/** The indicator spans the link, give or take a fraction of a pixel. */
async function expectUnder(page: Page, name: string) {
  await settle(page);
  const [drawn, target] = await Promise.all([
    page.locator(indicator).boundingBox(),
    link(page, name).boundingBox(),
  ]);
  expect(Math.abs(drawn!.x - target!.x)).toBeLessThan(1);
  expect(Math.abs(drawn!.width - target!.width)).toBeLessThan(1);
}

for (const theme of ['light', 'dark'] as const) {
  for (const story of ['playground', 'pill']) {
    test(`${story} has no accessibility violations, ${theme}`, async ({ page }) => {
      await open(page, story, { theme });
      await expectNoAxeViolations(page);
    });
  }
}

for (const dir of ['ltr', 'rtl'] as const) {
  test(`the indicator is under the open link, ${dir}`, async ({ page }) => {
    await open(page, 'playground', { dir });
    await expectUnder(page, 'Overview');
    await link(page, 'Deployments').click();
    await expectUnder(page, 'Deployments');
  });
}

test('the indicator slides', async ({ page }) => {
  await open(page, 'pill');
  await settle(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: { indicator },
      action: () => link(page, 'Settings').click(),
    }),
  );
});

test('every link is a Tab stop and Enter follows it', async ({ page }) => {
  await open(page);
  await tabTo(page, link(page, 'Issues'));
  await expectFocusVisible(link(page, 'Issues'));
  await page.keyboard.press('Enter');
  await expect(link(page, 'Issues')).toHaveAttribute('aria-current', 'page');
});

test('an added link folds open and shut', async ({ page }) => {
  await open(page, 'changes');
  await settle(page);
  const billing = '#storybook-root a[href="#billing"]';
  const toggle = root(page).getByRole('button', { name: 'Toggle billing' });
  await expectSmooth(
    await recordMotion(page, { targets: { billing }, action: () => toggle.click() }),
  );
  await expectSmooth(
    await recordMotion(page, {
      targets: { billing },
      action: async () => {
        await toggle.click();
        await page.locator(billing).waitFor({ state: 'detached' });
      },
    }),
    // It is taken out once it is shut.
    { ignore: ['abrupt-exit'] },
  );
});

test('the open link is still the open one when it comes back before it has gone', async ({ page }) => {
  await open(page, 'changes');
  const toggle = root(page).getByRole('button', { name: 'Toggle billing' });
  await toggle.click();
  await link(page, 'Billing').click();
  await settle(page);
  await toggle.evaluate(async (button: HTMLElement) => {
    button.click();
    await new Promise((resolve) => setTimeout(resolve, 60));
    button.click();
  });
  await settle(page);
  await expect(link(page, 'Billing')).toHaveAttribute('aria-current', 'page');
  await expectUnder(page, 'Billing');
});

test('a narrow list scrolls to the open link', async ({ page }) => {
  await open(page, 'narrow');
  await settle(page);
  await expect(link(page, 'Billing')).toBeInViewport({ ratio: 1 });
  await expectUnder(page, 'Billing');
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('nothing slides', async ({ page }) => {
    await open(page, 'pill');
    await settle(page);
    await expectSmooth(
      await recordMotion(page, {
        targets: { indicator },
        action: () => link(page, 'Settings').click(),
      }),
      { reducedMotion: true },
    );
  });
});
