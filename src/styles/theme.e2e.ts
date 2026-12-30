// The theme in a browser: it follows the system, and a project's variables
// reach the components.
import type { Page } from '@playwright/test';

import { expect, openStory, test } from '../test/browser';

const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const nearBlack = 'rgb(2, 2, 3)';
const paleGrey = 'rgb(245, 246, 248)';

test('follows the system until the app picks a theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openStory(page, 'foundations-theming--default', { theme: 'system' });
  await expect.poll(() => background(page)).toBe(nearBlack);
  await openStory(page, 'foundations-theming--default', { theme: 'light' });
  await expect.poll(() => background(page)).toBe(paleGrey);

  await page.emulateMedia({ colorScheme: 'light' });
  await openStory(page, 'foundations-theming--default', { theme: 'system' });
  await expect.poll(() => background(page)).toBe(paleGrey);
  await openStory(page, 'foundations-theming--default', { theme: 'dark' });
  await expect.poll(() => background(page)).toBe(nearBlack);
});

test('a dark: utility of the project follows the theme of the tokens', async ({ page }) => {
  const line = (id: string) => page.getByTestId(id);
  for (const [system, theme, underlined] of [
    ['dark', 'system', true],
    ['light', 'system', false],
    ['dark', 'light', false],
    ['light', 'dark', true],
  ] as const) {
    await page.emulateMedia({ colorScheme: system });
    await openStory(page, 'foundations-theming--dark-utility', { theme });
    await expect(line('page')).toHaveCSS(
      'text-decoration-line',
      underlined ? 'underline' : 'none',
    );
    await expect(line('light-part')).toHaveCSS('text-decoration-line', 'none');
  }
});

for (const theme of ['light', 'dark'] as const) {
  test(`mixes the states of a set primary colour, ${theme}`, async ({ page }) => {
    await openStory(page, 'foundations-theming--turquoise', { theme });
    const save = page.getByRole('button', { name: 'Save' });
    // Dark turquoise takes white text, the pale one of the dark theme black.
    await expect(save).toHaveCSS(
      'background-color',
      theme === 'light' ? 'rgb(15, 118, 110)' : 'rgb(45, 212, 191)',
    );
    await expect(save).toHaveCSS(
      'color',
      theme === 'light' ? /oklch\(1 0 0\)|rgb\(255, 255, 255\)/ : /oklch\(0 0 0\)|rgb\(0, 0, 0\)/,
    );
    const rest = await save.evaluate((node) => getComputedStyle(node).backgroundColor);
    await save.hover();
    await expect(save).not.toHaveCSS('background-color', rest);
  });
}

const corner = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((node) => getComputedStyle(node).borderTopLeftRadius);

test('keeps nested corners concentric, also with a corner of the project’s', async ({ page }) => {
  await openStory(page, 'foundations-theming--default');
  expect(await corner(page, '[data-slot=card]')).toBe('24px');
  expect(await corner(page, '[data-slot=card] [data-slot=card]')).toBe('16px');

  await openStory(page, 'foundations-theming--squarer');
  await expect.poll(() => corner(page, '[data-slot=card]')).toBe('14px');
  expect(await corner(page, '[data-slot=card] [data-slot=card]')).toBe('8px');
  expect(await corner(page, 'button:has-text("Save")')).toBe('8px');
});

// What a project may pick, without a `-dark` twin: mid tones, where the text on
// the fill changes between white and black, and the ends.
const brands = [
  '#0f766e',
  '#2dd4bf',
  '#facc15',
  '#c2185b',
  '#22c55e',
  '#7c3aed',
  '#ef4444',
  '#f97316',
  '#64748b',
  '#3b82f6',
  '#0891b2',
  '#111111',
];

for (const theme of ['light', 'dark'] as const) {
  test(`keeps text readable on and in any set colour, ${theme}`, async ({ page }) => {
    await openStory(page, 'foundations-theming--default', { theme });
    const low = await page.evaluate((colors) => {
      const root = document.documentElement;
      const probe = document.body.appendChild(document.createElement('div'));
      const canvas = document
        .createElement('canvas')
        .getContext('2d', { willReadFrequently: true })!;
      const luminance = (token: string) => {
        probe.style.color = `var(--lurt-${token})`;
        canvas.fillStyle = getComputedStyle(probe).color;
        canvas.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data]
          .map((value) => value / 255)
          .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const surfaces = ['bg', 'surface', 'surface-raised', 'surface-inset', 'row'];
      const pairs: [string, string[], number][] = [
        ['on-accent', ['accent', 'accent-hover', 'accent-pressed'], 4.5],
        ['on-danger', ['danger', 'danger-hover', 'danger-pressed'], 4.5],
        ['on-success', ['success'], 4.5],
        ['accent-text', [...surfaces, 'accent-soft'], 4.5],
        ['accent-text-hover', ['accent-soft-hover'], 4.5],
        ['accent-text-pressed', ['accent-soft-pressed'], 4.5],
        ['danger', [...surfaces, 'danger-soft', 'danger-field', 'alert-danger'], 4.5],
        ['focus-ring', surfaces, 3],
      ];
      const found: string[] = [];
      for (const color of colors) {
        for (const hue of ['primary', 'danger', 'success']) {
          root.style.setProperty(`--lurt-${hue}-color`, color);
        }
        for (const [text, fills, least] of pairs) {
          for (const fill of fills) {
            const [a, b] = [luminance(text), luminance(fill)].sort((x, y) => y - x);
            const ratio = (a! + 0.05) / (b! + 0.05);
            if (ratio < least) found.push(`${color}: ${text} on ${fill} ${ratio.toFixed(2)}`);
          }
        }
      }
      return found;
    }, brands);
    expect(low).toEqual([]);
  });
}

test('a focus ring in a compact tab list is not cut off', async ({ page }) => {
  for (const id of ['forms-markdowneditor--playground', 'data-codeblock--types']) {
    await openStory(page, id);
    const list = page.getByRole('tablist').first();
    // The ring is 4px and the list clips what leaves it.
    await expect(list).toHaveCSS('padding-top', '4px');
    await expect(list).toHaveCSS('padding-left', '4px');
  }
});

test('the native table follows the spacing unit', async ({ page }) => {
  await openStory(page, 'data-nativetable--playground');
  await page.evaluate(() => document.documentElement.style.setProperty('--lurt-spacing', '3px'));
  await expect(page.getByRole('cell').first()).toHaveCSS('padding-left', '12px');
});

test('draws the components and code in a project’s own fonts', async ({ page }) => {
  await openStory(page, 'foundations-theming--default');
  const save = page.getByRole('button', { name: 'Save' });
  // Only Chromium quotes the name back.
  await expect(save).toHaveCSS('font-family', /^"?Inter Variable\b/);

  await page.evaluate(() => {
    const root = document.documentElement;
    root.style.setProperty('--lurt-font', 'Georgia, serif');
    root.style.setProperty('--lurt-font-mono', 'Courier, monospace');
  });
  await expect(save).toHaveCSS('font-family', 'Georgia, serif');
  const code = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('code'));
    return getComputedStyle(probe).fontFamily;
  });
  expect(code).toBe('Courier, monospace');
});
