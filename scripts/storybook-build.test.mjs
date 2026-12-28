// @vitest-environment node
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fingerprint, storybookFor } from './storybook-build.mjs';

let root;
let cache;
let builds;

const write = (file, content) => {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), content);
};
const build = vi.fn((output) => {
  builds += 1;
  writeFileSync(join(output, 'index.html'), readFileSync(join(root, 'src/a.tsx')));
});
const served = () => readFileSync(join(storybookFor(root, build, cache), 'index.html'), 'utf8');

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'lurt-build-'));
  cache = join(root, 'node_modules/.cache/storybook');
  builds = 0;
  build.mockClear();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  execFileSync('git', ['init', '--quiet'], { cwd: root });
  write('.gitignore', 'node_modules/\nignored/\n');
  write('src/a.tsx', 'one');
});

afterEach(() => {
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

describe('storybookFor', () => {
  it('builds once for the same sources', () => {
    expect(served()).toBe('one');
    expect(served()).toBe('one');
    expect(builds).toBe(1);
  });

  it('builds again after a source changes, is added or is deleted', () => {
    served();
    write('src/a.tsx', 'two');
    expect(served()).toBe('two');
    write('src/b.tsx', '');
    served();
    rmSync(join(root, 'src/b.tsx'));
    write('.storybook/main.ts', '');
    served();
    expect(builds).toBe(4);
  });

  it('builds again when the installed dependencies change', () => {
    served();
    write('node_modules/.pnpm/lock.yaml', 'react: 19.3.1');
    served();
    expect(builds).toBe(2);
  });

  it('ignores what git ignores', () => {
    served();
    write('ignored/report.txt', 'noise');
    served();
    expect(builds).toBe(1);
  });

  it('builds again when a source changes during a build', () => {
    build.mockImplementationOnce((output) => {
      writeFileSync(join(output, 'index.html'), 'half');
      write('src/a.tsx', 'two');
    });
    expect(served()).toBe('two');
    expect(build).toHaveBeenCalledTimes(2);
  });

  it('never serves a build that failed', () => {
    build.mockImplementationOnce(() => {
      throw new Error('broken');
    });
    expect(served).toThrow('broken');
    expect(readdirSync(cache)).toEqual([]);
    expect(served()).toBe('one');
  });

  it('keeps only the last few builds', () => {
    for (const content of ['1', '2', '3', '4', '5', '6']) {
      write('src/a.tsx', content);
      served();
    }
    expect(readdirSync(cache)).toHaveLength(4);
    expect(existsSync(join(cache, fingerprint(root)))).toBe(true);
  });
});

describe('fingerprint', () => {
  it('counts the variables that reach the bundle, not where it is served', () => {
    const plain = fingerprint(root, {});
    expect(fingerprint(root, { STORYBOOK_PORT: '1', STORYBOOK_URL: 'x', HOME: 'y' })).toBe(plain);
    expect(fingerprint(root, { STORYBOOK_FLAG: '1' })).not.toBe(plain);
    expect(fingerprint(root, { NODE_ENV: 'development' })).not.toBe(plain);
  });
});
