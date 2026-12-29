// The default theme reads well, and components take colours, corners and
// spacing from it, so that a project's variables reach all of them.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const tokens = readFileSync('src/styles/tokens.css', 'utf8');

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

const surfaces = ['bg', 'surface', 'surface-raised', 'surface-inset', 'row'];

/** Text and what it is written on. */
const pairs: [string, string[]][] = [
  ['text', [...surfaces, 'surface-hover', 'surface-pressed', 'row-hover', 'row-selected']],
  ['text-muted', [...surfaces, 'surface-hover']],
  ['accent-text', [...surfaces, 'accent-soft']],
  ['success', [...surfaces, 'success-soft', 'alert-success']],
  ['warning', [...surfaces, 'warning-soft', 'alert-warning']],
  ['danger', [...surfaces, 'danger-soft', 'alert-danger', 'danger-field']],
  ['info', [...surfaces, 'info-soft', 'alert-info']],
  ['on-accent', ['accent', 'accent-hover', 'accent-pressed']],
  ['on-danger', ['danger', 'danger-hover', 'danger-pressed']],
  ['accent-text-hover', ['accent-soft-hover']],
  ['accent-text-pressed', ['accent-soft-pressed']],
  ...['blue', 'violet', 'pink', 'green', 'amber', 'cyan'].map(
    (hue): [string, string[]] => [`avatar-${hue}-fg`, [`avatar-${hue}-bg`]],
  ),
];

describe.each([
  ['light', colorsOf(':root,')],
  ['dark', colorsOf('.dark,')],
])('%s theme', (_, colors) => {
  it.each(pairs)('%s has 4.5:1 on what it is written on', (text, backgrounds) => {
    const low = backgrounds
      .map((name) => [name, contrast(colors[text]!, colors[name]!)] as const)
      .filter(([, ratio]) => !(ratio >= 4.5));
    expect(low).toEqual([]);
  });
});

const sources = readdirSync('src/components', { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.(tsx?|css)$/.test(file))
  .filter((file) => !/\.(test|e2e|stories|ssr)\.|story-matrix/.test(file));

/** What would not move when a project sets the theme variables. */
const literals: [what: string, pattern: RegExp][] = [
  ['a colour', /#[0-9a-f]{6}\b|\b(rgba?|hsl)\(/i],
  ['a corner in pixels', /\brounded(-[a-z]{1,2})?-\[\d+px\]|\brounded(-[a-z]{1,2})?-2xl\b/],
  ['a corner in pixels', /border(-[a-z-]+)?-radius: *(?!1px|9999px)\d+px/],
  ['a padding in pixels', /(?<![\w-])p[xytrblse]?-\[\d+px\]/],
];

it('has no component that writes a value of the theme itself', () => {
  const found = sources.flatMap((file) =>
    readFileSync(join('src/components', file), 'utf8')
      .split('\n')
      .flatMap((line, index) =>
        literals
          .filter(([, pattern]) => pattern.test(line.replace(/^\s*(\/\/|\/?\*).*/, '')))
          .map(([what]) => `${file}:${index + 1} ${what}: ${line.trim()}`),
      ),
  );
  expect(found).toEqual([]);
});
