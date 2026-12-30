// Packs the library and uses it as an outsider would, in throwaway apps outside
// the repository: Vite with Tailwind, Vite without it, and Next.js with a Server
// Component. Each is type-checked, built and opened in Chromium.
//
//   pnpm build && pnpm test:consumer     needs the registry, or a warm pnpm store
//   KEEP=1 pnpm test:consumer            leave the apps behind to look at
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from '@playwright/test';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const templates = join(root, 'scripts/consumer');
const { devDependencies } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const work = mkdtempSync(join(tmpdir(), 'lurt-consumer-'));

// Their output is only shown on failure, so a command that hangs has to fail.
const minutes = 5;
const run = (command, args, cwd) => {
  try {
    execFileSync(command, args, {
      cwd,
      stdio: 'pipe',
      encoding: 'utf8',
      timeout: minutes * 60_000,
      killSignal: 'SIGKILL',
    });
  } catch (error) {
    const outcome = error.code === 'ETIMEDOUT' ? `took over ${minutes} minutes` : 'failed';
    throw new Error(
      `${command} ${args.join(' ')} ${outcome} in ${cwd}\n${error.stdout}${error.stderr}`,
    );
  }
};
const bin = (app, name) => join(app, 'node_modules/.bin', name);
const json = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
const versions = (...names) => Object.fromEntries(names.map((n) => [n, devDependencies[n]]));

run('pnpm', ['pack', '--pack-destination', work], root);
const tarball = readdirSync(work).find((file) => file.endsWith('.tgz'));

function createApp(name, template, { dependencies = {}, dev = {}, files = {} }) {
  const app = join(work, name);
  cpSync(join(templates, template), app, { recursive: true });
  json(join(app, 'package.json'), {
    name,
    private: true,
    type: 'module',
    dependencies: {
      '@lurtia/lurt': `file:../${tarball}`,
      ...versions('react', 'react-dom'),
      ...dependencies,
    },
    devDependencies: {
      ...versions('typescript', '@types/react', '@types/react-dom', '@types/node'),
      ...dev,
    },
  });
  for (const [file, content] of Object.entries(files)) writeFileSync(join(app, file), content);
  run('pnpm', ['install', '--prefer-offline', '--ignore-workspace'], app);
  return app;
}

function viteApp(name, { css, tailwind }) {
  const app = createApp(name, 'vite', {
    dev: {
      ...versions('vite', '@vitejs/plugin-react'),
      ...(tailwind ? versions('tailwindcss', '@tailwindcss/vite') : {}),
    },
    files: {
      'vite.config.ts': [
        "import react from '@vitejs/plugin-react';",
        tailwind ? "import tailwindcss from '@tailwindcss/vite';" : '',
        "import { defineConfig } from 'vite';",
        `export default defineConfig({ plugins: [react()${tailwind ? ', tailwindcss()' : ''}] });`,
      ].join('\n'),
      'src/styles.css': css,
      // What an app exports, it has to be able to name in its own declarations.
      'src/toasts.ts': [
        "import { createToastManager, useToastManager } from '@lurtia/lurt';",
        'export const toasts = createToastManager();',
        'export const useToasts = () => useToastManager();',
      ].join('\n'),
      'src/main.tsx': [
        "import './styles.css';",
        "import { createRoot } from 'react-dom/client';",
        "import { App } from './app';",
        "createRoot(document.getElementById('root')!).render(<App />);",
      ].join('\n'),
    },
  });
  const compilerOptions = {
    target: 'ES2022',
    lib: ['ES2022', 'DOM', 'DOM.Iterable'],
    jsx: 'react-jsx',
    strict: true,
    // The strictest an app is likely to be: our declarations have to hold up there.
    exactOptionalPropertyTypes: true,
    noEmit: true,
    types: ['vite/client'],
    module: 'ESNext',
    moduleResolution: 'bundler',
  };
  json(join(app, 'tsconfig.json'), { compilerOptions, include: ['src'] });
  run(bin(app, 'tsc'), ['-p', '.'], app);
  // Our own declarations must resolve as Node resolves them, too.
  json(join(app, 'tsconfig.node.json'), {
    compilerOptions: { ...compilerOptions, module: 'NodeNext', moduleResolution: 'NodeNext' },
    include: ['src/app.tsx'],
  });
  run(bin(app, 'tsc'), ['-p', 'tsconfig.node.json'], app);
  json(join(app, 'tsconfig.declarations.json'), {
    compilerOptions: {
      ...compilerOptions,
      noEmit: false,
      declaration: true,
      emitDeclarationOnly: true,
      rootDir: 'src',
      outDir: 'types',
    },
    include: ['src/toasts.ts'],
  });
  run(bin(app, 'tsc'), ['-p', 'tsconfig.declarations.json'], app);
  run(bin(app, 'vite'), ['build'], app);
  return join(app, 'dist');
}

function nextApp() {
  const app = createApp('next-app', 'next', {
    dependencies: { next: '^16.0.0' },
    files: {
      'next.config.mjs': "export default { output: 'export' };\n",
    },
  });
  run(bin(app, 'next'), ['build'], app);
  return join(app, 'out');
}

/** Opens a built app, without a server, and checks that it looks and works. */
async function open(browser, folder) {
  const page = await browser.newPage();
  const problems = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.route('http://consumer.test/**', (route) => {
    let file = join(folder, new URL(route.request().url()).pathname);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    return existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
  });
  await page.goto('http://consumer.test/');

  const button = page.getByRole('button', { name: 'Save', exact: true });
  const style = () =>
    button.evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        height: computed.height,
        background: computed.backgroundColor,
        font: computed.fontFamily,
      };
    });
  await button.waitFor();
  const light = await style();
  if (light.height !== '32px') throw new Error(`Button is ${light.height} high, not 32px`);
  if (light.background === 'rgba(0, 0, 0, 0)') throw new Error('Button has no accent fill');
  if (!light.font.includes('Inter')) throw new Error(`Button font is ${light.font}`);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const inter = await page.evaluate(() =>
    [...document.fonts].some((face) => face.family.includes('Inter') && face.status === 'loaded'),
  );
  if (!inter) throw new Error('Inter did not load');
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await page.waitForFunction(
    (before) => getComputedStyle(document.body).backgroundColor !== before,
    'rgb(255, 255, 255)',
  );

  await page.getByRole('button', { name: 'Open dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete project' });
  await dialog.waitFor();
  // The popup sits in a fixed viewport: without the CSS it would be in the flow.
  const position = await dialog.evaluate(
    (element) => getComputedStyle(element.parentElement).position,
  );
  if (position !== 'fixed') throw new Error(`The dialog layer is ${position}, not fixed`);

  if (problems.length) throw new Error(`Console errors:\n${problems.join('\n')}`);
  await page.close();
}

let browser;
try {
  browser = await chromium.launch();
  const apps = {
    'Vite with Tailwind': () =>
      viteApp('tailwind-app', {
        tailwind: true,
        css: "@import 'tailwindcss';\n@import '@lurtia/lurt/theme.css';\n@import '@lurtia/lurt/fonts.css';\n",
      }),
    'Vite without Tailwind': () =>
      viteApp('plain-app', { tailwind: false, css: "@import '@lurtia/lurt/styles.css';\n" }),
    'Next.js Server Component': nextApp,
  };
  for (const [name, buildApp] of Object.entries(apps)) {
    await open(browser, buildApp());
    console.log(`✓ ${name}`);
  }
} finally {
  await browser?.close();
  if (process.env.KEEP) console.log(`Apps kept in ${work}`);
  else rmSync(work, { recursive: true, force: true });
}
