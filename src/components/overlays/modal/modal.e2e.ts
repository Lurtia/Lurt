// Modal in real browsers. It has no hover-only content, swipe, arrow keys,
// disabled or loading state. Not covered here: what a screen reader says, and
// the keyboard of a phone over a form, which need a person with a device.
import type { Page } from '@playwright/test';

import {
  emulate,
  expect,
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
} from '../../../test/browser';

const dialog = (page: Page) => page.locator('[role$="dialog"]');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const targets = { popup: '[role$="dialog"]', backdrop: '.motion-backdrop' };

/** Open for good: `settle` alone can run before the transition has started. */
async function opened(page: Page) {
  await expect(dialog(page).last()).toHaveCSS('opacity', '1');
  await settle(page);
}

/** `value` of the dialog is inside the window, not cut off. */
const inView = (element: Element) => {
  const box = element.getBoundingClientRect();
  return box.top >= 0 && box.bottom <= window.innerHeight;
};

for (const type of ['info', 'confirm', 'danger', 'form']) {
  for (const slowDown of [1, 4]) {
    test(`${type} opens and closes smoothly, slowed ${slowDown} times`, async ({ page }) => {
      await openStory(page, 'overlays-modal--types');
      for (const action of [
        () => button(page, type).click(),
        () => page.keyboard.press('Escape'),
        () => button(page, type).click(),
        () => button(page, 'Close').click(),
      ]) {
        await expectSmooth(await recordMotion(page, { targets, action, slowDown }));
      }
      await expect(dialog(page)).toHaveCount(0);
    });
  }
}

test('fades in when it is mounted already open', async ({ page }) => {
  await openStory(page, 'overlays-modal--mounted-open');
  const recording = await recordMotion(page, {
    targets,
    action: () => button(page, 'Show').click(),
  });
  await expectSmooth(recording);
  await expectSmooth(
    await recordMotion(page, { targets, action: () => page.keyboard.press('Escape') }),
  );
});

// The trigger is under the backdrop while the dialog leaves, so it is clicked
// from the script, as a controlled modal reopened by its parent would be.
const press = (page: Page, name: string) =>
  page
    .locator('#storybook-root button', { hasText: name })
    .evaluate((element: HTMLElement) => element.click());

test('turns around halfway without a jump', async ({ page }) => {
  await openStory(page, 'overlays-modal--types');
  // Turning back is meant to move against the first direction.
  const options = { ignore: ['jitter', 'backward'] as ('jitter' | 'backward')[] };

  // Opening, then closing again.
  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: async () => {
        await press(page, 'info');
        await page.waitForTimeout(250);
        await page.keyboard.press('Escape');
      },
    }),
    options,
  );
  await expect(dialog(page)).toHaveCount(0);

  // Closing, then opening again.
  await press(page, 'info');
  await opened(page);
  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: async () => {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
        await press(page, 'info');
      },
    }),
    options,
  );
  await expect(dialog(page)).toHaveCount(1);
  await opened(page);
});

test('survives being toggled over and over', async ({ page }) => {
  await openStory(page, 'overlays-modal--types');
  for (const pause of [20, 60, 150]) {
    for (let index = 0; index < 4; index++) {
      await press(page, 'info');
      await page.waitForTimeout(pause);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(pause);
    }
  }
  await expect(dialog(page)).toHaveCount(0);
  await press(page, 'info');
  await opened(page);
  await expect(dialog(page)).toHaveCount(1);
});

// What a change of content moves.
const inside = {
  popup: '[role="dialog"]',
  // Not `:last-child`: a field announcing its error adds a region after it.
  actions: '[role="dialog"] .justify-end',
};

async function openSteps(page: Page, reducedMotion = false) {
  await openStory(page, 'overlays-modal--content-changes', { reducedMotion });
  await button(page, 'Invite').click();
  await opened(page);
}

// Note in and out; error in and out; a new title and text; no text at all; back.
const changes = [
  'Toggle note',
  'Toggle note',
  'Toggle error',
  'Toggle error',
  'Next step',
  'Next step',
  'Next step',
];

for (const slowDown of [1, 4]) {
  test(`eases to new content, slowed ${slowDown} times`, async ({ page }) => {
    await openSteps(page);
    for (const change of changes) {
      await expectSmooth(
        await recordMotion(page, {
          targets: inside,
          action: () => button(page, change).click(),
          slowDown,
        }),
      );
    }
    await expect(dialog(page)).toHaveAccessibleName('Invite people');
  });
}

