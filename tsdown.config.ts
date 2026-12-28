import { defineConfig } from 'tsdown';

export default defineConfig({
  // The one beside the index needs optional peer dependencies, which no user of
  // the other components has to install.
  entry: ['src/index.ts', 'src/markdown.ts'],
  tsconfig: 'tsconfig.build.json',
  format: 'esm',
  platform: 'browser',
  // One output file per source file: keeps 'use client' and tree-shaking.
  unbundle: true,
  dts: true,
  sourcemap: true,
  clean: true,
  fixedExtension: false,
  inputOptions: {
    // The warning is about bundling; unbundled output keeps the directive.
    onLog(level, log, handler) {
      if (log.code !== 'MODULE_LEVEL_DIRECTIVE') handler(level, log);
    },
  },
});
