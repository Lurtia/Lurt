import type { Locator, Page } from '@playwright/test';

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
  settle,
  tabTo,
  test,
  type AnalyzeOptions,
  type Recording,
} from '../../../test/browser';

const field = '[data-testid=field]';
const control = `${field} [data-field-control]`;
const tag = (name: string) => `${field} [data-value="${name}"]`;
const targets = {
  control,
  design: tag('Design'),
  research: tag('Research'),
  input: `${field} [data-tags-field]`,
  below: '[data-testid=below]',
};

const input = (page: Page) => page.locator(`${field} [data-tags-field] input`);
const x = (page: Page, name: string) => page.getByRole('button', { name: `Remove ${name}` });
const toggle = (page: Page, name: string) => page.getByRole('button', { name: `Toggle ${name}` });
const tags = (page: Page) => page.locator(`${field} [data-slot=tag]`);
const height = async (locator: Locator) => (await locator.boundingBox())!.height;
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
  // The input fills what the tags leave of a line: it has no edge to see, so only
  // where it starts has to move smoothly, not how wide it is.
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

/** Adds through the input, without the pointer. */
async function add(page: Page, text: string) {
  await input(page).fill(text);
  await input(page).press('Enter');
}

test.describe('shape', () => {
  test('is a pill of 32, 40 or 48px on one line, and grows with a 24px radius', async ({
    page,
  }) => {
    for (const [size, one] of [
      ['sm', 32],
      ['md', 40],
      ['lg', 48],
    ] as const) {
      await openStory(page, 'forms-tagsinput--playground', { args: { size } });
      const box = page.locator(control);
      expect(await height(box)).toBe(one);
      await add(page, 'Design');
      await settle(page);
      expect(await height(box)).toBe(one);
      expect(await radius(box)).toBe(`${one / 2}px`);
      await add(page, 'Research, Mobile, Accessibility, Onboarding, Web');
      await settle(page);
      expect(await height(box)).toBeGreaterThan(one * 1.5);
      expect(await radius(box)).toBe('24px');
    }
  });

  test('matches the wrapped layout of the design', async ({ page }) => {
    await openStory(page, 'forms-tagsinput--wrapped');
    const boxes = page.locator('[data-field-control]');
    // 118px: three lines of 28, 6 between them, 10 around and the border.
    await expect.poll(() => height(boxes.first())).toBe(118);
    await expect.poll(() => height(boxes.nth(3))).toBe(118);
  });

  test('keeps the three tags of the design on one line', async ({ page }) => {
    await openStory(page, 'forms-tagsinput--all-states');
    for (const box of await page.locator('[data-field-control]').all()) {
      expect([32, 40, 48]).toContain(await height(box));
    }
  });

  test('wraps and unwraps as the space changes', async ({ page }) => {
    await openStory(page, 'forms-tagsinput--motion');
    const box = page.locator(control);
    await add(page, 'Mobile');
    await settle(page);
    expect(await height(box)).toBe(40);
    await page.locator(field).evaluate((element) => (element.style.width = '200px'));
    await expect.poll(() => height(box)).toBeGreaterThan(60);
    await page.locator(field).evaluate((element) => (element.style.width = ''));
    await expect.poll(() => height(box)).toBe(40);
  });

  test('wraps once it is shown, when the tags came while it was hidden', async ({ page }) => {
    await openStory(page, 'forms-tagsinput--motion');
    const wrapper = page.locator(field);
    await wrapper.evaluate((element) => (element.style.display = 'none'));
    await page.getByRole('button', { name: 'Fill' }).click();
    await wrapper.evaluate((element) => (element.style.display = ''));
    await expect.poll(() => radius(page.locator(control))).toBe('24px');
  });
});