// What joins or leaves between other things, and what has to make room for it.
const around = {
  popup: '[role="dialog"]',
  save: '[role="dialog"] .justify-end button:not([data-row])',
};
const rows: Record<string, Record<string, string>> = {
  'Work account': {
    ...around,
    company: '[data-row="company"]',
    below: '[role="dialog"] [role="checkbox"]',
  },
  'Came from the list': { ...around, back: '[data-row="back"]' },
};

async function openProfile(page: Page, reducedMotion = false) {
  await openStory(page, 'overlays-modal--rows-come-and-go', { reducedMotion });
  await button(page, 'Profile').click();
  await opened(page);
}

const box = (page: Page, name: string) => page.getByRole('checkbox', { name });

// In and out again.
const toggles = ['Work account', 'Work account', 'Came from the list', 'Came from the list'] as const;

for (const slowDown of [1, 4]) {
  test(`rows join and leave smoothly, slowed ${slowDown} times`, async ({ page }) => {
    await openProfile(page);
    for (const name of toggles) {
      await expectSmooth(
        await recordMotion(page, {
          targets: rows[name]!,
          action: () => box(page, name).click(),
          slowDown,
        }),
      );
      await expect(page.locator('[data-leaving]')).toHaveCount(0);
    }
  });
}

test('a row turned back halfway leaves from where it was', async ({ page }) => {
  await openProfile(page);
  const recording = await recordMotion(page, {
    targets: rows['Work account']!,
    action: async () => {
      await box(page, 'Work account').click();
      await page.waitForTimeout(300);
      await box(page, 'Work account').click();
    },
  });
  // Turning back is meant to move against the first direction.
  await expectSmooth(recording, { ignore: ['jitter', 'backward'] });
  await expect(page.locator('[data-leaving]')).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Company' })).toHaveCount(0);
});

test('rows only fade under reduced motion', async ({ page }) => {
  await openProfile(page, true);
  for (const name of toggles) {
    const targets: Record<string, string> =
      name === 'Work account' ? { company: '[data-row="company"]' } : { back: '[data-row="back"]' };
    await expectSmooth(
      await recordMotion(page, { targets, action: () => box(page, name).click() }),
      { reducedMotion: true },
    );
    await expect(page.locator('[data-leaving]')).toHaveCount(0);
  }
});

test('leaves a picture of a removed row that cannot be used', async ({ page }) => {
  await openProfile(page);
  await page.addStyleTag({ content: ':root { --lurt-duration-base: 2s }' });
  await box(page, 'Work account').click();
  await page.getByRole('textbox', { name: 'Company' }).fill('Lurtia');
  await box(page, 'Work account').click();
  const ghost = page.locator('[data-leaving]');
  await expect(ghost).toHaveCount(1);
  expect(
    await ghost.evaluate((element) => ({
      inert: (element as HTMLElement).inert,
      hidden: element.getAttribute('aria-hidden'),
      ids: element.querySelectorAll('[id], [name]').length,
      inForm: element.querySelector('input')!.form !== null,
      value: element.querySelector('input')!.value,
    })),
  ).toEqual({ inert: true, hidden: 'true', ids: 0, inForm: false, value: 'Lurtia' });
  await expect(page.getByRole('textbox', { name: 'Company' })).toHaveCount(0);
  await expect(ghost).toHaveCount(0);
});

for (const reducedMotion of [false, true]) {
  test(`follows content shown in place and a picture, reduced motion ${reducedMotion}`, async ({
    page,
  }) => {
    await openStory(page, 'overlays-modal--shown-in-place', { reducedMotion });
    await button(page, 'Details').click();
    await opened(page);
    // Each in, then each out again.
    for (const name of ['hidden', 'class', 'style', 'inside']) {
      for (let pass = 0; pass < 2; pass++) {
        const own = name === 'inside' ? undefined : `[data-row="${name}"]`;
        await expectSmooth(
          await recordMotion(page, {
            // Under reduced motion the rest moves at once, and that is meant.
            targets: reducedMotion
              ? own
                ? { note: own }
                : { popup: '[role="dialog"]' }
              : { popup: '[role="dialog"]', ...(own && { note: own }) },
            action: () => button(page, `Toggle ${name}`).click(),
          }),
          { reducedMotion },
        );
        await expect(page.locator('[data-leaving]')).toHaveCount(0);
      }
    }
  });
}

