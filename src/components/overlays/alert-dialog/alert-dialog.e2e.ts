// AlertDialog in real browsers. It has no hover-only content, swipe or arrow
// keys. Not covered here: what a screen reader says, and the keyboard of a
// phone over the field to type a name in, which need a person with a device.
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
  recordMotion,
  settle,
  tabTo,
  test,
} from '../../../test/browser';

const dialog = (page: Page) => page.getByRole('alertdialog');
const popup = '[role="alertdialog"]';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const targets = { popup, backdrop: '.motion-backdrop' };

const story = (name: string) => `overlays-alertdialog--${name}`;

/** Open for good: `settle` alone can run before the transition has started. */
async function opened(page: Page) {
  await expect(dialog(page).last()).toHaveCSS('opacity', '1');
  await settle(page);
}

/** Opens a story and the dialog in it. */
async function ask(page: Page, name: string, trigger: string, options = {}) {
  await openStory(page, story(name), options);
  await button(page, trigger).click();
  await opened(page);
}

/** What the two buttons and the dialog do while the content changes. */
const inside = {
  popup,
  cancel: `${popup} .alert-dialog-spinner-room button`,
  confirm: `${popup} .alert-dialog-spinner-room + button`,
};

/** And the parts that join and leave, which must do neither at once. */
const parts = {
  ...inside,
  title: `${popup} h2`,
  mark: `${popup} .alert-dialog-mark`,
  description: `${popup} p[id]`,
  spinner: `${popup} button .motion-collapse-x`,
  note: `${popup} .flex-col > p:not([id])`,
};

const tones = ['neutral', 'warning', 'danger'];
const cancelOf = (tone: string) => (tone === 'warning' ? 'Stay' : 'Cancel');

for (const layout of ['default', 'centered']) {
  for (const tone of tones) {
    for (const slowDown of [1, 4]) {
      test(`${tone} ${layout} opens and closes smoothly, slowed ${slowDown} times`, async ({
        page,
      }) => {
        await openStory(page, story('tones'));
        const trigger = button(page, `${tone} ${layout}`);
        for (const action of [
          () => trigger.click(),
          () => page.keyboard.press('Escape'),
          () => trigger.click(),
          () => button(page, cancelOf(tone)).click(),
        ]) {
          await expectSmooth(await recordMotion(page, { targets, action, slowDown }));
        }
        await expect(dialog(page)).toHaveCount(0);
      });
    }
  }
}

test('fades in when it is mounted already open', async ({ page }) => {
  await openStory(page, story('mounted-open'));
  await expectSmooth(
    await recordMotion(page, { targets, action: () => button(page, 'Show').click() }),
  );
  await expectSmooth(
    await recordMotion(page, { targets, action: () => page.keyboard.press('Escape') }),
  );
  await expect(dialog(page)).toHaveCount(0);
});

// The trigger is under the backdrop while the dialog leaves, so it is clicked
// from the script.
const press = (page: Page, name: string) =>
  page
    .locator('#storybook-root button', { hasText: name })
    .evaluate((element: HTMLElement) => element.click());

test('turns around halfway without a jump', async ({ page }) => {
  await openStory(page, story('tones'));
  // Turning back is meant to move against the first direction.
  const options = { ignore: ['jitter', 'backward'] as ('jitter' | 'backward')[] };

  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: async () => {
        await press(page, 'danger default');
        await page.waitForTimeout(250);
        await page.keyboard.press('Escape');
      },
    }),
    options,
  );
  await expect(dialog(page)).toHaveCount(0);

  await press(page, 'danger default');
  await opened(page);
  await expectSmooth(
    await recordMotion(page, {
      targets,
      action: async () => {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
        await press(page, 'danger default');
      },
    }),
    options,
  );
  await expect(dialog(page)).toHaveCount(1);
  await opened(page);
});

test('survives being toggled over and over', async ({ page }) => {
  await openStory(page, story('tones'));
  for (const pause of [20, 60, 150]) {
    for (let index = 0; index < 4; index++) {
      await press(page, 'neutral default');
      await page.waitForTimeout(pause);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(pause);
    }
  }
  await expect(dialog(page)).toHaveCount(0);
  await press(page, 'neutral default');
  await opened(page);
  await expect(dialog(page)).toHaveCount(1);
});

// Words longer and shorter, another tone, the mark and the description out and
// in, a note, and pending; each back again.
const changes = [
  'Toggle words',
  'Toggle words',
  'Toggle tone',
  'Toggle tone',
  'Toggle tone',
  'Toggle icon',
  'Toggle icon',
  'Toggle description',
  'Toggle description',
  'Toggle note',
  'Toggle note',
  'Toggle pending',
  'Toggle pending',
];

