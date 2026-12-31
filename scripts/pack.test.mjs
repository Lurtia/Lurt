// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, expect, it } from 'vitest';

let temp;

beforeEach(() => {
  temp = mkdtempSync(join(tmpdir(), 'lurt-pack-'));
});
afterEach(() => rmSync(temp, { recursive: true, force: true }));

it('packs into a folder that is not there yet', { timeout: 60_000 }, () => {
  const folder = join(temp, 'not', 'yet');
  execFileSync('node', ['scripts/pack.mjs', folder], { stdio: 'pipe' });
  expect(readdirSync(folder)).toEqual([expect.stringMatching(/^lurtia-lurt-.+\.tgz$/)]);
});

it('is how both CI and the release pack', () => {
  for (const name of ['ci', 'release']) {
    const workflow = readFileSync(`.github/workflows/${name}.yml`, 'utf8');
    expect(workflow, name).toContain('- run: node scripts/pack.mjs "$RUNNER_TEMP/package"');
    expect(workflow, `${name} packs by hand`).not.toMatch(/^[^#\n]*\bnpm pack\b/m);
  }
});