test('eases to a picture that arrives and one that goes', async ({ page }) => {
  await openStory(page, 'overlays-modal--shown-in-place');
  await button(page, 'Details').click();
  await opened(page);
  for (const grows of [true, false]) {
    // What each frame is about to draw, after the ResizeObservers have had their
    // say: a picture may only be measured there, where recordMotion does not look,
    // and a timer between frames would measure what was never drawn.
    await dialog(page).evaluate((element) => {
      const marker = document.body.appendChild(document.createElement('div'));
      const heights = [(element as HTMLElement).offsetHeight];
      const sample = () =>
        requestAnimationFrame(() => {
          // A new observer reports in this frame, after the dialog's own.
          const observer = new ResizeObserver(() => {
            observer.disconnect();
            heights.push((element as HTMLElement).offsetHeight);
            if (heights.length < 40) return sample();
            marker.remove();
            element.setAttribute('data-heights', heights.join());
          });
          observer.observe(marker);
        });
      sample();
    });
    await button(page, 'Toggle picture').click();
    await expect(dialog(page)).toHaveAttribute('data-heights', /,/);
    const heights = (await dialog(page).getAttribute('data-heights'))!.split(',').map(Number);
    await dialog(page).evaluate((element) => element.removeAttribute('data-heights'));
    const [from, to] = [heights[0]!, heights.at(-1)!];
    expect(Math.abs(to - from)).toBeGreaterThan(80);
    expect(Math.sign(to - from)).toBe(grows ? 1 : -1);
    // One way only, and by way of heights in between.
    expect(heights).toEqual([...heights].sort((a, b) => (grows ? a - b : b - a)));
    expect(new Set(heights).size).toBeGreaterThan(3);
  }
});

test('keeps focus in the dialog when a button removes itself', async ({ page }) => {
  await openProfile(page);
  await box(page, 'Came from the list').click();
  await button(page, 'Back').focus();
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeFocused();
  await expect(button(page, 'Back')).toHaveCount(0);
  await pressTab(page);
  await expect(button(page, 'Close')).toBeFocused();
});

test('does not jump when a dialog scrolled to its end loses a row', async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 320 });
  await openProfile(page);
  await box(page, 'Work account').click();
  await expect(page.locator('[data-row="company"]')).toHaveCSS('opacity', '1');
  await settle(page);
  await dialog(page).evaluate((element) => {
    element.parentElement!.scrollTop = element.parentElement!.scrollHeight;
  });
  await expectSmooth(
    await recordMotion(page, {
      targets: { popup: '[role="dialog"]', save: around.save },
      action: () => box(page, 'Work account').click(),
    }),
  );
});

test('keeps room for a scrollbar, so that it cannot push the dialog aside', async ({
  page,
  browserName,
}) => {
  // Windows draws scrollbars that take room. Playwright hides them, but Chromium
  // still reserves the gutter of a styled one.
  test.skip(browserName !== 'chromium', 'no scrollbar with a width to be had');
  await page.setViewportSize({ width: 500, height: 320 });
  await openStory(page, 'overlays-modal--rows-come-and-go');
  await page.addStyleTag({ content: '::-webkit-scrollbar { width: 16px }' });
  await button(page, 'Profile').click();
  await opened(page);
  const place = () =>
    dialog(page).evaluate((element) => {
      const view = element.parentElement!;
      return [element.getBoundingClientRect().x, view.offsetWidth - view.clientWidth];
    });
  const before = await place();
  expect(before[1]).toBe(32);
  // Taller than the screen now.
  await box(page, 'Work account').click();
  await expect(page.locator('[data-row="company"]')).toHaveCSS('opacity', '1');
  expect(await place()).toEqual(before);
});

test('keeps one copy of the content when it changes faster than it fades', async ({ page }) => {
  await openSteps(page);
  for (let index = 0; index < 4; index++) {
    await button(page, 'Next step').click();
    await page.waitForTimeout(60);
  }
  await settle(page);
  await expect(dialog(page).getByRole('heading')).toHaveText('Check who you invite');
  await button(page, 'Toggle note').click();
  await page.waitForTimeout(60);
  await button(page, 'Toggle note').click();
  await expect(dialog(page).getByText('Guests cannot see')).toHaveCount(0);
});

