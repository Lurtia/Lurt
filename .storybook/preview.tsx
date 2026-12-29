import { DirectionProvider } from '@base-ui/react/direction-provider';
import { withThemeByClassName } from '@storybook/addon-themes';
import type { Preview } from '@storybook/react-vite';

import './preview.css';

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    // The theme switcher owns the page background.
    backgrounds: { disable: true },
    controls: { matchers: { color: /(background|color)$/i, date: /date$/i } },
  },
  globalTypes: {
    direction: {
      description: 'Text direction',
      toolbar: { title: 'Direction', icon: 'transfer', items: ['ltr', 'rtl'] },
    },
  },
  initialGlobals: { direction: 'ltr' },
  decorators: [
    (Story, { globals }) => {
      // On <html>, so that popups rendered on <body> get it too. Base UI needs
      // the provider to mirror its keyboard handling and placement.
      const direction = globals.direction === 'rtl' ? 'rtl' : 'ltr';
      document.documentElement.dir = direction;
      return (
        <DirectionProvider direction={direction}>
          <Story />
        </DirectionProvider>
      );
    },
    withThemeByClassName({
      // `system` sets neither class, so the theme follows the operating system.
      themes: { light: 'light', dark: 'dark', system: 'system' },
      defaultTheme: 'light',
    }),
  ],
};

export default preview;
