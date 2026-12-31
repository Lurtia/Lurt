// Alert in real browsers. Not covered here: what a screen reader says when an
// alert appears, which needs a person with NVDA and VoiceOver. It does not loop,
// swipe or take arrow keys, and it has no disabled or loading state.
import type { Page } from '@playwright/test';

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

// The outer box takes the space in the page; what follows it shows whether that
// space eases.
const targets = {
  space: '#storybook-root .motion-reflow',
  after: '#storybook-root p.text-body-md',
};

const toggle = (page: Page) => page.getByRole('button', { name: /(Hide|Show) alert/ });
const next = (page: Page) => page.getByRole('button', { name: 'Next step' });
const x = (page: Page) => page.getByRole('button', { name: 'Dismiss' });
const alertIn = (page: Page) => page.locator('#storybook-root [data-variant]');

for (const slowDown of [1, 4]) {
  test(`leaves and comes back smoothly, slowed ${slowDown} times`, async ({ page }) => {
    await openStory(page, 'feedback-alert--dismissible');
    for (const action of [
      () => x(page).click(),
      () => toggle(page).click(),
      () => toggle(page).click(),
    ]) {
      await expectSmooth(await recordMotion(page, { targets, action, slowDown }));
    }
  });
}

test('closes the gap of its column with it, where nothing says what it is', async ({ page }) => {
  await openStory(page, 'feedback-alert--title-only');
  await settle(page);
  // The second of three, counted from the end: the first one goes.
  const follower = '#storybook-root .motion-reflow:nth-last-child(2)';
  const column = page.locator(follower).locator('..');
  const top = async () => (await page.locator(follower).boundingBox())!.y;
  const first = (await column.boundingBox())!.y;
  await expectSmooth(
    await recordMotion(page, {
      targets: { follower },
      action: () => x(page).first().click(),
    }),
  );
  await expect(alertIn(page)).toHaveCount(2);
  expect(await top()).toBeCloseTo(first, 0);
});

test('turns around halfway without a jump', async ({ page }) => {
  await openStory(page, 'feedback-alert--dismissible');
  // Turning back is meant to move against the first direction.
  const options = { ignore: ['jitter', 'backward'] as const };
  const twice = async () => {
    await toggle(page).click();
    await page.waitForTimeout(350);
    await toggle(page).click();
  };

  // Closing, then opening again.
  await expectSmooth(await recordMotion(page, { targets, action: twice }), {
    ignore: [...options.ignore],
  });
  await toggle(page).click();
  await expect(alertIn(page)).toHaveCount(0);
  // Opening, then closing again.
  await expectSmooth(await recordMotion(page, { targets, action: twice }), {
    ignore: [...options.ignore],
  });
  await expect(alertIn(page)).toHaveCount(0);
});

test('survives being toggled over and over', async ({ page }) => {
  await openStory(page, 'feedback-alert--dismissible');
  const often = async (pause: number) => {
    for (let index = 0; index < 7; index++) {
      await toggle(page).click();
      await page.waitForTimeout(pause);
    }
  };

  // Slowed, so that every click lands in the middle of a transition.
  await expectSmooth(await recordMotion(page, { targets, action: () => often(250) }), {
    ignore: ['jitter', 'backward'],
  });
  await expect(alertIn(page)).toHaveCount(0);

  // At full speed, faster than it can open. The curve starts fast, so a step
  // cut short by the next click reads as a jump; only the outcome is checked.
  await often(40);
  await settle(page);
  await expect(alertIn(page)).toHaveCount(1);
  expect((await alertIn(page).boundingBox())!.height).toBeCloseTo(71, 0);
});

for (const slowDown of [1, 4]) {
  test(`eases to new content, slowed ${slowDown} times`, async ({ page }) => {
    await openStory(page, 'feedback-alert--content-changes');
    // Longer with a button and the X, shorter without, and back again.
    for (let step = 0; step < 3; step++) {
      await expectSmooth(
        await recordMotion(page, { targets, action: () => next(page).click(), slowDown }),
      );
    }
    await settle(page);
    await expect(alertIn(page)).toHaveText('UploadingThree files left.');
  });
}

