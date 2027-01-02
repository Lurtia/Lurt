import type { Page } from '@playwright/test';

import {
  emulate,
  expect,
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectSmooth,
  expectTargetSize,
  openStory,
  pressTab,
  recordMotion,
  settle,
  systemColor,
  tabTo,
  test,
} from '../../../test/browser';

const playground = 'forms-richtexteditor--playground';
const card = '[data-testid=field] [data-rich-text-editor]';
const menu = '[data-editor-menu]';
const below = '[data-testid=below]';
const dialog = '[role=dialog]';

const text = (page: Page) => page.getByRole('textbox', { name: 'Description' });
const option = (page: Page, name: string) => page.getByRole('option', { name });
const tool = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function open(page: Page, options?: Parameters<typeof openStory>[2]) {
  await openStory(page, playground, options);
  await text(page).click();
}

test('Markdown typed into the text is formatted as it is typed', async ({ page }) => {
  await open(page);
  await page.keyboard.type('## Title');
  await page.keyboard.press('Enter');
  await page.keyboard.type('- **one**');
  await expect(text(page).getByRole('heading', { level: 2 })).toHaveText('Title');
  await expect(text(page).locator('li strong')).toHaveText('one');
  await expect(tool(page, 'Bulleted list')).toHaveAttribute('aria-pressed', 'true');
  await expectNoAxeViolations(page);
});

test('the list of @ comes and goes, and picks a person', async ({ page }) => {
  await open(page);
  const record = (action: () => Promise<unknown>) =>
    recordMotion(page, { targets: { menu }, action });

  const opening = await record(async () => {
    await page.keyboard.type('@');
    await expect(option(page, 'Alan Turing')).toBeVisible();
  });
  await expectSmooth(opening, { properties: ['opacity'] });
  const narrowing = await record(() => page.keyboard.type('al'));
  await expectSmooth(narrowing, { properties: ['height', 'opacity'] });
  await expectNoAxeViolations(page);
  const closing = await record(() => page.keyboard.press('Enter'));
  await expectSmooth(closing, { properties: ['opacity'] });
  await expect(text(page).locator('[data-mention]')).toHaveText('@Alan Turing');
});

test('/ formats the block', async ({ page }) => {
  await open(page);
  await page.keyboard.type('/quo');
  await expect(option(page, 'Quote')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await page.keyboard.type('said');
  await expect(text(page).locator('blockquote')).toHaveText('said');
});

test('the text grows line by line, and what is below follows', async ({ page }) => {
  await open(page);
  await page.keyboard.type('one');
  for (const word of ['two', 'three', 'four']) {
    await page.keyboard.press('Enter');
    await page.keyboard.type(word);
  }
  await settle(page);
  const growing = await recordMotion(page, {
    targets: { card, below },
    action: () => page.keyboard.press('Enter'),
  });
  await expectSmooth(growing, { properties: ['y', 'height'] });
  await settle(page);
  const shrinking = await recordMotion(page, {
    targets: { card, below },
    action: async () => {
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.press('Backspace');
    },
  });
  await expectSmooth(shrinking, { properties: ['y', 'height'] });
});

test('the placeholder gives way to an empty list, table or code block', async ({ page }) => {
  await open(page);
  const placeholder = page.locator('[data-placeholder]');
  for (const name of ['Bulleted list', 'Task list', 'Code block']) {
    await expect(placeholder).toBeVisible();
    await tool(page, name).click();
    await expect(placeholder).toHaveCount(0);
    await tool(page, name).click();
  }
  await page.keyboard.type('/table');
  await page.keyboard.press('Enter');
  await expect(text(page).getByRole('table')).toBeVisible();
  await expect(placeholder).toHaveCount(0);
});

test('long text scrolls inside the editor, down to the caret', async ({ page }) => {
  await openStory(page, 'forms-richtexteditor--long-text');
  const field = page.getByRole('textbox', { name: 'Description' });
  const box = field.locator('..').locator('..');
  expect((await box.boundingBox())!.height).toBeLessThan(200);
  await field.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('ArrowRight');
  await expect(field.getByText('A line of a long text').last()).toBeInViewport();
});

test('the address of a link is asked for beside the text', async ({ page }) => {
  await open(page);
  await page.keyboard.type('words');
  await page.keyboard.press('ControlOrMeta+a');
  const record = (action: () => Promise<unknown>) =>
    recordMotion(page, { targets: { dialog }, action });

  const opening = await record(async () => {
    await page.keyboard.press('ControlOrMeta+k');
    await expect(page.getByRole('textbox', { name: 'Link address' })).toBeFocused();
  });
  await expectSmooth(opening, { properties: ['opacity'] });
  await expectNoAxeViolations(page);
  await page.keyboard.type('javascript:alert(1)');
  const refused = await record(() => page.keyboard.press('Enter'));
  await expectSmooth(refused, { properties: ['height', 'opacity'] });
  await expect(page.getByRole('textbox', { name: 'Link address' })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await page.getByRole('textbox', { name: 'Link address' }).fill('example.com');
  const closing = await record(() => page.keyboard.press('Enter'));
  await expectSmooth(closing, { properties: ['opacity'] });
  await expect(text(page).getByRole('link', { name: 'words' })).toHaveAttribute(
    'href',
    'https://example.com',
  );
  await expect(text(page)).toBeFocused();

  // Again, on the link: its address is there, and it can be removed.
  await page.keyboard.press('ControlOrMeta+a');
  await tool(page, 'Link').click();
  await expect(page.getByRole('textbox', { name: 'Link address' })).toHaveValue(
    'https://example.com',
  );
  await page.getByRole('button', { name: 'Remove link' }).click();
  await expect(text(page).getByRole('link')).toHaveCount(0);
});

test('Escape closes the link popover and gives the text its focus back', async ({ page }) => {
  await open(page);
  await page.keyboard.type('words');
  await page.keyboard.press('ControlOrMeta+a');
  await tool(page, 'Link').click();
  await expect(page.locator(dialog)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator(dialog)).toHaveCount(0);
  await expect(text(page)).toBeFocused();
});

test('an uploaded picture eases into the text', async ({ page }) => {
  await page.route('https://files.example.com/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="200" height="120" fill="#888"/></svg>',
    }),
  );
  await open(page);
  const rows = page.getByRole('list', { name: 'Uploads' });
  const picture = text(page).getByRole('img', { name: 'picture.png' });
  const coming = await recordMotion(page, {
    targets: { card, below },
    slowDown: 1,
    action: async () => {
      await page
        .locator('input[type=file]')
        .setInputFiles([
          { name: 'picture.png', mimeType: 'image/png', buffer: Buffer.alloc(2000) },
        ]);
      await expect(picture).toBeVisible();
    },
  });
  // The row settles 5px lower as the picture comes, so the heights do not only grow.
  await expectSmooth(coming, { properties: ['y', 'height'], ignore: ['backward', 'overshoot'] });
  const folding = await recordMotion(page, {
    targets: { card, below },
    slowDown: 1,
    action: () => rows.waitFor({ state: 'detached' }),
  });
  await expectSmooth(folding, { properties: ['y', 'height'] });
});

