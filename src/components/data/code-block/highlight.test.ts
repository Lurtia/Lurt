import { describe, expect, it } from 'vitest';

import { highlight, HIGHLIGHT_MAX_LENGTH } from './highlight';

const kinds = (code: string, language: string) =>
  highlight(code, language)!
    .filter((token) => token.kind)
    .map((token) => [token.kind, token.text]);

describe('highlight', () => {
  it('loses nothing of the code', () => {
    const code = 'const a = "b"; // c\nif (a) { return 12.5 }';
    expect(highlight(code, 'ts')!.map((token) => token.text)).toEqual(expect.any(Array));
    expect(
      highlight(code, 'ts')!
        .map((token) => token.text)
        .join(''),
    ).toBe(code);
  });

  it('tells keywords, strings, numbers and comments apart', () => {
    expect(kinds('const a = "b"; // c\nreturn 12', 'ts')).toEqual([
      ['keyword', 'const'],
      ['string', '"b"'],
      ['comment', '// c'],
      ['keyword', 'return'],
      ['number', '12'],
    ]);
  });

  it('marks the lines of a diff', () => {
    expect(kinds('-old\n+new', 'diff').map(([kind]) => kind)).toEqual(['removed', 'added']);
  });

  it('leaves alone a language it does not know and a very long text', () => {
    expect(highlight('a', 'brainfuck')).toBeNull();
    expect(highlight('a'.repeat(HIGHLIGHT_MAX_LENGTH + 1), 'ts')).toBeNull();
  });
});
