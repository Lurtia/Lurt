// @vitest-environment node
// `--lurt-font` and `--lurt-font-mono` reach the page through both stylesheets
// of the package: theme.css in a Tailwind app, and the compiled styles.css.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Inside the checkout, so that an app's `tailwindcss` resolves.
const work = resolve('node_modules/.cache/lurt-font-test');

const compile = (input: string) =>
  execFileSync(resolve('node_modules/.bin/tailwindcss'), ['-i', input], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).replace(/\s+/g, ' ');

beforeAll(() => mkdirSync(work, { recursive: true }));
afterAll(() => rmSync(work, { recursive: true, force: true }));

const app = () => {
  const file = join(work, 'app.css');
  writeFileSync(
    file,
    [
      "@import 'tailwindcss' source(none);",
      `@import '${resolve('src/styles/theme.css')}';`,
      "@source inline('font-sans font-mono');",
    ].join('\n'),
  );
  return file;
};

describe.each([
  ['theme.css in a Tailwind app', app],
  ['styles.css', () => resolve('src/styles/index.css')],
])('%s', (_, entry) => {
  let css = '';
  beforeAll(() => {
    css = compile(entry());
  }, 60_000);

  it.each([
    ['sans', '--lurt-font', 'Inter Variable', '--default-font-family'],
    ['mono', '--lurt-font-mono', 'JetBrains Mono Variable', '--default-mono-font-family'],
  ])('takes the %s family from %s', (kind, variable, fallback, base) => {
    expect(css).toContain(`--font-${kind}: var(${variable}, '${fallback}'`);
    // What the page, its code and the utility are drawn with.
    expect(css).toContain(`${base}: var(--font-${kind})`);
    expect(css).toContain(`.font-${kind} { font-family: var(--font-${kind}); }`);
  });
});
