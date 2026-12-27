// Builds this checkout's Storybook and serves it on 127.0.0.1, for the browser
// tests. A static build does not reload mid-test the way the dev server can.
//
//   node scripts/serve-storybook.mjs --port 6123 [--no-build]
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: { port: { type: 'string' }, 'no-build': { type: 'boolean', default: false } },
});
const port = Number(values.port);
if (!port) throw new Error('usage: serve-storybook.mjs --port <port> [--no-build]');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'storybook-static');

if (!values['no-build']) {
  const storybook = join(root, 'node_modules/.bin/storybook');
  execFileSync(storybook, ['build', '--quiet', '-o', output], { cwd: root, stdio: 'inherit' });
}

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