for (const slowDown of [1, 4]) {
  test(`eases to new content and state, slowed ${slowDown} times`, async ({ page }) => {
    test.setTimeout(180_000);
    await ask(page, 'content-changes', 'Change');
    for (const change of changes) {
      await expectSmooth(
        await recordMotion(page, {
          targets: parts,
          action: () => button(page, change).click(),
          slowDown,
        }),
        {
          ignore: [
            // Not every part is there before and after every change.
            'missing',
            // The header is as high as the mark or the title, the taller one
            // (69-alert-dialog, header align=CENTER): a title that gains a line
            // grows inside it first, while the description below already makes
            // the centred dialog rise. It gives a pixel back once the row grows.
            ...(change === 'Toggle words' ? (['backward', 'overshoot'] as const) : []),
          ],
        },
      );
    }
    await expect(dialog(page)).toHaveAccessibleName('Are you sure?');
  });

  test(`eases the centred layout, slowed ${slowDown} times`, async ({ page }) => {
    await ask(page, 'centred-changes', 'Change');
    for (const change of ['Toggle icon', 'Toggle icon', 'Toggle pending', 'Toggle pending']) {
      await expectSmooth(
        await recordMotion(page, {
          targets: {
            popup,
            title: `${popup} h2`,
            mark: `${popup} .size-12`,
            spinner: `${popup} button .motion-collapse-x`,
          },
          action: () => button(page, change).click(),
          slowDown,
        }),
        { ignore: ['missing'] },
      );
    }
  });
}

// Playwright's click waits for a button to stop moving, which would let the
// first change finish: these are clicked from the script.
const click = (page: Page, name: string) =>
  button(page, name).evaluate((element: HTMLElement) => element.click());

for (const name of ['icon', 'words', 'description', 'note', 'tone', 'pending']) {
  test(`turns a change of ${name} around halfway without a jump`, async ({ page }) => {
    // A removed note stays as a copy while it closes: one that comes back
    // meanwhile is a second element, which one selector cannot follow. What it
    // moves is recorded all the same.
    const { note, ...others } = parts;
    const targets = name === 'note' ? others : parts;
    await ask(page, 'content-changes', 'Change');
    const toggle = () => click(page, `Toggle ${name}`);
    // In and out again, then out and in again, before the first has arrived.
    for (let pass = 0; pass < 2; pass++) {
      await expectSmooth(
        await recordMotion(page, {
          targets,
          action: async () => {
            await toggle();
            await page.waitForTimeout(250);
            await toggle();
          },
        }),
        // Turning back is meant to move against the first direction, and what
        // had left comes back.
        { ignore: ['jitter', 'backward', 'overshoot', 'flicker', 'missing'] },
      );
      await toggle();
      await settle(page);
    }
    // Over and over, faster than anything can finish.
    for (let index = 0; index < 8; index++) {
      await toggle();
      await page.waitForTimeout(40);
    }
    await settle(page);
    await expect(dialog(page).locator('[data-leaving]')).toHaveCount(0);
    await expect(dialog(page).locator('.alert-dialog-mark')).toHaveCount(1);
    await expect(dialog(page).locator('.animate-spinner')).toHaveCount(0);
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: toggle,
      }),
      {
        ignore: ['missing', ...(name === 'words' ? (['backward', 'overshoot'] as const) : [])],
      },
    );
  });
}

for (const press of ['Enter', 'click']) {
  test(`submits a form and closes by what it answers, by ${press}`, async ({ page }) => {
    await ask(page, 'password-to-confirm', 'Close account');
    const password = dialog(page).getByLabel('Password');
    const confirm = dialog(page).getByRole('button', { name: 'Close account' });
    const submit = () => (press === 'Enter' ? password.press('Enter') : confirm.click());
    const error = dialog(page).getByText('Wrong password.', { exact: true });
    const all = { ...inside, field: `${popup} input` };

    // Empty: the form refuses, and nothing pends.
    await submit();
    await expect(password).toBeFocused();
    await expect(dialog(page).locator('[data-field-error]')).not.toBeEmpty();
    await expect(confirm).not.toHaveAttribute('aria-busy', 'true');
    await password.fill('guess');
    await settle(page);

    // Refused by the server, which also empties the field.
    await expectSmooth(
      await recordMotion(page, {
        targets: all,
        action: async () => {
          await submit();
          await expect(confirm).toHaveAttribute('aria-busy', 'true');
          await error.waitFor();
        },
        slowDown: 1,
      }),
      // The spinner comes and goes within one recording.
      { allowReturn: true },
    );
    await expect(password).toHaveValue('');
    await expect(password).toBeFocused();
    await expect(dialog(page)).toBeVisible();
    await expectNoAxeViolations(page);

    await password.fill('atlas');
    await settle(page);
    await submit();
    await expect(confirm).toHaveAttribute('aria-busy', 'true');
    await expectSmooth(
      await recordMotion(page, {
        targets,
        action: () => dialog(page).waitFor({ state: 'hidden' }),
        slowDown: 1,
      }),
    );
  });
}

