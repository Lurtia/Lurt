// The client's first render matches what the server sent.
import { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as Lurt from './index';
import * as MarkdownEntry from './markdown';
import * as RichTextEditorEntry from './rich-text-editor';
import { allFixtures } from './test/ssr-fixtures';

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
afterEach(() => vi.restoreAllMocks());

describe('hydration', () => {
  const exports = [Lurt, MarkdownEntry, RichTextEditorEntry].flatMap(Object.keys);

  it.each(exports.sort())('%s', async (name) => {
    // Called once for each side, as the server and the browser each make their
    // own objects: files, dates and lists handed to a component are not the same.
    const element = () => <>{allFixtures[name]?.()}</>;
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(element());

    const recovered: unknown[] = [];
    const error = vi.spyOn(console, 'error');
    let root!: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      root = hydrateRoot(container, element(), {
        onRecoverableError: (reason) => recovered.push(reason),
      });
    });
    expect(recovered).toEqual([]);
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
  });
});
