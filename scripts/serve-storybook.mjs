// Serves this checkout's Storybook on 127.0.0.1, for the browser tests. A static
// build does not reload mid-test the way the dev server can. It is built only
// when the sources changed: storybook-build.mjs.
//
//   node scripts/serve-storybook.mjs --port 6123
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { storybookFor } from './storybook-build.mjs';

const { values } = parseArgs({ options: { port: { type: 'string' } } });
const port = Number(values.port);
if (!port) throw new Error('usage: serve-storybook.mjs --port <port>');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const output = storybookFor(root, (folder) => {
  const storybook = join(root, 'node_modules/.bin/storybook');
  execFileSync(storybook, ['build', '--quiet', '-o', folder], { cwd: root, stdio: 'inherit' });
});

const types = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.mjs': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  let file = join(output, normalize(decodeURIComponent(pathname)));
  if (file !== output && !file.startsWith(output + sep)) return response.writeHead(403).end();
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`Storybook on http://127.0.0.1:${port}/`));
