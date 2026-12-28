// Runs, in Chromium, the browser tests that the changes since a base ref can
// affect: committed, uncommitted and new files alike.
//
//   pnpm e2e:changed                  against origin/dev
//   pnpm e2e:changed --base HEAD~3    or E2E_BASE=…
//   pnpm e2e:changed --dry-run        only say what would run
//
// Every other argument goes to Playwright. select-e2e.mjs decides what runs.
import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { selectTests } from './select-e2e.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const forwarded = process.argv.slice(2);
let base = process.env.E2E_BASE;
let dryRun = false;
for (let index = 0; index < forwarded.length; ) {
  const [flag, value] = forwarded[index].split('=');
  if (flag === '--base') {
    base = value ?? forwarded[index + 1];
    if (!base) throw new Error('--base needs a ref');
    forwarded.splice(index, value === undefined ? 2 : 1);
  } else if (flag === '--dry-run') {
    dryRun = true;
    forwarded.splice(index, 1);
  } else index += 1;
}

const git = (...args) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

function changesSince(ref) {
  const from = git('merge-base', ref, 'HEAD').trim();
  // Without renames a moved file shows up as deleted and added, both of them.
  const tracked = git('diff', '--name-status', '--no-renames', '-z', from).split('\0');
  const changes = [];
  for (let index = 0; index + 1 < tracked.length; index += 2) {
    changes.push({ path: tracked[index + 1], deleted: tracked[index] === 'D' });
  }
  const untracked = git('ls-files', '--others', '--exclude-standard', '-z').split('\0');
  for (const path of untracked.filter(Boolean)) changes.push({ path });
  return changes;
}

function findBase() {
  const candidates = base ? [base] : ['origin/dev', 'dev'];
  for (const ref of candidates) {
    try {
      return { ref, changes: changesSince(ref) };
    } catch {
      // Try the next one.
    }
  }
  return { ref: candidates.join(' or '), changes: null };
}

function sources() {
  const entries = readdirSync(join(root, 'src'), { recursive: true, withFileTypes: true });
  return new Map(
    entries
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const file = join(entry.parentPath, entry.name);
        return [file.slice(root.length + 1).replaceAll('\\', '/'), readFileSync(file, 'utf8')];
      }),
  );
}

const { ref, changes } = findBase();
const selection = changes
  ? selectTests(changes, sources())
  : { full: true, reasons: [`no common history with ${ref}`] };

const env = { ...process.env };
delete env.E2E_STORY_TITLES;
let specs = [];
if (selection.full) {
  console.log(`Every browser test (${selection.reasons.length} reasons, against ${ref}):`);
  for (const reason of selection.reasons.slice(0, 8)) console.log(`  ${reason}`);
  if (selection.reasons.length > 8) console.log('  …');
} else {
  if (selection.specs.length === 0) {
    console.log(`No browser test is affected by the changes since ${ref}.`);
    process.exit(0);
  }
  specs = selection.specs;
  console.log(`Affected by the changes since ${ref}:`);
  for (const spec of specs) console.log(`  ${spec}`);
  if (selection.titles) {
    env.E2E_STORY_TITLES = selection.titles.join(',');
    console.log(`axe on the stories of: ${selection.titles.join(', ') || 'none'}`);
  }
}
console.log('Before a merge, run everything in three browsers: pnpm e2e:all');
if (dryRun) process.exit(0);

const project = forwarded.some((arg) => arg.startsWith('--project')) ? [] : ['--project=chromium'];
const playwright = join(root, 'node_modules/@playwright/test/cli.js');
const { status } = spawnSync(
  process.execPath,
  [playwright, 'test', ...specs, ...project, ...forwarded],
  { cwd: root, env, stdio: 'inherit' },
);
process.exit(status ?? 1);
