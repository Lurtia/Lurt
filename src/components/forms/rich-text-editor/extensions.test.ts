import { Editor } from '@tiptap/core';
import { describe, expect, it } from 'vitest';

import { editorExtensions } from './extensions';
import { linkAddress } from './link-address';

/** The Markdown read into the editor and written out again. */
function roundTrip(markdown: string) {
  const editor = new Editor({
    extensions: editorExtensions(() => 'Task'),
    content: markdown,
    contentType: 'markdown',
  });
  const out = editor.getMarkdown().replace(/(?:\s|&nbsp;)+$/, '');
  const html = editor.getHTML();
  editor.destroy();
  return { out, html };
}

describe('the document of the RichTextEditor', () => {
  it.each([
    '# One\n\n## Two\n\n### Three',
    'Some **bold**, *italic*, ~~struck~~ and `code`.',
    'A [link](https://a.dev) and ![an image](https://a.dev/1.png) in a line.',
    '- one\n- two\n  - nested\n\n1. first\n2. second',
    '- [x] done\n- [ ] not yet',
    '> quoted\n>\n> twice',
    '```ts\nconst a = 1;\n```',
    'above\n\n---\n\nbelow',
    'Hi [@Ada Lovelace](mention:ada), and [@Odd \\[one\\]](mention:o-1).',
  ])('keeps %j as it is', (markdown) => {
    expect(roundTrip(markdown).out).toBe(markdown);
  });

  it('keeps a table', () => {
    const table = '| a | b |\n| --- | --- |\n| 1 | 2 |';
    expect(roundTrip(table).out.replace(/ +/g, ' ').replace(/-{3,}/g, '---')).toBe(table);
  });

  it('reads a mention as one thing', () => {
    expect(roundTrip('[@Ada](mention:ada)').html).toContain('<span data-mention="ada">@Ada</span>');
  });

  it('takes no script and no javascript: address from the text', () => {
    const { html } = roundTrip(
      '[x](javascript:alert(1)) <script>alert(1)</script> <img src=x onerror="alert(1)">',
    );
    expect(html).not.toMatch(/<script|onerror|href="javascript/i);
  });
});

describe('linkAddress', () => {
  it.each([
    ['https://a.dev/x', 'https://a.dev/x'],
    [' a.dev ', 'https://a.dev'],
    ['ada@a.dev', 'mailto:ada@a.dev'],
    ['/docs', '/docs'],
    ['#part', '#part'],
    ['tel:+48123', 'tel:+48123'],
  ])('reads %j', (typed, address) => expect(linkAddress(typed)).toBe(address));

  it.each(['', 'two words', 'javascript:alert(1)', 'data:text/html,x'])('refuses %j', (typed) =>
    expect(linkAddress(typed)).toBeNull(),
  );
});
