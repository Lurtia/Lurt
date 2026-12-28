import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ScrollArea } from '../components/data/scroll-area';
import { CSPProvider, type CSPProviderProps } from './csp-provider';

const area = (props: Omit<CSPProviderProps, 'children'>) => (
  <CSPProvider {...props}>
    <ScrollArea aria-label="Releases">One</ScrollArea>
  </CSPProvider>
);

const styles = () => document.querySelectorAll<HTMLStyleElement>('style[data-href*="base-ui"]');

describe('CSPProvider', () => {
  // React keeps a style element it has added, so the case without one is first.
  it('leaves the style elements out', () => {
    render(area({ disableStyleElements: true }));
    expect(styles()).toHaveLength(0);
  });

  it('gives the style elements the nonce', () => {
    render(area({ nonce: 'lurt' }));
    expect(styles()).toHaveLength(1);
    expect(styles()[0]!.nonce).toBe('lurt');
  });
});
