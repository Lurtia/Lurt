// Keyboard and focus checks.
import { expect, type Locator, type Page } from '@playwright/test';

/** Tab, or Shift+Tab. WebKit, like Safari, needs Option to reach buttons and links. */
export async function pressTab(page: Page, { shift = false } = {}) {
  const webkit = page.context().browser()?.browserType().name() === 'webkit';
  await page.keyboard.press(`${webkit ? 'Alt+' : ''}${shift ? 'Shift+' : ''}Tab`);
}

/** What has focus, such as `button "Save"`. */
export async function describeFocus(page: Page) {
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element || element === document.body) return 'body';
    const labelledBy = element
      .getAttribute('aria-labelledby')
      ?.split(' ')
      .map((id) => document.getElementById(id)?.textContent)
      .join(' ');
    const labels = (element as HTMLInputElement).labels;
    const name =
      element.getAttribute('aria-label') ??
      labelledBy ??
      (labels?.length ? labels[0]!.textContent : element.textContent) ??
      '';
    const role = element.getAttribute('role') ?? element.tagName.toLowerCase();
    return `${role} "${name.trim().replace(/\s+/g, ' ').slice(0, 60)}"`;
  });
}

/** The next `count` stops of the Tab order. */
export async function tabSequence(page: Page, count: number) {
  const stops: string[] = [];
  for (let index = 0; index < count; index++) {
    await pressTab(page);
    stops.push(await describeFocus(page));
  }
  return stops;
}

/** Presses Tab until the element has focus, as a keyboard user would get there. */
export async function tabTo(page: Page, locator: Locator, limit = 50) {
  for (let index = 0; index < limit; index++) {
    await pressTab(page);
    if (await locator.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`${locator} was not reached in ${limit} presses of Tab`);
}

/**
 * The focused element matches :focus-visible and looks different from the
 * unfocused one. Reach it with the keyboard first. `region` is what to compare
 * when the ring is drawn on a wrapper far from the control.
 */
export async function expectFocusVisible(locator: Locator, region: Locator = locator) {
  const page = locator.page();
  await expect(locator).toBeFocused();
  expect(await locator.evaluate((element) => element.matches(':focus-visible'))).toBe(true);

  const box = await region.boundingBox();
  if (!box) throw new Error(`${region} is not rendered`);
  const clip = { x: box.x - 8, y: box.y - 8, width: box.width + 16, height: box.height + 16 };
  const shot = () => page.screenshot({ clip, animations: 'disabled', caret: 'hide' });
  const focused = await shot();
  await locator.blur();
  const blurred = await shot();
  await locator.focus();
  expect(focused.equals(blurred), `focus on ${locator} changes nothing on screen`).toBe(false);
}

/** Tab and Shift+Tab never leave the container, as in a modal dialog. */
export async function expectFocusTrapped(page: Page, container: Locator, presses = 12) {
  for (const shift of [false, true]) {
    for (let index = 0; index < presses; index++) {
      await pressTab(page, { shift });
      await expect
        .poll(() => container.evaluate((element) => element.contains(document.activeElement)), {
          message: `focus left ${container}`,
        })
        .toBe(true);
    }
  }
}

/** Opens a popup from its trigger with the keyboard, closes it, and expects focus back. */
export async function expectFocusReturns(
  trigger: Locator,
  popup: Locator,
  { open = 'Enter', close = 'Escape' } = {},
) {
  await trigger.focus();
  await trigger.press(open);
  await expect(popup).toBeVisible();
  await trigger.page().keyboard.press(close);
  await expect(popup).toBeHidden();
  await expect(trigger).toBeFocused();
}
