import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const tokens = readFileSync('src/styles/tokens.css', 'utf8');
const theme = readFileSync('src/styles/theme-tokens.css', 'utf8');

/** The colours of a theme block, by name. */
function colorsOf(selector: ':root,' | '.dark,') {
  const start = tokens.indexOf(`\n${selector}`);
  const block = tokens.slice(start, tokens.indexOf('}', start));
  return Object.fromEntries(
    // A colour a project may set is the fallback of a var().
    [...block.matchAll(/--lurt-([\w-]+): (?:var\([^;]*, )?(#[0-9a-f]{6})\)*;/g)].map((match) => [
      match[1],
      match[2]!,
    ]),
  );
}

const luminance = (color: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((at) => parseInt(color.slice(at, at + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high! + 0.05) / (low! + 0.05);
};

// Everything a control with a ring sits on: pages, cards, popups, tinted alerts
// and rows. A ring has a gap of the surface colour on its inside.
const backgrounds = [
  'bg',
  'surface',
  'surface-raised',
  'surface-inset',
  'surface-hover',
  'surface-elevation-1',
  'surface-elevation-6',
  'row',
  'row-selected',
  'alert-success',
  'alert-warning',
  'alert-danger',
  'alert-info',
  'danger-field',
];

describe.each([
  ['light', colorsOf(':root,')],
  ['dark', colorsOf('.dark,')],
])('focus rings, %s theme', (_, colors) => {
  it.each(['shadow-focus-accent', 'shadow-focus-danger', 'focus-ring'])(
    '%s has 3:1 on every background',
    (ring) => {
      const low = backgrounds
        .map((name) => [name, contrast(colors[ring]!, colors[name]!)] as const)
        .filter(([, ratio]) => ratio < 3);
      expect(low).toEqual([]);
    },
  );
});

it('draws the accent and danger rings in the themed colours', () => {
  for (const [shadow, color] of [
    ['focus-accent', 'focus-accent'],
    ['focus-accent-wide', 'focus-accent'],
    ['focus-danger', 'focus-danger'],
  ]) {
    expect(theme).toMatch(
      new RegExp(`--shadow-${shadow}: .*px var\\(--lurt-shadow-${color}\\);`),
    );
  }
});