test.describe('motion', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'forms-tagsinput--motion');
    await settle(page);
  });

  test('adds a tag on the same line smoothly', async ({ page }) => {
    await input(page).fill('Web');
    await settle(page);
    await smooth(page, { ...targets, web: tag('Web') }, () => input(page).press('Enter'));
    await expect(tags(page)).toHaveCount(3);
  });

  test('grows onto a new line and shrinks back smoothly', async ({ page }) => {
    const what = { ...targets, mobile: tag('Mobile') };
    await add(page, 'Mobile');
    await settle(page);
    await input(page).fill('Accessibility');
    await settle(page);
    await smooth(page, what, () => input(page).press('Enter'));
    expect(await height(page.locator(control))).toBeGreaterThan(60);
    await settle(page);
    await smooth(page, what, () => toggle(page, 'Accessibility').click());
    await expect(tags(page)).toHaveCount(3);
    expect(await height(page.locator(control))).toBe(40);
  });

  test('moves the input to a new line smoothly as the text gets long', async ({ page }) => {
    await smooth(page, targets, () => input(page).fill('A rather long name of a topic'));
    expect(await height(page.locator(control))).toBeGreaterThan(60);
    await settle(page);
    await smooth(page, targets, () => input(page).fill(''));
    expect(await height(page.locator(control))).toBe(40);
  });

  for (const name of ['Design', 'Research']) {
    test(`removes ${name} with its X smoothly`, async ({ page }) => {
      await smooth(page, targets, () => x(page, name).click());
      await expect(tags(page)).toHaveCount(1);
    });
  }

  test('empties and fills a wrapped field smoothly', async ({ page }) => {
    const what = { control, input: targets.input, below: targets.below };
    await smooth(page, what, () => page.getByRole('button', { name: 'Fill' }).click());
    await expect(tags(page)).toHaveCount(6);
    await settle(page);
    await smooth(page, what, () => page.getByRole('button', { name: 'Clear' }).click());
    await expect(tags(page)).toHaveCount(0);
    expect(await height(page.locator(control))).toBe(40);
  });

  test('turns round when a tag comes back halfway', async ({ page }) => {
    await smooth(
      page,
      targets,
      async () => {
        await toggle(page, 'Design').click();
        await page.waitForTimeout(150);
        await toggle(page, 'Design').click();
      },
      // It goes and comes back: everything may return, nothing may jump.
      { allowReturn: true },
    );
    await expect(tags(page)).toHaveCount(2);
  });

  test('turns round when the field stops growing halfway', async ({ page }) => {
    await add(page, 'Mobile');
    await settle(page);
    await smooth(
      page,
      { control, below: targets.below },
      async () => {
        await toggle(page, 'Accessibility').click();
        await page.waitForTimeout(150);
        await toggle(page, 'Accessibility').click();
      },
      { allowReturn: true },
    );
    expect(await height(page.locator(control))).toBe(40);
  });

  test('keeps up with tags added one right after another', async ({ page }) => {
    await smooth(
      page,
      { control, below: targets.below },
      async () => {
        for (const name of ['Mobile', 'Accessibility', 'Onboarding', 'Web']) {
          await toggle(page, name).click();
          await page.waitForTimeout(60);
        }
      },
      // Each one gives the field a new height to go to.
      { ignore: ['jitter'] },
    );
    await expect(tags(page)).toHaveCount(6);
  });

  test('removes several in a row, each while the last is still leaving', async ({ page }) => {
    await page.getByRole('button', { name: 'Fill' }).click();
    await settle(page);
    await smooth(
      page,
      { control, below: targets.below },
      async () => {
        for (const name of ['Web', 'Onboarding', 'Accessibility']) {
          await x(page, name).click();
          await page.waitForTimeout(100);
        }
      },
      // Each removal gives the field a new height to go to.
      { ignore: ['jitter'] },
    );
    await expect(tags(page)).toHaveCount(3);
  });

  test('keeps the placeholder out of the way until the tags have left', async ({ page }) => {
    const opacity = () =>
      input(page).evaluate((element) => {
        const color = getComputedStyle(element, '::placeholder').color;
        // rgb(...) is opaque; rgba(..., a) or color(... / a) is not.
        const alpha = /(?:\/|rgba\([^)]*,)\s*([\d.]+)\)$/.exec(color)?.[1];
        return alpha === undefined ? 1 : Number(alpha);
      });
    await page.evaluate(() => {
      for (const name of ['fast', 'quick', 'base']) {
        document.documentElement.style.setProperty(`--lurt-duration-${name}`, '1000ms');
      }
    });
    await page.getByRole('button', { name: 'Clear' }).click();
    await page.waitForTimeout(500);
    expect(await opacity()).toBe(0);
    await expect.poll(opacity).toBe(1);
  });

  test('brings in a refusal and takes it back smoothly', async ({ page }) => {
    const what = {
      control,
      helper: `${field} p.text-text-muted > span`,
      error: `${field} p.text-danger`,
      below: targets.below,
    };
    await input(page).fill('design');
    await smooth(page, what, () => input(page).press('Enter'));
    await expect(page.locator(field)).toContainText('“design” is already on the list.');
    await settle(page);
    await smooth(page, { control, below: targets.below }, () => input(page).press('Backspace'));
    await expect(page.locator(field)).toContainText('Press Enter to add a tag.');
  });
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('fades tags in and out without moving anything', async ({ page }) => {
    await openStory(page, 'forms-tagsinput--motion', { reducedMotion: true });
    await settle(page);
    const what = { design: targets.design, research: targets.research };
    await smooth(page, what, () => toggle(page, 'Design').click(), { reducedMotion: true });
    await expect(tags(page)).toHaveCount(1);
    await settle(page);
    await smooth(page, what, () => toggle(page, 'Design').click(), { reducedMotion: true });
    await expect(tags(page)).toHaveCount(2);
  });

  test('changes size at once', async ({ page }) => {
    await openStory(page, 'forms-tagsinput--motion', { reducedMotion: true });
    await settle(page);
    await smooth(
      page,
      { control, below: targets.below },
      () => page.getByRole('button', { name: 'Fill' }).click(),
      { reducedMotion: true },
    );
  });
});

