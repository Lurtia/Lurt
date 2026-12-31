// Packs the package into a folder, which it makes: `node scripts/pack.mjs <folder>`.
// The release publishes what this writes, and CI runs it too, so that it cannot
// first fail there.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const destination = process.argv[2];
if (!destination) {
  console.error('Usage: node scripts/pack.mjs <folder>');
  process.exit(1);
}
const folder = resolve(destination);
// npm pack does not make the folder it writes into.
mkdirSync(folder, { recursive: true });
execFileSync('npm', ['pack', '--pack-destination', folder], {
  cwd: join(dirname(fileURLToPath(import.meta.url)), '..'),
  stdio: 'inherit',
});
