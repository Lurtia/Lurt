// Builds the CSS half of the package, after tsdown has filled dist/.
//
//   dist/styles.css        compiled CSS with fonts, for apps without Tailwind
//   dist/theme.css         Tailwind v4 theme, for apps with Tailwind
//   dist/fonts.css         Inter and JetBrains Mono, for Tailwind apps
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const dist = join(root, 'dist');
const require = createRequire(import.meta.url);

const copy = (file) => {
  mkdirSync(dirname(join(dist, file)), { recursive: true });
  copyFileSync(join(src, file), join(dist, file));
};

// The theme sources, at the same relative paths so their @imports still resolve.
// Only stylesheets: the folder has tests too.
for (const file of readdirSync(join(src, 'styles'))) {
  if (file.endsWith('.css') && file !== 'index.css') copy(join('styles', file));
}
for (const group of readdirSync(join(src, 'components'))) {
  copy(join('components', group, 'styles.css'));
}
writeFileSync(
  join(dist, 'theme.css'),
  `@import './styles/theme.css';\n\n/* Lets Tailwind see the classes the components use. */\n@source './';\n`,
);

// Fonts: copy the woff2 files next to the CSS that names them, with the licence
// each family has to travel with.
mkdirSync(join(dist, 'fonts'), { recursive: true });
const fonts = ['@fontsource-variable/inter', '@fontsource-variable/jetbrains-mono']
  .map((name) => {
    const css = require.resolve(`${name}/index.css`);
    const licence = `${name.split('/')[1]}.LICENSE.txt`;
    copyFileSync(join(dirname(css), 'LICENSE'), join(dist, 'fonts', licence));
    return readFileSync(css, 'utf8').replace(/url\(\.\/files\/([^)]+)\)/g, (_, file) => {
      copyFileSync(join(dirname(css), 'files', file), join(dist, 'fonts', file));
      return `url(./fonts/${file})`;
    });
  })
  .join('\n');
writeFileSync(join(dist, 'fonts.css'), fonts);

const tailwind = join(root, 'node_modules/.bin/tailwindcss');
const output = join(dist, 'styles.css');
execFileSync(tailwind, ['-i', join(src, 'styles/index.css'), '-o', output, '--minify'], {
  stdio: 'inherit',
});
writeFileSync(output, `${fonts}\n${readFileSync(output, 'utf8')}`);