test('files put into the middle of typing keep their order', async ({ page }) => {
  await open(page);
  await page.keyboard.type('One two');
  for (let key = 0; key < 4; key += 1) await page.keyboard.press('ArrowLeft');
  const file = (name: string) => ({ name, mimeType: 'text/plain', buffer: Buffer.from(name) });
  await page.locator('input[type=file]').setInputFiles([file('a.txt'), file('b.txt')]);
  await expect(text(page).getByRole('link')).toHaveText(['a.txt', 'b.txt']);
  await page.locator('input[type=file]').setInputFiles([file('c.txt')]);
  await expect(text(page).getByRole('link')).toHaveText(['a.txt', 'b.txt', 'c.txt']);
});

test('the toolbar is one stop, and the arrows move within it', async ({ page }) => {
  await openStory(page, playground);
  await tabTo(page, tool(page, 'Heading'));
  await page.keyboard.press('ArrowRight');
  await expect(tool(page, 'Bold')).toBeFocused();
  await pressTab(page);
  await expect(text(page)).toBeFocused();
  await expectTargetSize(page.locator(`${card} button`));
});

test('Tab indents in a list, and after Escape it leaves', async ({ page }) => {
  await open(page);
  await page.keyboard.type('- one');
  await page.keyboard.press('Enter');
  await page.keyboard.type('two');
  await page.keyboard.press('Tab');
  await expect(text(page).locator('ul ul li')).toHaveText('two');
  await expect(text(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await pressTab(page);
  await expect(text(page)).not.toBeFocused();
});

test('a task is ticked with the pointer', async ({ page }) => {
  await open(page);
  await page.keyboard.type('[ ] ship');
  const box = text(page).getByRole('checkbox');
  await expectTargetSize(text(page).locator('li input'));
  await box.check();
  await expect(box).toBeChecked();
});

test('the editor fits a phone, with a table and its list', async ({ page }) => {
  await page.setViewportSize(emulate.reflow.viewport);
  await open(page);
  await expectNoHorizontalScroll(page);
  await page.keyboard.type('/table');
  await page.keyboard.press('Enter');
  await expect(text(page).locator('table')).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.keyboard.type('@');
  await expect(page.locator(menu)).toBeInViewport({ ratio: 1 });
  await expectNoHorizontalScroll(page);
});

test('from the right, the text and the list start at the right', async ({ page }) => {
  await open(page, { dir: 'rtl' });
  await page.keyboard.type('@');
  await expect(page.locator(menu)).toBeVisible();
  const field = (await text(page).boundingBox())!;
  await expect
    .poll(async () => {
      const box = (await page.locator(menu).locator('..').boundingBox())!;
      return box.x + box.width;
    })
    .toBeGreaterThan(field.x + field.width - 60);
});

test.describe('reduced motion', () => {
  test.use(emulate.reducedMotion);

  test('nothing moves as the list and the popover open and the text grows', async ({ page }) => {
    await open(page);
    // One change to a recording: each is over in a frame.
    const still = async (action: () => Promise<unknown>, targets: Record<string, string>) => {
      const recording = await recordMotion(page, { targets, action });
      await expectSmooth(recording, { reducedMotion: true, ignore: ['jitter'] });
    };
    await still(() => page.keyboard.type('@'), { menu });
    await still(() => page.keyboard.press('Escape'), { card, below });
    for (let line = 0; line < 4; line++) await page.keyboard.press('Enter');
    await settle(page);
    await still(() => page.keyboard.press('Enter'), { card, below });
    await page.keyboard.type('words');
    await page.keyboard.press('Shift+Home');
    await settle(page);
    await still(() => page.keyboard.press('ControlOrMeta+k'), { dialog });
  });
});

test('focus and a pressed format show in forced colours', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit has no forced colours');
  await open(page, { forcedColors: true });
  await expect(page.locator(card)).toHaveCSS('outline-color', await systemColor(page, 'Highlight'));
  await page.keyboard.type('- [ ] one');
  await expect(tool(page, 'Bulleted list')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.type(' @');
  await expect(page.getByRole('option').first()).toHaveCSS('outline-style', 'solid');
});

test('the box of a task shows its focus in forced colours', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit has no forced colours');
  await openStory(page, 'forms-richtexteditor--filled', { forcedColors: true });
  const box = page.getByRole('checkbox', { name: 'Write it' });
  await tabTo(page, box);
  await expect(box).toHaveCSS('outline-style', 'solid');
  await expect(box).toHaveCSS('outline-color', await systemColor(page, 'Highlight'));
});

test.describe('touch', () => {
  test.use(emulate.touch);

  test('a tap formats and picks from the list', async ({ page }) => {
    await openStory(page, playground);
    await text(page).tap();
    await tool(page, 'Mention a person').tap();
    await option(page, 'Ada Lovelace').tap();
    await expect(text(page).locator('[data-mention]')).toHaveText('@Ada Lovelace');
    await expect(text(page)).toBeFocused();
  });
});

test('toolbar="selection" comes to selected text smoothly, and Escape puts it away', async ({
  page,
}) => {
  await openStory(page, 'forms-richtexteditor--toolbar-on-selection');
  const field = page.getByRole('textbox');
  const bubble = page.locator('[data-editor-bubble]');
  await field.click();
  await settle(page);
  await expect(bubble).toHaveCount(0);
  await expectSmooth(
    await recordMotion(page, {
      targets: { bubble: '[data-editor-bubble]' },
      action: async () => {
        await page.keyboard.press('ControlOrMeta+a');
        await bubble.waitFor();
      },
    }),
  );
  await page.getByRole('button', { name: 'Bold' }).click();
  await expect(field.locator('strong').first()).toBeVisible();
  await expect(field).toBeFocused();
  await settle(page);
  await expectNoAxeViolations(page);
  await expectSmooth(
    await recordMotion(page, {
      targets: { bubble: '[data-editor-bubble]' },
      action: async () => {
        await page.keyboard.press('Escape');
        await bubble.waitFor({ state: 'detached' });
      },
    }),
  );
});

// Tiptap focuses at once on a phone, in the middle of the command of the first tap.
test.describe('the first tap on a phone', () => {
  test.use({
    ...emulate.touch,
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36',
  });

  for (const story of ['ends-with-list', 'ends-with-table']) {
    test(`on the toolbar of a document that ${story.replaceAll('-', ' ')}`, async ({ page }) => {
      await openStory(page, `forms-richtexteditor--${story}`);
      await tool(page, 'Heading').tap();
      await expect(text(page).getByRole('heading', { level: 2 })).toHaveCount(1);
    });
  }

  test('on a task', async ({ page }) => {
    await openStory(page, 'forms-richtexteditor--ends-with-list');
    const task = text(page).getByRole('listitem').first();
    await task.getByRole('checkbox').tap();
    await expect(task).toHaveAttribute('data-checked', 'true');
  });
});

test('leaves the rich text of the app alone', async ({ page }) => {
  await openStory(page, 'forms-richtexteditor--playground');
  await page.evaluate(() => {
    // The app's own element, under a class name many of them use.
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div class="rich-text"><h1 id="own">Theirs</h1></div><div><h1 id="plain">Plain</h1></div>',
    );
  });
  const size = (selector: string) =>
    page.locator(selector).evaluate((node) => getComputedStyle(node).fontSize);
  expect(await size('#own')).toBe(await size('#plain'));
});