test.describe('suggestions', () => {
  const popup = '.z-modal > div';

  test.beforeEach(async ({ page }) => {
    await openStory(page, 'forms-tagsinput--suggestions');
    await settle(page);
  });

  test('open and close smoothly, as wide as the field', async ({ page }) => {
    const list = page.getByRole('listbox', { name: 'Suggestions' });
    await smooth(page, { popup }, async () => {
      await input(page).click();
      await list.waitFor();
    });
    const [box, menu] = await Promise.all([
      page.locator(control).boundingBox(),
      page.locator(popup).boundingBox(),
    ]);
    expect(menu!.width).toBeCloseTo(box!.width, 0);
    expect(menu!.y - box!.y - box!.height).toBeCloseTo(6, 0);
    await settle(page);
    await smooth(page, { popup }, async () => {
      await page.keyboard.press('Escape');
      await list.waitFor({ state: 'hidden' });
    });
  });

  test('narrow and widen smoothly as you type', async ({ page }) => {
    await input(page).click();
    await page.getByRole('option').first().waitFor();
    await settle(page);
    await smooth(page, { popup }, () => input(page).fill('Acc'));
    await expect(page.getByRole('option')).toHaveCount(2);
    await settle(page);
    await smooth(page, { popup }, () => input(page).fill(''));
    await expect(page.getByRole('option')).toHaveCount(5);
  });

  test('adds with the keyboard and keeps focus in the input', async ({ page }) => {
    await tabTo(page, input(page));
    // Base UI opens with the first press and highlights with the next.
    await page.keyboard.press('ArrowDown');
    await page.getByRole('option').first().waitFor();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('option', { name: 'Accessibility' })).toHaveAttribute(
      'data-highlighted',
    );
    await page.keyboard.press('Enter');
    await expect(tags(page)).toHaveCount(3);
    await expect(input(page)).toHaveValue('');
    await expect(input(page)).toBeFocused();
  });

  test('adds only the suggestion picked over typed text', async ({ page }) => {
    await input(page).pressSequentially('Acc');
    await page.getByRole('option', { name: 'Accounts' }).click();
    await expect(tags(page)).toHaveText(['Design', 'Research', 'Accounts']);
  });

  test('turn round when closed halfway', async ({ page }) => {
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

  test('adds with the pointer', async ({ page }) => {
    await input(page).click();
    await page.getByRole('option', { name: 'Roadmap' }).click();
    await expect(tags(page)).toHaveCount(3);
    await expect(input(page)).toBeFocused();
    await expect(input(page)).toHaveValue('');
  });

  test('takes what is typed when nothing is highlighted', async ({ page }) => {
    await input(page).pressSequentially('Acc');
    await page.keyboard.press('Enter');
    await expect(tags(page).last()).toHaveText('Acc');
  });

  test('close with Escape and when focus leaves', async ({ page }) => {
    const list = page.getByRole('listbox');
    await input(page).pressSequentially('zzz');
    await expect(list).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(input(page)).toHaveValue('');
    await expect(list).toBeHidden();

    await input(page).pressSequentially('Road');
    await expect(list).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(list).toBeHidden();
    await expect(tags(page).last()).toHaveText('Road');
  });

  test('leave the tags to the arrows', async ({ page }) => {
    await input(page).click();
    await expect(page.getByRole('listbox')).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(x(page, 'Research')).toBeFocused();
    await expect(page.getByRole('listbox')).toBeHidden();
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`are accessible when open, ${theme}`, async ({ page }) => {
      await openStory(page, 'forms-tagsinput--suggestions', { theme });
      await input(page).click();
      await page.getByRole('option').first().waitFor();
      await page.keyboard.press('ArrowDown');
      await settle(page);
      await expectNoAxeViolations(page);
    });
  }
});

test.describe('keyboard and pointer', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'forms-tagsinput--motion');
    await settle(page);
  });

  test('is one Tab stop, and arrows walk the tags', async ({ page }) => {
    await tabTo(page, input(page));
    await page.keyboard.press('ArrowLeft');
    await expect(x(page, 'Research')).toBeFocused();
    await expectFocusVisible(x(page, 'Research'), page.locator(tag('Research')));
    await page.keyboard.press('ArrowLeft');
    await expect(x(page, 'Design')).toBeFocused();
    await page.keyboard.press('End');
    await expect(input(page)).toBeFocused();
  });

  test('removes with Delete and leaves focus on a neighbour', async ({ page }) => {
    await tabTo(page, input(page));
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Delete');
    await expect(x(page, 'Research')).toBeFocused();
    await expectFocusVisible(x(page, 'Research'), page.locator(tag('Research')));
    await page.keyboard.press('Backspace');
    await expect(input(page)).toBeFocused();
    await expect(tags(page)).toHaveCount(0);
  });

  test('keeps focus in the input when a tag is removed by pointer', async ({ page }) => {
    await input(page).click();
    await x(page, 'Design').click();
    await expect(tags(page)).toHaveCount(1);
    await expect(input(page)).toBeFocused();
  });

  test('gives the input the presses on the tags', async ({ page }) => {
    await page.locator(tag('Design')).click({ position: { x: 8, y: 8 } });
    await expect(input(page)).toBeFocused();
  });

  test('splits what is pasted', async ({ page, browserName }) => {
    await input(page).focus();
    await input(page).evaluate((element, empty) => {
      const data = new DataTransfer();
      data.setData('text/plain', 'Mobile; Web\nOnboarding');
      const event = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: data,
      });
      // Firefox and WebKit leave the clipboard of a made-up event empty.
      if (empty) Object.defineProperty(event, 'clipboardData', { value: data });
      element.dispatchEvent(event);
    }, browserName !== 'chromium');
    await expect(tags(page)).toHaveCount(5);
  });

  test('takes a removal by double click once', async ({ page }) => {
    await x(page, 'Design').dblclick();
    await expect(tags(page)).toHaveCount(1);
  });
});

