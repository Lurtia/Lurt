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
  recordMotion,
  settle,
  systemColor,
  tabTo,
  test,
} from '../../../test/browser';

const field = (page: Page) => page.locator('[data-picture-field]').first();
const picture = (page: Page) => page.locator('[data-picture]').first();
const input = (page: Page) => page.locator('input[type=file]').first();
const pick = (page: Page) => page.getByRole('button', { name: /^(Upload|Change) photo$/ });
const remove = (page: Page) => page.getByRole('button', { name: 'Remove' });
const image = (page: Page) => picture(page).locator('img').last();

/** A real 1×1 picture, and a file that is not one. */
const png = {
  name: 'face.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
    'base64',
  ),
};
const notes = { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('x') };

const targets = {
  pick: '[data-picture-field] button:first-of-type',
  remove: '[data-picture-field] button:first-of-type + span',
};

/** What stands in for a picture: the first layer of the avatar. */
const placeholder = '[data-picture] > span > span:first-child';

test('has the sizes of the design', async ({ page }) => {
  await openStory(page, 'forms-picturefield--all-states');
  const cell = (state: string) => page.locator(`[data-state-cell='${state}']`);
  for (const [state, size] of [
    ['empty', 80],
    ['initials', 56],
    ['square', 80],
  ] as const) {
    const box = (await cell(state).locator('[data-picture]').boundingBox())!;
    expect([box.width, box.height]).toEqual([size, size]);
    const button = (await cell(state).getByRole('button').boundingBox())!;
    expect(button.height).toBe(32);
    expect(button.x - (box.x + box.width)).toBe(size === 80 ? 16 : 12);
    expect(button.y + button.height / 2).toBeLessThan(box.y + box.height);
  }
  await expect(cell('square').locator('[data-picture] > span')).toHaveCSS('border-radius', '24px');
  await expectTargetSize(page.getByRole('button'));
});

test('shows the picked file and takes it away again', async ({ page }) => {
  await openStory(page, 'forms-picturefield--playground');
  await input(page).setInputFiles(png);
  await expect(image(page)).toHaveAttribute('src', /^blob:/);
  await expect(image(page)).toHaveCSS('opacity', '1');
  await expect(pick(page)).toHaveText('Change photo');
  await expect(page.getByRole('status')).toHaveText('Picture selected');
  await remove(page).click();
  await expect(pick(page)).toBeFocused();
  await expect(picture(page).locator('img')).toHaveCount(0);
});

test('takes a picture dropped on it, and marks itself on the way', async ({ page }) => {
  await openStory(page, 'forms-picturefield--playground');
  const data = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['x'], 'face.png', { type: 'image/png' }));
    return transfer;
  });
  await field(page).dispatchEvent('dragenter', { dataTransfer: data });
  await expect(field(page)).toHaveAttribute('data-dragging');
  await field(page).dispatchEvent('drop', { dataTransfer: data });
  await expect(field(page)).not.toHaveAttribute('data-dragging');
  await expect(pick(page)).toHaveText('Change photo');
  // And a form would send it.
  expect(await input(page).evaluate((element: HTMLInputElement) => element.files!.length)).toBe(1);
});

test('shows where focus is', async ({ page }) => {
  await openStory(page, 'forms-picturefield--saved');
  for (const button of [pick(page), remove(page)]) {
    await tabTo(page, button);
    await expectFocusVisible(button);
  }
});

