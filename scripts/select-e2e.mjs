// Which browser tests a set of changed files can affect. It reads no git and no
// disk: the caller hands in the changes and the sources of src/.
//
// The rule is "when in doubt, run more". Only a change inside a component folder
// (one with stories) narrows the run, and it reaches whatever imports the changed
// file, directly or through other components. Anything else that could reach the
// browser (shared code, tokens, styles, config, scripts, a deleted file) asks for
// every test.
import { posix } from 'node:path';

export const storiesSpec = 'src/test/browser/stories.e2e.ts';

/** Files that neither Storybook nor a browser test loads. */
const irrelevant = [
  /^docs\/(?!design\/tokens\/)/,
  /\.md$/,
  /^\.github\//,
  /^\.gitignore$/,
  /^src\/.*\.(test|ssr)\.tsx?$/,
  /^scripts\/.*\.test\.mjs$/,
];

/** Only re-export, for users of the package. Matters once a story imports one. */
const barrel = /^src\/(components\/[^/]+\/)?index\.ts$/;

const folderOf = (file) => /^src\/components\/[^/]+\/[^/]+(?=\/)/.exec(file)?.[0];

/** The id Storybook makes of a title: 'Data/Keyboard key' → 'data-keyboard-key'. */
const idOf = (title) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const titleOf = (source) => /title: '([\w ]+\/[\w /]+)'/.exec(source)?.[1];

function importsOf(file, sources) {
  const specifiers = sources
    .get(file)
    .matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|@import\s+)['"](\.{1,2}(?:\/[^'"?]*)?)['"?]/g);
  return [...specifiers].flatMap(([, specifier]) => {
    const path = posix.join(posix.dirname(file), specifier);
    const found = ['', '.ts', '.tsx', '.css', '/index.ts', '/index.tsx']
      .map((ending) => path + ending)
      .find((candidate) => sources.has(candidate));
    return found ? [found] : [];
  });
}

/** Each file is read once: every story and browser test walks the same ones. */
function importReader(sources) {
  const known = new Map();
  return (file) => {
    if (!known.has(file)) known.set(file, importsOf(file, sources));
    return known.get(file);
  };
}

/** The files and everything they import, however deep. */
function closure(seeds, imports) {
  const seen = new Set(seeds);
  for (const file of seen) {
    for (const next of imports(file)) seen.add(next);
  }
  return seen;
}

/**
 * The story files a browser test names, by id (`forms-select--playground`) or by
 * title (`'Forms/Select'`). An id put together at run time, as in
 * `forms-${name}--playground`, stands for every story that starts like it.
 * `unknown` is true where that leaves no way to tell what the test opens.
 */
export function storiesOpenedBy(source, stories) {
  const opened = new Set();
  let unknown = false;
  const add = (matches) => {
    const found = stories.filter(([, title]) => matches(title));
    for (const [file] of found) opened.add(file);
    if (found.length === 0) unknown = true;
  };

  // `--lurt-…` custom properties have no word before the dashes.
  for (const [, id] of source.matchAll(/(?<![\w$}-])([a-z0-9]+(?:-[a-z0-9]+)*)--(?=[a-z0-9$])/g)) {
    add((title) => idOf(title) === id);
  }
  for (const [, start] of source.matchAll(/(?<![\w-])([a-z0-9-]*)\$\{[^}]*\}[a-z0-9-]*--(?=[a-z0-9$])/g)) {
    add((title) => idOf(title).startsWith(start));
  }
  for (const [, title] of source.matchAll(/['"`]([A-Z][\w ]*\/[\w ]+)['"`]/g)) {
    if (stories.some(([, known]) => known === title)) add((known) => known === title);
  }
  return { opened, unknown };
}

/**
 * @param {{ path: string, deleted?: boolean }[]} changes Paths from the root.
 * @param {Map<string, string>} sources Every file under src/, by path from the root.
 * @returns {{ full: true, reasons: string[] } |
 *   { full: false, specs: string[], titles: string[] | null }} `titles` are the
 *   stories to check with axe; null stands for all of them.
 */
export function selectTests(changes, sources) {
  const files = [...sources.keys()];
  const stories = files
    .filter((file) => file.endsWith('.stories.tsx'))
    .map((file) => [file, titleOf(sources.get(file))]);
  const folders = new Set(stories.map(([file]) => folderOf(file)).filter(Boolean));
  const imports = importReader(sources);
  const shown = closure(
    stories.map(([file]) => file),
    imports,
  );

  const reasons = [];
  const changed = new Set();
  const changedFolders = new Set();
  const changedSpecs = new Set();

  for (const { path, deleted } of changes) {
    if (irrelevant.some((pattern) => pattern.test(path))) continue;
    if (path.startsWith('src/') && path.endsWith('.e2e.ts')) {
      if (!deleted) changedSpecs.add(path);
    } else if (!path.startsWith('src/')) {
      reasons.push(`${path}: configuration or tooling`);
    } else if (deleted) {
      reasons.push(`${path}: deleted or renamed`);
    } else if (folders.has(folderOf(path)) && !path.endsWith('.css')) {
      // Stylesheets reach every page through the theme, wherever they lie.
      changed.add(path);
      changedFolders.add(folderOf(path));
    } else if (!barrel.test(path) || shown.has(path)) {
      reasons.push(`${path}: shared code`);
    }
  }
  const untitled = stories.filter(([, title]) => !title);
  for (const [file] of untitled) reasons.push(`${file}: no title to select it by`);
  if (reasons.length > 0) return { full: true, reasons };

  const touches = (seeds) => [...closure(seeds, imports)].some((file) => changed.has(file));

  const specs = files.filter((spec) => {
    if (!spec.endsWith('.e2e.ts') || spec === storiesSpec) return false;
    if (changedSpecs.has(spec) || changedFolders.has(folderOf(spec))) return true;
    if (changed.size === 0) return false;
    const { opened, unknown } = storiesOpenedBy(sources.get(spec), stories);
    const beside = stories.map(([file]) => file).filter((file) => folderOf(file) === folderOf(spec));
    const seeds = [spec, ...opened, ...(folderOf(spec) ? beside : [])];
    return unknown || (opened.size === 0 && !folderOf(spec)) || touches(seeds);
  });

  const titles = changedSpecs.has(storiesSpec)
    ? null
    : stories
        .filter(([file]) => changedFolders.has(folderOf(file)) || touches([file]))
        .map(([, title]) => title)
        .sort();
  if (titles === null || titles.length > 0) specs.push(storiesSpec);

  return { full: false, specs: specs.sort(), titles };
}