test('keeps focus in the dialog when the focused content leaves', async ({ page }) => {
  await openSteps(page);
  await button(page, 'Toggle note').focus();
  // Clicked from the script, so the focus stays on what is about to go.
  const next = () =>
    button(page, 'Next step').evaluate((element: HTMLElement) => element.click());
  await next();
  await next();
  await expect(button(page, 'Toggle note')).toHaveCount(0);
  await expect(button(page, 'Close')).toBeFocused();
});

test('eases the danger mark in and out when the type changes', async ({ page }) => {
  await openStory(page, 'overlays-modal--playground');
  await button(page, 'info').click();
  await opened(page);
  const heading = { title: '[role$="dialog"] h2' };
  const change = (type: string) =>
    page.evaluate((next) => {
      (
        window as unknown as {
          __STORYBOOK_ADDONS_CHANNEL__: { emit(event: string, data: object): void };
        }
      ).__STORYBOOK_ADDONS_CHANNEL__.emit('updateStoryArgs', {
        storyId: 'overlays-modal--playground',
        updatedArgs: { variant: next },
      });
    }, type);
  for (const type of ['danger', 'info']) {
    await expectSmooth(
      await recordMotion(page, {
        targets: heading,
        action: async () => {
          await change(type);
          await expect(dialog(page)).toHaveAttribute(
            'role',
            type === 'danger' ? 'alertdialog' : 'dialog',
          );
        },
      }),
    );
  }
  await expect(dialog(page).locator('.lucide-trash-2')).toHaveCount(0);
});

test('only fades under reduced motion', async ({ page }) => {
  await openStory(page, 'overlays-modal--types', { reducedMotion: true });
  for (const action of [
    () => button(page, 'danger').click(),
    () => page.keyboard.press('Escape'),
  ]) {
    await expectSmooth(await recordMotion(page, { targets, action }), { reducedMotion: true });
  }

  await openStory(page, 'overlays-modal--mounted-open', { reducedMotion: true });
  await expectSmooth(
    await recordMotion(page, { targets, action: () => button(page, 'Show').click() }),
    { reducedMotion: true },
  );

  await openSteps(page, true);
  for (const change of changes) {
    await expectSmooth(
      await recordMotion(page, { targets: inside, action: () => button(page, change).click() }),
      { reducedMotion: true },
    );
  }
});

test('does not move the page behind it', async ({ page }) => {
  await openStory(page, 'overlays-modal--types');
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('#storybook-root')!.style.paddingBottom = '200vh';
  });
  const behind = { trigger: '#storybook-root button' };
  for (const action of [
    () => button(page, 'info').click(),
    () => page.keyboard.press('Escape'),
  ]) {
    await expectSmooth(await recordMotion(page, { targets: behind, action }));
  }
});

for (const theme of ['light', 'dark'] as const) {
  test(`keyboard and focus, ${theme}`, async ({ page }) => {
    await openStory(page, 'overlays-modal--types', { theme });
    const trigger = button(page, 'confirm');
    await tabTo(page, trigger);
    await page.keyboard.press('Enter');
    await opened(page);
    await expectFocusVisible(button(page, 'Close'));
    await expectFocusTrapped(page, dialog(page), 5);
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expectFocusVisible(trigger);
  });

  for (const type of ['info', 'confirm', 'danger', 'form']) {
    test(`is accessible when open, ${type}, ${theme}`, async ({ page }) => {
      await openStory(page, 'overlays-modal--playground', { theme, args: { variant: type } });
      await button(page, type).click();
      await opened(page);
      await expectNoAxeViolations(page);
    });
  }
}

test('matches the sizes of the design', async ({ page }) => {
  await openStory(page, 'overlays-modal--all-states');
  await expect(dialog(page)).toHaveCount(4);
  await settle(page);
  const sizes = await dialog(page).evaluateAll((all) =>
    all.map((element) => [(element as HTMLElement).offsetWidth, (element as HTMLElement).offsetHeight]),
  );
  // 24-modal; the lines of text are a pixel or so from Figma's.
  const designed = [159, 159, 194, 237];
  sizes.forEach(([width, height], index) => {
    expect(width).toBe(420);
    expect(Math.abs(height! - designed[index]!)).toBeLessThanOrEqual(3);
  });
});