test.describe('a narrow screen', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('keeps the two buttons where they are when the spinner comes', async ({ page }) => {
    await ask(page, 'tight-actions', 'Tight');
    const rows = () =>
      Promise.all(
        ['Cancel', 'Delete workspace'].map(async (name) =>
          Math.round((await button(page, name).boundingBox())!.y),
        ),
      );
    const before = await rows();
    for (let index = 0; index < 2; index++) {
      await expectSmooth(
        await recordMotion(page, {
          targets: inside,
          action: () => button(page, 'Toggle pending').click(),
        }),
      );
      expect(await rows()).toEqual(before);
    }
  });
});

test('pends on a promise, stays on a failure and closes on success', async ({ page }) => {
  await ask(page, 'transfer-ownership', 'Transfer ownership');
  const confirm = button(page, 'Transfer');
  await confirm.click();
  await expect(confirm).toHaveAttribute('aria-busy', 'true');
  await expect(dialog(page).getByRole('status')).toHaveText('Loading');
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(1);
  await expect(dialog(page).getByRole('alert')).toBeVisible();
  await expect(confirm).not.toHaveAttribute('aria-busy', 'true');
  await expect(confirm).toBeFocused();
  await settle(page);
  // The second try succeeds, and the error leaves first.
  await confirm.click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(button(page, 'Transfer ownership')).toBeFocused();
});

test('eases the spinner, the error and the way out of an asynchronous action', async ({ page }) => {
  await ask(page, 'transfer-ownership', 'Transfer ownership');
  const parts = {
    popup,
    cancel: inside.cancel,
    confirm: inside.confirm,
    backdrop: '.motion-backdrop',
  };
  const confirm = button(page, 'Transfer');
  const pend = async () => {
    await confirm.click();
    await expect(confirm).toHaveAttribute('aria-busy', 'true');
  };
  // Real timers take part, so at real speed.
  for (const action of [
    pend,
    async () => {
      await expect(dialog(page).getByRole('alert')).toBeVisible();
    },
    pend,
    async () => {
      await expect(dialog(page)).toHaveCount(0);
    },
  ]) {
    await expectSmooth(await recordMotion(page, { targets: parts, action, slowDown: 1 }));
  }
});

test('keeps the spinner while it closes after success', async ({ page }) => {
  await ask(page, 'controlled', 'Publish');
  await page.addStyleTag({ content: ':root { --lurt-duration-quick: 1s }' });
  await button(page, 'Publish').last().click();
  await expect(page.locator(`${popup}[data-closed]`)).toHaveCount(1);
  await expect(page.locator(`${popup} [data-loading]`)).toHaveCount(1);
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator('output')).toHaveText('Published 1 times');
});

test('deletes a row and moves focus on from its trigger', async ({ page }) => {
  await openStory(page, story('delete-project'));
  await tabTo(page, button(page, 'Delete Website redesign'));
  await page.keyboard.press('Enter');
  await opened(page);
  await expect(button(page, 'Cancel')).toBeFocused();
  await tabTo(page, button(page, 'Delete project'));
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toHaveCount(0);
  await expect(button(page, 'Delete Mobile app')).toBeFocused();
});

test('waits for the name, and confirms from Enter in the field', async ({ page }) => {
  await ask(page, 'type-to-confirm', 'Delete workspace');
  const field = page.getByRole('textbox');
  await expect(field).toBeFocused();
  const confirm = dialog(page).getByRole('button', { name: 'Delete workspace' });
  await expect(confirm).toHaveAttribute('aria-disabled', 'true');
  await field.press('Enter');
  await expect(dialog(page)).toHaveCount(1);
  await field.pressSequentially('acme-studio');
  await expect(confirm).not.toHaveAttribute('aria-disabled', 'true');
  await field.press('Enter');
  await expect(dialog(page)).toHaveCount(0);
});

