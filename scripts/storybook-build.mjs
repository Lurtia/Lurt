// The Storybook the browser tests run against, built once and kept until
// something that goes into it changes.
//
// A build is stored under a fingerprint of its inputs, so an older one cannot be
// served by mistake: other sources give another folder. The inputs are every
// file git does not ignore (Tailwind reads class names from all of them, not
// only from what Storybook imports), the installed dependencies, Node and the
// environment variables that reach the bundle.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const complete = '.complete';
/** How many builds stay on disk, the ones used last. */
const kept = 4;

function files(root) {
  const listed = execFileSync('git', ['ls-files', '-z', '-co', '--exclude-standard'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  // Vite reads .env files, ignored or not; the installed lockfile says what is
  // in node_modules, which may lag behind the committed one.
  const unlisted = readdirSync(root).filter((name) => name.startsWith('.env'));
  return [
    ...new Set([...listed.split('\0').filter(Boolean), ...unlisted, 'node_modules/.pnpm/lock.yaml']),
  ].sort();
}

export function fingerprint(root, env = process.env) {
  const hash = createHash('sha256');
  const add = (...parts) => {
    for (const part of parts) hash.update(`${part.length}:`).update(part);
  };
  add(process.version);
  for (const name of Object.keys(env).sort()) {
    // Where the tests are served from changes nothing in the build.
    if (name === 'STORYBOOK_PORT' || name === 'STORYBOOK_URL') continue;
    if (name === 'NODE_ENV' || name.startsWith('STORYBOOK_') || name.startsWith('VITE_')) {
      add(name, env[name]);
    }
  }
  for (const file of files(root)) {
    const path = join(root, file);
    // A file deleted but still in the index is as good as never listed.
    if (!existsSync(path) || !statSync(path).isFile()) continue;
    add(file, readFileSync(path));
  }
  return hash.digest('hex').slice(0, 16);
}

function prune(cache, current) {
  const builds = readdirSync(cache)
    .map((name) => ({ name, path: join(cache, name) }))
    // Another run may be renaming or removing one of them right now.
    .map((build) => ({ ...build, used: statSync(build.path, { throwIfNoEntry: false })?.mtimeMs }))
    .filter((build) => build.used !== undefined)
    .sort((a, b) => b.used - a.used);
  // A folder still being built belongs to another run, unless it is long dead.
  const abandoned = Date.now() - 60 * 60 * 1000;
  const stale = [
    ...builds.filter(({ name }) => !name.startsWith('tmp-')).slice(kept),
    ...builds.filter(({ name, used }) => name.startsWith('tmp-') && used < abandoned),
  ];
  for (const { name, path } of stale) {
    if (name !== current) rmSync(path, { recursive: true, force: true });
  }
}

/**
 * The folder with the build of the sources as they are now.
 *
 * @param {string} root The checkout.
 * @param {(output: string) => void} build Builds Storybook into `output`.
 */
export function storybookFor(root, build, cache = join(root, 'node_modules/.cache/lurt-storybook')) {
  mkdirSync(cache, { recursive: true });
  // Sources edited during a build could be in it in part: build again.
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const key = fingerprint(root);
    const output = join(cache, key);
    if (existsSync(join(output, complete))) {
      utimesSync(output, new Date(), new Date());
      console.error(`Storybook: sources unchanged, reusing build ${key}`);
      return output;
    }
    console.error(`Storybook: building ${key}`);
    const temporary = mkdtempSync(join(cache, 'tmp-'));
    try {
      build(temporary);
      if (fingerprint(root) !== key) continue;
      writeFileSync(join(temporary, complete), '');
      try {
        renameSync(temporary, output);
      } catch (error) {
        // Another run of the same sources finished first.
        if (!existsSync(join(output, complete))) throw error;
      }
      prune(cache, key);
      return output;
    } finally {
      rmSync(temporary, { recursive: true, force: true });
    }
  }
  throw new Error('The sources kept changing while Storybook was built.');
}