test('submits, requires and resets in a form', async ({ page }) => {
  await openStory(page, 'forms-tagsinput--in-form');
  const box = page.getByRole('combobox').or(page.getByRole('textbox'));
  const save = page.getByRole('button', { name: 'Save' });
  await save.click();
  await expect(box).toBeFocused();
  await expect(box).toHaveAttribute('aria-invalid', 'true');

  await box.fill('Design');
  await box.press('Enter');
  await expect(box).not.toHaveAttribute('aria-invalid', 'true');
  // Left in the input, and taken on the way to the button.
  await box.fill('Web');
  await save.click();
  await expect(page.locator('output').filter({ visible: true })).toHaveText('Design, Web');

  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.locator('[data-slot=tag]')).toHaveCount(0);
});

test('joins a Field, which names it, turns it off and submits it', async ({ page }) => {
  await openStory(page, 'forms-tagsinput--in-a-field');
  const box = page.getByRole('textbox', { name: 'Topics' });
  await page.locator('label').click();
  await expect(box).toBeFocused();
  await box.fill('Web');
  await box.press('Enter');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('output').filter({ visible: true })).toHaveText(
    'Design, Research, Web',
  );
  await page.getByRole('button', { name: 'Disable' }).click();
  await expect(box).toBeDisabled();
  await expect(x(page, 'Design')).toBeDisabled();
  await settle(page);
  await expectNoAxeViolations(page);
  await page.getByRole('button', { name: 'Disable' }).click();
  await expect(x(page, 'Design')).toBeEnabled();
});

