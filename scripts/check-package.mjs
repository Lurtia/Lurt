// Checks what `pnpm build` put in dist/ the way a consumer meets it.
// The install into a real app is scripts/check-consumer.mjs.
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { publint } from 'publint';
import { formatMessage } from 'publint/utils';
import ts from 'typescript';
import { build } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const failures = [];
const fail = (message) => failures.push(message);

// --- package.json: publint, and types as TypeScript resolves them ------------

const { messages } = await publint({ pkgDir: root, strict: true });
for (const message of messages) fail(`publint: ${formatMessage(message, manifest)}`);

for (const [name, target] of Object.entries(manifest.exports)) {
  for (const file of typeof target === 'string' ? [target] : Object.values(target)) {
    if (!existsSync(join(root, file))) fail(`exports["${name}"] points to missing ${file}`);
  }
}

try {
  execFileSync(
    join(root, 'node_modules/.bin/attw'),
    // ESM only, and TypeScript does not resolve stylesheets.
    [
      '--pack',
      '.',
      '--profile',
      'esm-only',
      '--exclude-entrypoints',
      'styles.css',
      'theme.css',
      'fonts.css',
      '--no-emoji',
      '--no-color',
    ],
    { cwd: root, encoding: 'utf8', stdio: 'pipe' },
  );
} catch (error) {
  fail(`attw:\n${error.stdout}${error.stderr}`);
}

// --- A props type for every component -----------------------------------------

const declarations = Object.values(manifest.exports)
  .filter((target) => target.types)
  .map((target) => join(root, target.types));
const program = ts.createProgram(declarations, {
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  noEmit: true,
  skipLibCheck: true,
});
const checker = program.getTypeChecker();
for (const file of declarations) {
  const source = program.getSourceFile(file);
  const module = source && checker.getSymbolAtLocation(source);
  const symbols = module ? checker.getExportsOfModule(module) : [];
  const names = new Set(symbols.map((symbol) => symbol.name));
  // Components are the values in PascalCase.
  const components = symbols.filter((symbol) => {
    const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
    return target.flags & ts.SymbolFlags.Value && /^[A-Z].*[a-z]/.test(symbol.name);
  });
  const name = relative(root, file);
  if (components.length === 0) fail(`${name} exports no component`);
  for (const component of components) {
    if (!names.has(`${component.name}Props`)) {
      fail(`${name} exports ${component.name} without ${component.name}Props`);
    }
  }
}

// --- Types under `exactOptionalPropertyTypes` ----------------------------------

const exact = ts.createProgram(declarations, {
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  noEmit: true,
  strict: true,
  exactOptionalPropertyTypes: true,
});
// Our own declarations have to hold up, whatever those of others do.
for (const { file, messageText } of ts.getPreEmitDiagnostics(exact)) {
  if (file?.fileName.startsWith(`${dist}/`)) {
    const message = ts.flattenDiagnosticMessageText(messageText, ' ');
    fail(`${relative(root, file.fileName)}: ${message}`);
  }
}
// An app has to be able to hand on a value it may not have.
const exactChecker = exact.getTypeChecker();
const narrow = new Set();
for (const file of declarations) {
  const module = exactChecker.getSymbolAtLocation(exact.getSourceFile(file));
  for (const symbol of exactChecker.getExportsOfModule(module)) {
    const target =
      symbol.flags & ts.SymbolFlags.Alias ? exactChecker.getAliasedSymbol(symbol) : symbol;
    if (!(target.flags & ts.SymbolFlags.Type)) continue;
    const type = exactChecker.getDeclaredTypeOfSymbol(target);
    for (const part of type.isUnion() ? type.types : [type]) {
      for (const property of part.getProperties()) {
        const own = property.declarations?.find(
          (node) =>
            ts.isPropertySignature(node) && node.getSourceFile().fileName.startsWith(`${dist}/`),
        );
        if (!own?.questionToken || !own.type) continue;
        const declared = exactChecker.getTypeFromTypeNode(own.type);
        const takes = exactChecker.isTypeAssignableTo(
          exactChecker.getUndefinedType(),
          declared,
        );
        if (!takes) narrow.add(`${symbol.name}.${property.name}`);
      }
    }
  }
}
if (narrow.size) {
  const first = [...narrow].slice(0, 5).join(', ');
  fail(`${narrow.size} optional properties refuse undefined, such as ${first}`);
}

