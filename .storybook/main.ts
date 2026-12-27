import type { StorybookConfig } from '@storybook/react-vite';
import tailwindcss from '@tailwindcss/vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.tsx'],
  addons: [
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-themes',
    'storybook-addon-pseudo-states',
  ],
  framework: '@storybook/react-vite',
  core: { disableTelemetry: true },
  viteFinal: (vite) => {
    vite.plugins = [...(vite.plugins ?? []), tailwindcss()];
    vite.build = {
      ...vite.build,
      rolldownOptions: {
        ...vite.build?.rolldownOptions,
        // Base UI's and our 'use client' mean nothing in a Storybook bundle.
        onLog(level, log, handler) {
          if (log.code !== 'MODULE_LEVEL_DIRECTIVE') handler(level, log);
        },
      },
    };
    return vite;
  },
};

export default config;