test('does not answer itself on a double-click or a held Enter', async ({ page }) => {
  await openStory(page, story('tones'));
  const trigger = button(page, 'danger centered');
  await trigger.dblclick();
  await opened(page);
  await expect(dialog(page)).toHaveCount(1);
  // A press outside changes nothing.
  await page.mouse.click(5, 5);
  await page.waitForTimeout(300);
  await expect(dialog(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);

  await expect(trigger).toBeFocused();
  await page.keyboard.down('Enter');
  await opened(page);
  await expect(button(page, 'Cancel')).toBeFocused();
  // A repeat of the held key.
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(dialog(page)).toHaveCount(1);
});

test('closes one layer at a time inside a modal', async ({ page }) => {
  await openStory(page, story('nested'));
  await button(page, 'Edit project').click();
  const modal = page.getByRole('dialog', { name: 'Edit project' });
  await expect(modal).toHaveCSS('opacity', '1');
  const remove = button(page, 'Delete project');
  await remove.click();
  await opened(page);
  await expect(button(page, 'Cancel')).toBeFocused();
  await expectFocusTrapped(page, dialog(page), 3);
  await expectNoAxeViolations(page);

  await button(page, 'Delete').click();
  await expect(button(page, 'Delete')).toHaveAttribute('aria-busy', 'true');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await expect(dialog(page)).toHaveCount(1);
  await expect(modal).toHaveCount(1);
  await expect(dialog(page)).toHaveCount(0);
  await expect(remove).toBeFocused();

  await remove.click();
  await opened(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: { popup },
      action: () => page.keyboard.press('Escape'),
    }),
  );
  await expect(modal).toBeVisible();
});

test('only fades under reduced motion', async ({ page }) => {
  test.setTimeout(120_000);
  await openStory(page, story('tones'), { reducedMotion: true });
  for (const layout of ['default', 'centered']) {
    for (const action of [
      () => button(page, `danger ${layout}`).click(),
      () => page.keyboard.press('Escape'),
    ]) {
      await expectSmooth(await recordMotion(page, { targets, action }), { reducedMotion: true });
    }
  }

  await ask(page, 'content-changes', 'Change', { reducedMotion: true });
  for (const change of changes) {
    await expectSmooth(
      await recordMotion(page, {
        targets: inside,
        action: () => button(page, change).click(),
      }),
      { reducedMotion: true },
    );
  }
});

test('does not move the page behind it', async ({ page }) => {
  await openStory(page, story('tones'));
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('#storybook-root')!.style.paddingBottom = '200vh';
  });
  const behind = { trigger: '#storybook-root button' };
  for (const action of [
    () => button(page, 'neutral default').click(),
    () => page.keyboard.press('Escape'),
  ]) {
    await expectSmooth(await recordMotion(page, { targets: behind, action }));
  }
});

for (const theme of ['light', 'dark'] as const) {
  for (const tone of tones) {
    test(`keyboard, focus and axe, ${tone}, ${theme}`, async ({ page }) => {
      await openStory(page, story('tones'), { theme });
      const trigger = button(page, `${tone} default`);
      await tabTo(page, trigger);
      await page.keyboard.press('Enter');
      await opened(page);
      const cancel = button(page, cancelOf(tone));
      await expect(cancel).toBeFocused();
      await expectFocusVisible(cancel);
      await expectFocusTrapped(page, dialog(page), 3);
      const confirm = dialog(page).getByRole('button').nth(1);
      await tabTo(page, confirm);
      await expectFocusVisible(confirm);
      await expectNoAxeViolations(page);
      await page.keyboard.press('Escape');
      await expect(dialog(page)).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await expectFocusVisible(trigger);
    });

    test(`is accessible centred and pending, ${tone}, ${theme}`, async ({ page }) => {
      await openStory(page, story('playground'), {
        theme,
        args: { tone, layout: 'centered', pending: true },
      });
      await button(page, 'Ask').click();
      await opened(page);
      await expectNoAxeViolations(page);
    });
  }
}

test('matches the sizes of the design', async ({ page }) => {
  await openStory(page, story('all-states'));
  await expect(dialog(page)).toHaveCount(12);
  await settle(page);
  const sizes = await dialog(page).evaluateAll((all) =>
    all.map((element) => {
      const { offsetWidth, offsetHeight } = element as HTMLElement;
      return `${offsetWidth}x${offsetHeight}`;
    }),
  );
  // 69-alert-dialog: two rows of 400x200, then two of 320x288.
  expect(sizes).toEqual([...Array(6).fill('400x200'), ...Array(6).fill('320x288')]);
});