test('moves focus on when the trigger is deleted', async ({ page }) => {
  await openStory(page, 'overlays-modal--removes-trigger');
  await tabTo(page, button(page, 'Delete Atlas'));
  await page.keyboard.press('Enter');
  await opened(page);
  await tabTo(page, button(page, 'Delete'));
  await page.keyboard.press('Enter');
  await expect(button(page, 'Delete Borealis')).toBeFocused();

  // Nothing left to Tab to: still not <body>.
  await page.keyboard.press('Enter');
  await opened(page);
  await button(page, 'Delete').click();
  await expect(dialog(page)).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => document.activeElement === document.body))
    .toBe(false);
});

for (const [name, story] of [
  ['while its row is still leaving', 'removes-trigger'],
  ['after the modal has closed', 'removes-trigger-later'],
] as const) {
  test(`moves focus on from a trigger deleted ${name}`, async ({ page }) => {
    await openStory(page, `overlays-modal--${story}`);
    // The row is still fading when the dialog has gone.
    await page.addStyleTag({ content: ':root { --lurt-duration-fast: 800ms }' });
    await tabTo(page, button(page, 'Delete Atlas'));
    await page.keyboard.press('Enter');
    await opened(page);
    await tabTo(page, button(page, 'Delete'));
    await page.keyboard.press('Enter');
    await expect(button(page, 'Delete Atlas')).toHaveCount(0);
    await expect(button(page, 'Delete Borealis')).toBeFocused();
  });
}

test('stays open on a double-click on its trigger', async ({ page }) => {
  await openStory(page, 'overlays-modal--types');
  await button(page, 'info').dblclick();
  await opened(page);
  await expect(dialog(page)).toHaveCount(1);
  // A single press outside still closes it.
  await page.mouse.click(5, 5);
  await expect(dialog(page)).toHaveCount(0);
});

test('runs its action once however often it is pressed', async ({ page }) => {
  await openStory(page, 'overlays-modal--form');
  // Long enough for the second press to find the dialog still on its way out.
  await page.addStyleTag({ content: ':root { --lurt-duration-quick: 1s }' });
  await button(page, 'Rename').click();
  await opened(page);
  const field = page.getByRole('textbox', { name: 'Name' });
  await expect(field).toBeFocused();
  await field.press('Enter');
  await page.keyboard.press('Enter');
  await button(page, 'Save').dispatchEvent('click');
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator('output')).toHaveText('Saved 1 times');
  await expect(button(page, 'Rename')).toBeFocused();
});

test('submits a form with a button that also closes it', async ({ page }) => {
  await openStory(page, 'overlays-modal--submit-and-close');
  const field = page.getByRole('textbox', { name: 'Name' });
  for (const [name, submit] of [
    ['Atlas', () => button(page, 'Save').click()],
    ['Borealis', () => field.press('Enter')],
  ] as const) {
    await button(page, 'Edit').click();
    await field.fill(name);
    await submit();
    await expect(page.locator('output')).toHaveText(name);
    await expect(dialog(page)).toHaveCount(0);
  }
});

test('closes one layer at a time when nested', async ({ page }) => {
  await openStory(page, 'overlays-modal--nested');
  await button(page, 'Edit project').click();
  await opened(page);
  const visibility = page.getByRole('combobox', { name: 'Visibility' });
  // The select is the first field of the form.
  await expect(visibility).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(dialog(page)).toHaveCount(1);

  const remove = button(page, 'Delete project');
  await remove.click();
  await opened(page);
  await expect(page.getByRole('alertdialog')).toHaveAccessibleName('Delete project?');
  await expectFocusTrapped(page, page.getByRole('alertdialog'), 4);
  await expectNoAxeViolations(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: { popup: '[role="alertdialog"]' },
      action: () => page.keyboard.press('Escape'),
    }),
  );
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Edit project' })).toBeVisible();
  await expect(remove).toBeFocused();
});

