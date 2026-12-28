import { describe, expect, it } from 'vitest';

import { matchesAccept } from './accept';

const file = (name: string, type: string) => new File(['lurt'], name, { type });

describe('matchesAccept', () => {
  const png = file('Cover.PNG', 'image/png');

  it('takes everything without an accept', () => {
    expect(matchesAccept(png, undefined)).toBe(true);
    expect(matchesAccept(png, '')).toBe(true);
    expect(matchesAccept(png, ' , ')).toBe(true);
  });

  it('reads extensions, MIME types and groups of them, in any case', () => {
    expect(matchesAccept(png, '.png')).toBe(true);
    expect(matchesAccept(png, 'image/*')).toBe(true);
    expect(matchesAccept(png, 'application/pdf, IMAGE/PNG')).toBe(true);
    expect(matchesAccept(png, '.pdf,video/*')).toBe(false);
    expect(matchesAccept(file('notes', ''), '.txt')).toBe(false);
  });
});