test('keeps one copy of the content when it changes faster than it fades', async ({ page }) => {
  await openStory(page, 'feedback-alert--content-changes');
  for (let index = 0; index < 4; index++) {
    await next(page).click();
    await page.waitForTimeout(60);
  }
  await settle(page);
  await expect(alertIn(page)).toContainText('Upload complete');
  await expect(alertIn(page).getByRole('button', { name: 'Learn more' })).toHaveCount(1);
  await expect(alertIn(page).getByRole('button', { name: 'Dismiss' })).toHaveCount(1);
  await expect(alertIn(page).getByText('Upload failed')).toHaveCount(0);
});

const height = async (page: Page) => (await alertIn(page).boundingBox())!.height;

for (const slowDown of [1, 4]) {
  test(`eases what replaced content and the X do to its height, slowed ${slowDown}`, async ({
    page,
  }) => {
    await openStory(page, 'feedback-alert--replaced-content');
    const heights: number[] = [];
    // Once round: each step changes the height, the last two only by the X.
    for (let step = 0; step < 5; step++) {
      await settle(page);
      heights.push(await height(page));
      await expectSmooth(
        await recordMotion(page, { targets, action: () => next(page).click(), slowDown }),
      );
    }
    for (let step = 1; step < 5; step++) expect(heights[step]).not.toBe(heights[step - 1]);
  });
}

test('lands on the last content when it is replaced faster than it eases', async ({ page }) => {
  await openStory(page, 'feedback-alert--replaced-content');
  for (let index = 0; index < 10; index++) {
    await next(page).click();
    await page.waitForTimeout(60);
  }
  await settle(page);
  expect(await height(page)).toBeCloseTo(115, 0);
  await expect(alertIn(page).getByRole('button', { name: 'Retry' })).toHaveCount(1);
  await expect(alertIn(page).getByRole('link')).toHaveCount(0);
});

test('fades a replaced icon and action', async ({ page }) => {
  await openStory(page, 'feedback-alert--replaced-content');
  await settle(page);
  // Events, not getAnimations(): a fade can be over before it is asked for.
  await alertIn(page).evaluate((element) => {
    element.addEventListener('transitionrun', (event) => {
      if ((event as TransitionEvent).propertyName === 'opacity') element.dataset.fades += '|';
    });
  });
  const faded = () => alertIn(page).evaluate((element) => (element.dataset.fades ?? '').length);
  await next(page).click();
  // The icon, the title, the message and the action, out and in.
  await expect.poll(faded).toBeGreaterThanOrEqual(8);
});

for (const theme of ['light', 'dark'] as const) {
  test(`holds focus when the focused action or link is replaced, ${theme}`, async ({ page }) => {
    await openStory(page, 'feedback-alert--replaced-content', { theme });
    const retry = page.getByRole('button', { name: 'Retry' });
    await tabTo(page, retry);
    await page.keyboard.press('Enter');
    await expect(alertIn(page)).toBeFocused();
    // Not expectFocusVisible: the alert cannot be focused again once blurred.
    expect(
      await alertIn(page).evaluate((element) => [
        element.matches(':focus-visible'),
        getComputedStyle(element).boxShadow !== 'none',
      ]),
    ).toEqual([true, true]);

    // The next Tab reaches what is there now, and the alert leaves the Tab order.
    const background = page.getByRole('link', { name: 'carry on in the background' });
    await pressTab(page);
    await expect(background).toBeFocused();
    await expect(alertIn(page)).not.toHaveAttribute('tabindex');

    // A link inside the message, replaced with the message.
    await page.keyboard.press('Enter');
    await expect(alertIn(page)).toBeFocused();
    await expect(alertIn(page)).toContainText('Almost there.');
  });
}

