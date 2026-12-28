import { defineConfig } from 'tsdown';

export default defineConfig({
  // The two beside the index need optional peer dependencies, which no user of
  // the other components has to install.
  entry: ['src/index.ts', 'src/markdown.ts', 'src/rich-text-editor.ts'],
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