test.describe('right to left', () => {
  test('mirrors the field and the arrows', async ({ page }) => {
    await openStory(page, 'forms-tagsinput--motion', { dir: 'rtl' });
    const [design, research] = await Promise.all([
      page.locator(tag('Design')).boundingBox(),
      page.locator(tag('Research')).boundingBox(),
    ]);
    expect(design!.x).toBeGreaterThan(research!.x);
    await input(page).focus();
    await page.keyboard.press('ArrowRight');
    await expect(x(page, 'Research')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(x(page, 'Design')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(input(page)).toBeFocused();
  });

  test('glides the right way', async ({ page }) => {
    await openStory(page, 'forms-tagsinput--motion', { dir: 'rtl' });
    await settle(page);
    await smooth(page, targets, () => x(page, 'Design').click());
    await settle(page);
    await smooth(page, targets, () => page.getByRole('button', { name: 'Fill' }).click());
  });
});

test.describe('200% zoom', () => {
  test.use(emulate.zoom200);

  test('fits', async ({ page }) => {
    for (const story of ['examples', 'long-content']) {
      await openStory(page, `forms-tagsinput--${story}`);
      await settle(page);
      await expectNoHorizontalScroll(page);
    }
  });
});

test.describe('320px', () => {
  test.use(emulate.reflow);

  test('fits', async ({ page }) => {
    for (const story of ['playground', 'long-content', 'in-form']) {
      await openStory(page, `forms-tagsinput--${story}`);
      await settle(page);
      await expectNoHorizontalScroll(page);
    }
  });
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('adds, picks and removes by tapping', async ({ page }) => {
    await openStory(page, 'forms-tagsinput--suggestions');
    await input(page).tap();
    await page.getByRole('option', { name: 'Accounts' }).tap();
    await expect(tags(page)).toHaveCount(3);
    await x(page, 'Design').tap();
    await expect(tags(page)).toHaveCount(2);
    // A circle of 24px on each X touches no other.
    await expectTargetSize(page.getByRole('button', { name: /^Remove / }));
  });
});

test.describe('forced colours', () => {
  test.use(emulate.forcedColors);
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colours.');

  test('shows where focus is', async ({ page }) => {
    await openStory(page, 'forms-tagsinput--motion', { forcedColors: true });
    await tabTo(page, input(page));
    await expectFocusVisible(input(page), page.locator(control));
    await page.keyboard.press('ArrowLeft');
    await expectFocusVisible(x(page, 'Research'), page.locator(tag('Research')));
  });

  test('shows where focus is in the suggestions', async ({ page }) => {
    await openStory(page, 'forms-tagsinput--suggestions', { forcedColors: true });
    await input(page).click();
    await page.getByRole('option').first().waitFor();
    await page.keyboard.press('ArrowDown');
    await settle(page);
    const option = page.getByRole('option', { name: 'Accessibility' });
    await expect(option).toHaveCSS('outline-style', 'solid');
  });
});