test('only fades under reduced motion', async ({ page }) => {
  await openStory(page, 'feedback-alert--dismissible', { reducedMotion: true });
  for (const action of [() => toggle(page).click(), () => toggle(page).click()]) {
    await expectSmooth(await recordMotion(page, { targets, action }), { reducedMotion: true });
  }
  await openStory(page, 'feedback-alert--content-changes', { reducedMotion: true });
  for (let step = 0; step < 3; step++) {
    await expectSmooth(await recordMotion(page, { targets, action: () => next(page).click() }), {
      reducedMotion: true,
    });
  }
  await openStory(page, 'feedback-alert--replaced-content', { reducedMotion: true });
  for (let step = 0; step < 5; step++) {
    await expectSmooth(await recordMotion(page, { targets, action: () => next(page).click() }), {
      reducedMotion: true,
    });
  }
});

for (const theme of ['light', 'dark'] as const) {
  test(`shows keyboard focus on the X and hands it back, ${theme}`, async ({ page }) => {
    await openStory(page, 'feedback-alert--dismissible', { theme });
    await tabTo(page, toggle(page));
    await tabTo(page, x(page));
    await expectFocusVisible(x(page));
    await page.keyboard.press('Enter');
    await expect(toggle(page)).toBeFocused();
    expect(await toggle(page).evaluate((element) => element.matches(':focus-visible'))).toBe(true);
    await expect(alertIn(page)).toHaveCount(0);
  });
}

test('never drops focus on <body>', async ({ page }) => {
  await openStory(page, 'feedback-alert--variants');
  const buttons = page.getByRole('button', { name: 'Dismiss' });
  await buttons.first().focus();
  await page.keyboard.press('Enter');
  // The next Tab stop: the action of the alert beside it.
  await expect(page.getByRole('button', { name: 'Learn more' }).nth(1)).toBeFocused();

  // Nothing else on the page: the container takes it.
  await openStory(page, 'feedback-alert--playground');
  await x(page).focus();
  await page.keyboard.press('Enter');
  await expect(alertIn(page)).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
});

test('mirrors in right-to-left', async ({ page }) => {
  await openStory(page, 'feedback-alert--playground', { dir: 'rtl' });
  const card = (await alertIn(page).boundingBox())!;
  const close = (await x(page).boundingBox())!;
  const action = (await page.getByRole('button', { name: 'Learn more' }).boundingBox())!;
  expect(close.x - card.x).toBeCloseTo(12, 0);
  expect(action.x + action.width).toBeCloseTo(card.x + card.width - 56, 0);
  await expectNoAxeViolations(page);
});

for (const [name, settings] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`wraps long content, ${dir}`, async ({ page }) => {
        await openStory(page, 'feedback-alert--long-content', { dir });
        await settle(page);
        await expectNoHorizontalScroll(page);
        await expectTargetSize(page.getByRole('button'));
        const card = alertIn(page);
        expect(
          await card.evaluate((element) =>
            [...element.querySelectorAll('*')].every((child) => {
              const outer = element.getBoundingClientRect();
              const inner = child.getBoundingClientRect();
              return inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5;
            }),
          ),
        ).toBe(true);
      });
    }
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);
  test('is dismissed with a tap', async ({ page }) => {
    await openStory(page, 'feedback-alert--dismissible');
    await expectTargetSize(x(page));
    await x(page).tap();
    await expect(alertIn(page)).toHaveCount(0);
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  const outline = (element: Element) => {
    const style = getComputedStyle(element);
    return [style.outlineStyle, style.outlineWidth, style.outlineColor].join(' ');
  };

  test('keeps the edge of the alert and a focus ring of its own', async ({ page }) => {
    await openStory(page, 'feedback-alert--playground');
    expect(await alertIn(page).evaluate(outline)).toMatch(/^solid 1px/);
    const resting = await x(page).evaluate(outline);
    await tabTo(page, x(page));
    await expectFocusVisible(x(page));
    await settle(page);
    expect(await x(page).evaluate(outline)).not.toBe(resting);
  });

  test('shows the focus the alert holds', async ({ page }) => {
    await openStory(page, 'feedback-alert--replaced-content');
    const resting = await alertIn(page).evaluate(outline);
    await tabTo(page, page.getByRole('button', { name: 'Retry' }));
    await page.keyboard.press('Enter');
    await expect(alertIn(page)).toBeFocused();
    await settle(page);
    expect(await alertIn(page).evaluate(outline)).not.toBe(resting);
  });
});