test('mirrors in right-to-left', async ({ page }) => {
  await openStory(page, 'overlays-modal--playground', { dir: 'rtl', args: { variant: 'danger' } });
  await button(page, 'danger').click();
  await opened(page);
  const box = (await dialog(page).boundingBox())!;
  const close = (await button(page, 'Close').boundingBox())!;
  const mark = (await dialog(page).locator('.bg-danger-soft').boundingBox())!;
  const action = (await button(page, 'Delete').boundingBox())!;
  expect(close.x - box.x).toBeCloseTo(24, 0);
  expect(box.x + box.width - (mark.x + mark.width)).toBeCloseTo(24, 0);
  expect(action.x - box.x).toBeCloseTo(24, 0);
  await expectNoAxeViolations(page);
});

for (const [name, settings] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);
    for (const dir of ['ltr', 'rtl'] as const) {
      test(`wraps and scrolls long content, ${dir}`, async ({ page }) => {
        await openStory(page, 'overlays-modal--long-content', { dir });
        await button(page, 'Long content').click();
        await opened(page);
        // The first field is focused, and can be seen.
        const field = page.getByRole('textbox', { name: 'Alias 1' });
        await expect(field).toBeFocused();
        expect(await field.evaluate(inView)).toBe(true);
        await expectNoHorizontalScroll(page);
        expect(
          await dialog(page).evaluate((element) => {
            const viewport = element.parentElement!;
            return viewport.scrollWidth - viewport.clientWidth;
          }),
        ).toBe(0);
        await expectTargetSize(dialog(page).getByRole('button', { name: /Keep|Rename/ }));
        for (const item of await dialog(page).getByRole('button').all()) {
          const inner = (await item.boundingBox())!;
          const outer = (await dialog(page).boundingBox())!;
          expect(inner.x).toBeGreaterThanOrEqual(outer.x - 0.5);
          expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
        }
        // Both ends can be scrolled to.
        const last = dialog(page).getByRole('button', { name: /Rename the project/ });
        await last.scrollIntoViewIfNeeded();
        expect(await last.evaluate(inView)).toBe(true);
        const title = dialog(page).getByRole('heading');
        await title.scrollIntoViewIfNeeded();
        expect((await title.boundingBox())!.y).toBeGreaterThanOrEqual(0);
      });
    }
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('opens and closes with taps', async ({ page, browserName }) => {
    await openStory(page, 'overlays-modal--types');
    await button(page, 'info').tap();
    await opened(page);
    // The X is 18px to the eye and 32px to the finger.
    const close = (await button(page, 'Close').boundingBox())!;
    for (const [x, y] of [
      [-6, 9],
      [24, 9],
      [9, -6],
      [9, 24],
    ]) {
      expect(
        await page.evaluate(
          ([left, top]) =>
            document.elementFromPoint(left!, top!)?.closest('button')?.getAttribute('aria-label'),
          [close.x + x!, close.y + y!],
        ),
      ).toBe('Close');
    }
    await button(page, 'Close').tap();
    await expect(dialog(page)).toHaveCount(0);

    await button(page, 'info').tap();
    await opened(page);
    // Playwright's touch screen in desktop Firefox loses the first tap outside a
    // Base UI dialog; a real phone has to show whether Firefox does.
    if (browserName !== 'firefox') {
      await page.touchscreen.tap(195, 40);
    } else {
      await button(page, 'Got it').tap();
    }
    await expect(dialog(page)).toHaveCount(0);

    await button(page, 'danger').tap();
    await opened(page);
    await page.touchscreen.tap(195, 40);
    await page.waitForTimeout(400);
    await expect(dialog(page)).toHaveCount(1);
    await button(page, 'Cancel').tap();
    await expect(dialog(page)).toHaveCount(0);
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  test('keeps the edge of the dialog and the danger mark', async ({ page }) => {
    await openStory(page, 'overlays-modal--playground', { args: { variant: 'danger' } });
    await button(page, 'danger').click();
    await opened(page);
    expect(
      await dialog(page).evaluate((element) => {
        const style = getComputedStyle(element);
        return `${style.outlineStyle} ${style.outlineWidth}`;
      }),
    ).toBe('solid 2px');
    await expect(dialog(page).locator('.lucide-trash-2')).toBeVisible();
    await expectNoAxeViolations(page, {
      // axe reads the authored colours, which forced colours replace.
      disableRules: ['color-contrast'],
    });
  });
});
