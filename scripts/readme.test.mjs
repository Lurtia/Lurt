// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

/** What Tailwind says when it builds the theme of the library with a prefix. */
function buildWithPrefix() {
  try {
    execFileSync('node_modules/.bin/tailwindcss', ['--input', '-'], {
      input: "@import 'tailwindcss' source(none) prefix(tw);\n@import './src/styles/theme.css';\n",
      encoding: 'utf8',
      stdio: 'pipe',
    });
    return '';
  } catch (error) {
    return `${error.stdout}${error.stderr}`;
  }
}

it('says that a Tailwind prefix is not supported, as it is not', { timeout: 60_000 }, () => {
  // Once this builds, the README may stop saying so.
  expect(buildWithPrefix()).toContain('Cannot apply unprefixed utility class');
  expect(readFileSync('README.md', 'utf8')).toMatch(/prefix\(tw\)[^\n]*is not supported/);
});