test('mirrors in right-to-left', async ({ page }) => {
  await ask(page, 'playground', 'Ask', { dir: 'rtl', args: { tone: 'danger' } });
  const box = (await dialog(page).boundingBox())!;
  const mark = (await dialog(page).locator('.bg-danger-soft').boundingBox())!;
  const confirm = (await button(page, 'Delete').boundingBox())!;
  const cancel = (await button(page, 'Cancel').boundingBox())!;
  expect(box.x + box.width - (mark.x + mark.width)).toBeCloseTo(24, 0);
  expect(confirm.x - box.x).toBeCloseTo(24, 0);
  expect(cancel.x).toBeCloseTo(confirm.x + confirm.width + 8, 0);
  await expectNoAxeViolations(page);
});

/** Everything in the dialog stays within its sides. */
async function expectInside(page: Page) {
  const outer = (await dialog(page).boundingBox())!;
  for (const item of await dialog(page).getByRole('button').all()) {
    const inner = (await item.boundingBox())!;
    expect(inner.x).toBeGreaterThanOrEqual(outer.x - 0.5);
    expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
  }
}

for (const [name, settings] of [
  ['320px', emulate.reflow],
  ['200% zoom', emulate.zoom200],
] as const) {
  test.describe(name, () => {
    test.use(settings);
    for (const dir of ['ltr', 'rtl'] as const) {
      for (const layout of ['default', 'centered']) {
        test(`wraps and scrolls long content, ${layout}, ${dir}`, async ({ page }) => {
          await ask(page, 'long-content', `Long ${layout}`, { dir });
          await expectNoHorizontalScroll(page);
          expect(
            await dialog(page).evaluate((element) => {
              const view = element.parentElement!;
              return view.scrollWidth - view.clientWidth;
            }),
          ).toBe(0);
          await expectInside(page);
          await expectTargetSize(dialog(page).getByRole('button'));
          // Both ends can be scrolled to.
          for (const part of [
            dialog(page).getByRole('button', { name: /^Keep/ }),
            dialog(page).getByRole('button', { name: /^Delete/ }),
            dialog(page).getByRole('heading'),
          ]) {
            await part.scrollIntoViewIfNeeded();
            await expect(part).toBeInViewport();
          }
        });
      }
    }
  });
}

test.describe('touch', () => {
  test.use(emulate.touch);

  test('answers to taps, and not to a tap outside', async ({ page }) => {
    await openStory(page, story('tones'));
    await button(page, 'warning centered').tap();
    await opened(page);
    await expectTargetSize(dialog(page).getByRole('button'));
    await page.touchscreen.tap(195, 20);
    await page.waitForTimeout(400);
    await expect(dialog(page)).toHaveCount(1);
    await button(page, 'Stay').tap();
    await expect(dialog(page)).toHaveCount(0);
    await button(page, 'warning centered').tap();
    await opened(page);
    await button(page, 'Leave page').tap();
    await expect(dialog(page)).toHaveCount(0);
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours');

  const outline = (element: Element) => {
    const style = getComputedStyle(element);
    return `${style.outlineStyle} ${style.outlineWidth}`;
  };

  test('keeps the edges, the mark and focus', async ({ page }) => {
    await openStory(page, story('playground'), { args: { tone: 'danger' } });
    const trigger = button(page, 'Ask');
    await tabTo(page, trigger);
    await page.keyboard.press('Enter');
    await opened(page);
    expect(await dialog(page).evaluate(outline)).toBe('solid 2px');
    await expect(dialog(page).locator('.lucide-trash-2')).toBeVisible();
    for (const name of ['Cancel', 'Delete']) {
      await tabTo(page, button(page, name));
      await expectFocusVisible(button(page, name));
    }
    // axe reads the authored colours, which forced colours replace.
    await expectNoAxeViolations(page, { disableRules: ['color-contrast'] });
  });

  test('tells a pending dialog apart', async ({ page }) => {
    await openStory(page, story('playground'), { args: { pending: true } });
    await tabTo(page, button(page, 'Ask'));
    await page.keyboard.press('Enter');
    await opened(page);
    await expect(dialog(page).locator('.animate-spinner')).toBeVisible();
    const colour = (element: Element) => getComputedStyle(element).color;
    // The cancel button is in the colour of disabled text.
    expect(await button(page, 'Cancel').evaluate(colour)).not.toBe(
      await button(page, 'Continue').evaluate(colour),
    );
    await expectFocusVisible(button(page, 'Cancel'));
  });
});

for (const [name, viewport] of [
  ['a phone', { width: 375, height: 667 }],
  ['a low window', { width: 1280, height: 700 }],
] as const) {
  test(`one too long for ${name} opens at its title`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await ask(page, 'long-content', 'Long centered');
    await settle(page);
    await expect(dialog(page).getByRole('heading')).toBeInViewport();
    await expect(dialog(page)).toBeFocused();
  });
}