test.describe('motion', () => {
  test('brings in the remove button and the new words', async ({ page }) => {
    await openStory(page, 'forms-picturefield--playground');
    await recordAndCheck(page, () => input(page).setInputFiles(png));
    await expect(remove(page)).toBeVisible();
    await page.mouse.move(0, 0);
    await recordAndCheck(page, () => remove(page).click());
    await expect(remove(page)).toHaveCount(0);
  });

  test('passes from one picture to the next without the placeholder', async ({ page }) => {
    await openStory(page, 'forms-picturefield--motion');
    await input(page).setInputFiles(png);
    await expect(image(page)).toHaveCSS('opacity', '1');
    await settle(page);
    for (const action of ['Finish upload', 'Load another']) {
      const recording = await recordMotion(page, {
        targets: { placeholder },
        action: () => page.getByRole('button', { name: action }).click(),
        slowDown: 1,
      });
      const seen = Math.max(...recording.frames.map((f) => f.targets.placeholder!.opacity));
      expect(seen, `the placeholder showed on the way to ${action}`).toBeLessThan(0.05);
      await expect(image(page)).toHaveCSS('opacity', '1');
    }
  });

  test('eases the message of a file it turned down in and out', async ({ page }) => {
    // Without a helper of its own the field grows by the message, and what is
    // under it moves along.
    await openStory(page, 'forms-picturefield--in-lurt-form');
    const below = { save: 'button[type=submit]' };
    for (const file of [notes, png]) {
      const recording = await recordMotion(page, {
        targets: below,
        action: () => input(page).setInputFiles(file),
      });
      await expectSmooth(recording);
    }
  });

  test('keeps what is under it moving smoothly where the buttons wrap', async ({ page }) => {
    await page.setViewportSize(emulate.reflow.viewport);
    await openStory(page, 'forms-picturefield--in-lurt-form');
    const below = { save: 'button[type=submit]' };
    for (const action of [() => input(page).setInputFiles(png), () => remove(page).click()]) {
      await expectSmooth(await recordMotion(page, { targets: below, action }));
    }
  });

  async function recordAndCheck(page: Page, action: () => Promise<unknown>) {
    const recording = await recordMotion(page, {
      targets: { pick: targets.pick, remove: targets.remove },
      action,
    });
    await expectSmooth(recording);
  }
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('changes size at once', async ({ page }) => {
    await openStory(page, 'forms-picturefield--playground', { reducedMotion: true });
    const recording = await recordMotion(page, {
      targets: { pick: targets.pick, remove: targets.remove },
      action: () => input(page).setInputFiles(png),
    });
    // One step when the words change and one when the icon has faded: nothing between.
    const widths = new Set(recording.frames.map((frame) => frame.targets.pick!.width));
    expect(widths.size).toBeLessThanOrEqual(3);
  });
});

test('mirrors in right-to-left', async ({ page }) => {
  await openStory(page, 'forms-picturefield--saved', { dir: 'rtl' });
  const round = (await picture(page).boundingBox())!;
  const change = (await pick(page).boundingBox())!;
  const away = (await remove(page).boundingBox())!;
  expect(change.x + change.width).toBeLessThan(round.x);
  expect(away.x + away.width).toBeLessThan(change.x);
});

test('fits a narrow screen', async ({ page }) => {
  await page.setViewportSize(emulate.reflow.viewport);
  await openStory(page, 'forms-picturefield--saved');
  await expectNoHorizontalScroll(page);
});

test('outlines itself in forced colours while a file is over it', async ({ page }) => {
  await openStory(page, 'forms-picturefield--playground', { forcedColors: true });
  const data = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['x'], 'face.png', { type: 'image/png' }));
    return transfer;
  });
  await field(page).dispatchEvent('dragenter', { dataTransfer: data });
  await expect(picture(page)).toHaveCSS('outline-color', await systemColor(page, 'Highlight'));
});

test('sends the file with a form, stops without one and comes back empty', async ({ page }) => {
  await openStory(page, 'forms-picturefield--in-form');
  const send = page.getByRole('button', { name: 'Send' });
  await send.click();
  await expect(pick(page)).toBeFocused();
  await expect(pick(page)).toHaveAccessibleDescription(/.+/);
  await input(page).setInputFiles(png);
  await send.click();
  await expect(page.locator('output').last()).toHaveText('photo=face.png');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(pick(page)).toHaveText('Upload photo');
  expect(await input(page).evaluate((element: HTMLInputElement) => element.files!.length)).toBe(0);
});

test('says why it is unavailable, and takes it back smoothly', async ({ page }) => {
  await openStory(page, 'forms-picturefield--unavailable');
  await tabTo(page, pick(page));
  await expectFocusVisible(pick(page));
  const hint = page.locator('[data-unavailable-hint]');
  await expect(hint).toHaveText('Needs a connection');
  await expectNoAxeViolations(page);
  await page.keyboard.press('Escape');
  await expect(hint).toHaveCount(0);

  await settle(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: { picture: '[data-picture]', pick: targets.pick },
      action: () => page.getByRole('button', { name: 'Go online' }).click(),
    }),
  );
  await expect(picture(page)).toHaveCSS('opacity', '1');
});

test('has no violations in the dark', async ({ page }) => {
  await openStory(page, 'forms-picturefield--all-states', { theme: 'dark' });
  await expectNoAxeViolations(page);
});
