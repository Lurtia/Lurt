// @vitest-environment node
// Every export renders where there is no window or document.
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as Lurt from './index';
import { allFixtures } from './test/ssr-fixtures';

afterEach(() => vi.restoreAllMocks());

describe('server rendering', () => {
  it('has no DOM to lean on', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it.each(Object.keys(Lurt).sort())('%s', (name) => {
    const fixture = allFixtures[name];
    expect(fixture, `add a fixture for ${name}, see src/test/ssr-fixtures.tsx`).toBeDefined();
    const error = vi.spyOn(console, 'error');
    const warn = vi.spyOn(console, 'warn');
    renderToString(<>{fixture!()}</>);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});