// --- The tarball ---------------------------------------------------------------

const packed = JSON.parse(
  execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }),
);
// A list in npm up to 11, keyed by package name after it.
const shipped = Object.values(packed)[0].files.map((file) => file.path);
const documents = ['package.json', 'README.md', 'LICENSE', 'CHANGELOG.md'];
// The fonts are under the Open Font License, which travels with them.
const licences = ['inter', 'jetbrains-mono'].map((name) => `dist/fonts/${name}.LICENSE.txt`);
for (const file of [...documents, ...licences]) {
  if (!shipped.includes(file)) fail(`the tarball has no ${file}`);
}
for (const file of shipped) {
  const unexpected = !documents.includes(file) && !file.startsWith('dist/');
  const source = /\.tsx?$/.test(file) && !file.endsWith('.d.ts');
  const test = /\.(test|spec|stories|e2e|ssr)\./.test(file);
  const hidden = /(^|\/)\./.test(file);
  if (unexpected || source || test || hidden) fail(`the tarball should not have ${file}`);
}

// --- 'use client' ------------------------------------------------------------

const files = (folder, extension) =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith(extension))
    .map((file) => join(folder, file));
const isClient = (code) => /^\s*['"]use client['"]/.test(code);

const scripts = files(dist, '.js');
for (const file of scripts) {
  const name = relative(dist, file);
  const code = readFileSync(file, 'utf8');
  const source = ['.ts', '.tsx']
    .map((extension) => join(root, 'src', name.replace(/\.js$/, extension)))
    .find((path) => existsSync(path));
  if (source && isClient(readFileSync(source, 'utf8')) && !isClient(code)) {
    fail(`${name} lost its 'use client'`);
  }
  // What needs the client has to say so, or a Server Component cannot use it.
  if (!isClient(code) && /\buse[A-Z]\w*\(|\bcreateContext\(|from "@base-ui\//.test(code)) {
    fail(`${name} uses hooks, context or Base UI without 'use client'`);
  }
  // Functions a Server Component may call must not sit behind 'use client'.
  if (isClient(code) && /\bconst \w+Variants = cva\(/.test(code)) {
    fail(`${name} declares a class-variants function in a client module`);
  }
}

// --- Server: Node resolves every import and renders ---------------------------

try {
  const lurt = await import(pathToFileURL(join(dist, 'index.js')).href);
  const { createElement } = await import('react');
  const { renderToString } = await import('react-dom/server');
  const html = renderToString(createElement(lurt.Button, null, 'Save'));
  if (!html.startsWith('<button')) fail(`server render of Button gave ${html}`);
} catch (error) {
  fail(`Node cannot import dist/index.js: ${error.message}`);
}

// --- Optional peer dependencies ----------------------------------------------

const optional = Object.keys(manifest.peerDependenciesMeta);

/** The packages an entry of dist/ imports, through its own files. */
function packagesOf(entry) {
  const found = new Set();
  const visited = new Set();
  const walk = (path) => {
    // Declarations name the script that goes with them.
    const file = entry.endsWith('.d.ts') ? path.replace(/(\.d\.ts|\.js)?$/, '.d.ts') : path;
    if (visited.has(file)) return;
    visited.add(file);
    const code = readFileSync(file, 'utf8');
    for (const [, path] of code.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["']([^"']+)["']/g)) {
      if (path.startsWith('.')) walk(join(dirname(file), path));
      else found.add(path.split('/').slice(0, path.startsWith('@') ? 2 : 1).join('/'));
    }
  };
  walk(join(dist, entry));
  return [...found];
}

// What installs without them has to work without them.
for (const entry of ['index.js', 'index.d.ts']) {
  const needed = packagesOf(entry).filter((name) => optional.includes(name));
  if (needed.length) fail(`dist/${entry} needs the optional ${needed.join(', ')}`);
}

try {
  const { createElement } = await import('react');
  const { renderToString } = await import('react-dom/server');
  const { Markdown } = await import(pathToFileURL(join(dist, 'markdown.js')).href);
  const html = renderToString(createElement(Markdown, null, '**bold**'));
  if (!html.includes('<strong')) fail(`server render of Markdown gave ${html}`);
  const rich = await import(pathToFileURL(join(dist, 'rich-text-editor.js')).href);
  renderToString(createElement(rich.RichTextEditor, { 'aria-label': 'Text' }));
} catch (error) {
  fail(`Node cannot use the entries with optional peers: ${error.message}`);
}

// --- CSS ---------------------------------------------------------------------

const read = (file) => readFileSync(join(dist, file), 'utf8');
const styles = read('styles.css');
for (const expected of ['--lurt-accent:', '.dark', '@keyframes', '@font-face', '.bg-accent']) {
  if (!styles.includes(expected)) fail(`styles.css has no ${expected}`);
}
// Global names an app may well use for something else, which no component needs.
for (const name of ['collapse', 'container', 'table', 'transform', 'filter', 'visible']) {
  if (new RegExp(`[{},]\\.${name}[,{]`).test(styles)) fail(`styles.css styles every .${name}`);
}
for (const leftover of ['@apply', '@utility', '@theme', '@source', '@import']) {
  if (styles.includes(leftover)) fail(`styles.css still has ${leftover}`);
}
for (const file of ['styles.css', 'fonts.css']) {
  for (const [, url] of read(file).matchAll(/url\(["']?(\.\/[^)"']+)/g)) {
    if (!existsSync(join(dist, url))) fail(`${file} points to missing ${url}`);
  }
}
const seen = new Set();
const follow = (file) => {
  if (seen.has(file)) return;
  seen.add(file);
  if (!existsSync(file)) return fail(`theme.css imports missing ${relative(dist, file)}`);
  for (const [, path] of readFileSync(file, 'utf8').matchAll(/@import ['"](\.[^'"]+)['"]/g)) {
    follow(join(dirname(file), path));
  }
};
follow(join(dist, 'theme.css'));

// --- Tree shaking ------------------------------------------------------------

/** The files of dist/ that end up in an app which imports only `name`. */
async function bundled(name) {
  const folder = mkdtempSync(join(tmpdir(), 'lurt-shake-'));
  const entry = join(folder, 'entry.js');
  writeFileSync(entry, `export { ${name} } from '@lurtia/lurt';`);
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    root: folder,
    resolve: { alias: { '@lurtia/lurt': join(dist, 'index.js') } },
    build: {
      write: false,
      minify: false,
      lib: { entry, formats: ['es'] },
      rolldownOptions: {
        external: [/^react(-dom)?($|\/)/],
        onLog(level, log, handler) {
          if (log.code !== 'MODULE_LEVEL_DIRECTIVE') handler(level, log);
        },
      },
    },
  });
  rmSync(folder, { recursive: true });
  return [result]
    .flat()
    .flatMap(({ output }) => output)
    .flatMap((chunk) => Object.entries(chunk.modules ?? {}))
    .filter(([id, module]) => id.startsWith(dist) && module.renderedLength > 0)
    .map(([id]) => relative(dist, id));
}

for (const [name, allowed] of [
  ['cn', /^lib\//],
  // With the reason of an unavailable button, which needs no more of the overlays.
  [
    'Button',
    /^(lib|components\/forms\/button)\/|^components\/overlays\/(popup-arrow|tooltip\/(use-unavailable|tooltip-styles))\.js$/,
  ],
  ['Badge', /^(lib|components\/data\/(badge|internal))\//],
  ['Spinner', /^(lib|components\/feedback\/(spinner|shared))\//],
]) {
  const modules = await bundled(name);
  if (modules.length === 0) fail(`tree shaking: importing ${name} bundled nothing`);
  const extra = modules.filter((id) => !allowed.test(id));
  if (extra.length) fail(`tree shaking: importing ${name} also bundles ${extra.join(', ')}`);
}

// -----------------------------------------------------------------------------

if (failures.length) {
  console.error(`Package check failed:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('Package check passed.');
